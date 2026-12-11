const AuditLog = require("../models/AuditLog");

async function recordAuditEvent({
  req,
  action,
  targetType,
  targetId,
  targetLabel,
  details = {},
}) {
  try {
    await AuditLog.create({
      action,
      actorId: req.user.id,
      actorName: req.user.name || "Administrator",
      targetType,
      targetId,
      targetLabel,
      details,
    });
  } catch (error) {
    console.error(`Audit log failed (${action}):`, error);
  }
}

module.exports = { recordAuditEvent };
