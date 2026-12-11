const Attendance = require("../models/Attendance");
const User = require("../models/User");
const { getOrganizationSettings } = require("../utils/organizationSettings");
const { Parser } = require("json2csv");
const {
  getIndiaDate,
  getAttendanceStatus,
  getCappedLogout,
  getWorkingHours,
} = require("../utils/dateUtils");

const getTodayDate = () => {
  return getIndiaDate();
};

exports.markLogin = async (req, res) => {
  try {
    const today = getTodayDate();

    let attendance = await Attendance.findOne({
      employeeId: req.user.id,
      date: today,
    });

    const user = await User.findById(req.user.id).select("name");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const now = new Date();
    const settings = await getOrganizationSettings();
    const status = getAttendanceStatus(now, settings.lateAfter);

    if (attendance) {
      if (attendance.loginTime) {
        return res.status(400).json({
          message: "You already marked attendance today",
        });
      }

      attendance.loginTime = now;
      attendance.status = status;
      attendance.totalHours = 0;

      await attendance.save();

      return res.status(200).json(attendance);
    }

    attendance = await Attendance.create({
      employeeId: req.user.id,
      name: user.name,
      date: today,
      loginTime: now,
      status,
    });

    return res.status(201).json(attendance);

  } catch (error) {
    console.error("Mark Login Error:", error);
    return res.status(500).json({
      message: "Failed to mark attendance",
    });
  }
};

exports.markLogout = async (req, res) => {
  try {
    const today = getTodayDate();

    const attendance = await Attendance.findOne({
      employeeId: req.user.id,
      date: today,
    });

    if (!attendance) {
      return res.status(400).json({
        message: "You must mark attendance first",
      });
    }

    if (!attendance.loginTime) {
      return res.status(400).json({
        message: "Login not marked yet",
      });
    }

    if (attendance.logoutTime) {
      return res.status(400).json({
        message: "You already logged out today",
      });
    }

    const now = new Date();
    const settings = await getOrganizationSettings();
    const finalLogout = getCappedLogout(attendance.loginTime, now, settings.dayEnd);

    attendance.logoutTime = finalLogout;
    attendance.totalHours = getWorkingHours(
      attendance.loginTime,
      now,
      settings.dayEnd
    );

    if (attendance.totalHours < settings.requiredHours) {
      attendance.status = "Incomplete";
    }

    await attendance.save();

    return res.status(200).json(attendance);

  } catch (error) {
    console.error("Mark Logout Error:", error);
    return res.status(500).json({
      message: "Failed to mark logout",
    });
  }
};

exports.getMyAttendance = async (req, res) => {
  try {
    const records = await Attendance.find({
      employeeId: req.user.id,
    }).sort({ date: -1, createdAt: -1 });

    return res.status(200).json(records);

  } catch (error) {
    console.error("Fetch Attendance Error:", error);
    return res.status(500).json({
      message: "Failed to fetch attendance records",
    });
  }
};

exports.getAllAttendance = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const filter = {};

    if (["Present", "Late", "Incomplete", "Absent"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.date) filter.date = req.query.date;
    if (req.query.search) {
      const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.name = { $regex: search, $options: "i" };
    }

    const sortOptions = {
      date_desc: { date: -1, createdAt: -1 },
      date_asc: { date: 1, createdAt: 1 },
      name_asc: { name: 1, date: -1 },
      hours_desc: { totalHours: -1, date: -1 },
    };
    const sort = sortOptions[req.query.sort] || sortOptions.date_desc;

    const countsFilter = { ...filter };
    delete countsFilter.status;

    const [records, total, statusCounts] = await Promise.all([
      Attendance.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit),
      Attendance.countDocuments(filter),
      Attendance.aggregate([
        { $match: countsFilter },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
    ]);

    const counts = {
      Present: 0,
      Late: 0,
      Incomplete: 0,
      Absent: 0,
    };
    for (const item of statusCounts) {
      if (Object.prototype.hasOwnProperty.call(counts, item._id)) {
        counts[item._id] = item.count;
      }
    }

    return res.status(200).json({
      records,
      counts,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });

  } catch (error) {
    console.error("Admin Fetch Attendance Error:", error);
    return res.status(500).json({
      message: "Failed to fetch attendance records",
    });
  }
};

