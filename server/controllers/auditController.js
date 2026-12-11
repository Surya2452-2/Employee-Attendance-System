const AuditLog = require("../models/AuditLog");
const Attendance = require("../models/Attendance");
const User = require("../models/User");

exports.getAuditLog = async (req, res) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const filter = {};
    if (req.query.action) filter.action = String(req.query.action);
    if (req.query.search) {
      const search = String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { actorName: { $regex: search, $options: "i" } },
        { targetLabel: { $regex: search, $options: "i" } },
        { action: { $regex: search, $options: "i" } },
      ];
    }

    const correctionHistory = [
      { $unwind: "$correctionHistory" },
      {
        $lookup: {
          from: User.collection.name,
          localField: "correctionHistory.correctedBy",
          foreignField: "_id",
          as: "actor",
        },
      },
      { $unwind: { path: "$actor", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: {
            $concat: [
              "correction:",
              { $toString: "$_id" },
              ":",
              { $toString: "$correctionHistory._id" },
            ],
          },
          action: { $literal: "attendance.corrected" },
          actorName: { $ifNull: ["$actor.name", "Administrator"] },
          targetType: { $literal: "attendance" },
          targetId: "$_id",
          targetLabel: { $concat: ["$name", " · ", "$date"] },
          details: "$correctionHistory.changes",
          createdAt: "$correctionHistory.correctedAt",
        },
      },
    ];

    const [result] = await AuditLog.aggregate([
      {
        $project: {
          _id: 1,
          action: 1,
          actorName: 1,
          targetType: 1,
          targetId: 1,
          targetLabel: 1,
          details: 1,
          createdAt: 1,
        },
      },
      {
        $unionWith: {
          coll: Attendance.collection.name,
          pipeline: correctionHistory,
        },
      },
      { $match: filter },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          entries: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
          ],
          total: [{ $count: "count" }],
        },
      },
    ]);
    const entries = result?.entries || [];
    const total = result?.total[0]?.count || 0;

    return res.status(200).json({
      entries,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Audit Log Fetch Error:", error);
    return res.status(500).json({ message: "Failed to fetch audit log" });
  }
};
