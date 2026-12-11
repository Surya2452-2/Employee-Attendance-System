const Leave = require("../models/Leave");
const User = require("../models/User");
const { recordAuditEvent } = require("../utils/auditLog");

exports.requestLeave = async (req, res) => {
  try {
    const { fromDate, toDate, reason } = req.body;
    if (!fromDate || !toDate || !reason) {
      return res.status(400).json({
        message: "From date, to date, and reason are required",
      });
    }

    if (toDate < fromDate) {
      return res.status(400).json({
        message: "To date cannot be before from date",
      });
    }

    const user = await User.findById(req.user.id).select("name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const leave = await Leave.create({
      employeeId: req.user.id,
      name: user.name,
      fromDate,
      toDate,
      reason: reason.trim(),
    });

    return res.status(201).json(leave);
  } catch (error) {
    console.error("Leave Request Error:", error);
    return res.status(500).json({ message: "Failed to submit leave request" });
  }
};

exports.getMyLeaves = async (req, res) => {
  const leaves = await Leave.find({ employeeId: req.user.id })
    .sort({ createdAt: -1 });
  return res.status(200).json(leaves);
};

exports.getAllLeaves = async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};
  const leaves = await Leave.find(filter).sort({ createdAt: -1 });
  return res.status(200).json(leaves);
};

exports.updateLeaveStatus = async (req, res) => {
  const { status } = req.body;
  if (!["Approved", "Rejected"].includes(status)) {
    return res.status(400).json({ message: "Invalid leave status" });
  }

  const leave = await Leave.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );

  if (!leave) {
    return res.status(404).json({ message: "Leave request not found" });
  }

  await recordAuditEvent({
    req,
    action: "leave.status.updated",
    targetType: "leave",
    targetId: leave._id,
    targetLabel: leave.name,
    details: { status, fromDate: leave.fromDate, toDate: leave.toDate },
  });

  return res.status(200).json(leave);
};