exports.autoMarkAbsent = async () => {
  try {
    const today = getTodayDate();

    const employees = await User.find({
      role: "employee",
      isVerified: true,
    });

    for (let user of employees) {
      const existing = await Attendance.findOne({
        employeeId: user._id,
        date: today,
      });

      if (!existing) {
        await Attendance.create({
          employeeId: user._id,
          name: user.name,
          date: today,
          totalHours: 0,
          status: "Absent",
        });
      }
    }

    console.log("Auto Absent Check Completed");

  } catch (error) {
    console.error("Auto Mark Absent Error:", error);
  }
};

exports.exportAttendanceCSV = async (req, res) => {
  try {
    const filter = {};
    if (req.query.date) filter.date = req.query.date;
    if (["Present", "Late", "Incomplete", "Absent"].includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.search) {
      const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.name = { $regex: search, $options: "i" };
    }
    const records = await Attendance.find(filter).sort({ date: -1 });

    if (!records.length) {
      return res.status(404).json({
        message: "No attendance records found",
      });
    }

    const formattedData = records.map(record => ({
      name: record.name,
      date: record.date,
      loginTime: record.loginTime
        ? new Date(record.loginTime).toLocaleString()
        : "-",
      logoutTime: record.logoutTime
        ? new Date(record.logoutTime).toLocaleString()
        : "-",
      totalHours: record.totalHours,
      status: record.status,
    }));

    const fields = [
      { label: "Employee Name", value: "name" },
      { label: "Date", value: "date" },
      { label: "Login Time", value: "loginTime" },
      { label: "Logout Time", value: "logoutTime" },
      { label: "Total Hours", value: "totalHours" },
      { label: "Status", value: "status" },
    ];

    const parser = new Parser({ fields });
    const csv = parser.parse(formattedData);

    res.header("Content-Type", "text/csv");
    res.attachment("attendance-report.csv");
    return res.send(csv);

  } catch (error) {
    console.error("CSV Export Error:", error);
    return res.status(500).json({
      message: "Failed to export CSV",
    });
  }
};

exports.correctAttendance = async (req, res) => {
  try {
    const { loginTime, logoutTime, status, totalHours } = req.body;
    const attendance = await Attendance.findById(req.params.id);
    if (!attendance) {
      return res.status(404).json({ message: "Attendance record not found" });
    }

    if (loginTime !== undefined) attendance.loginTime = loginTime || undefined;
    if (logoutTime !== undefined) attendance.logoutTime = logoutTime || undefined;
    if (status !== undefined) attendance.status = status;
    if (totalHours !== undefined) attendance.totalHours = totalHours;
    attendance.correctionHistory.push({
      correctedBy: req.user.id,
      changes: { loginTime, logoutTime, status, totalHours },
    });

    await attendance.save();
    return res.status(200).json(attendance);
  } catch (error) {
    console.error("Correct Attendance Error:", error);
    return res.status(500).json({ message: "Failed to correct attendance" });
  }
};

exports.getMonthlySummary = async (req, res) => {
  try {
    const month = String(req.query.month || getIndiaDate().slice(0, 7));
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ message: "Month must use YYYY-MM format" });
    }

    const records = await Attendance.find({
      date: { $regex: `^${month}-` },
    });

    const summary = records.reduce(
      (totals, record) => {
        totals.totalHours += record.totalHours || 0;
        totals.present += record.status === "Present" ? 1 : 0;
        totals.late += record.status === "Late" ? 1 : 0;
        totals.incomplete += record.status === "Incomplete" ? 1 : 0;
        totals.absent += record.status === "Absent" ? 1 : 0;
        return totals;
      },
      { totalHours: 0, present: 0, late: 0, incomplete: 0, absent: 0 }
    );

    summary.totalHours = Number(summary.totalHours.toFixed(2));
    return res.status(200).json({ month, ...summary, records: records.length });
  } catch (error) {
    console.error("Monthly Summary Error:", error);
    return res.status(500).json({ message: "Failed to fetch monthly summary" });
  }
};
