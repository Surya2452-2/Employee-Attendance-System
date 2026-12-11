const OrganizationSettings = require("../models/OrganizationSettings");
const { getOrganizationSettings } = require("../utils/organizationSettings");
const { recordAuditEvent } = require("../utils/auditLog");

exports.getSettings = async (req, res) => {
  try {
    const settings = await getOrganizationSettings();
    return res.status(200).json(settings);
  } catch (error) {
    console.error("Organization Settings Fetch Error:", error);
    return res.status(500).json({ message: "Failed to fetch organization settings" });
  }
};

exports.updateSettings = async (req, res) => {
  try {
    const organizationName = String(req.body.organizationName || "").trim();
    const lateAfter = String(req.body.lateAfter || "");
    const dayEnd = String(req.body.dayEnd || "");
    const requiredHours = Number(req.body.requiredHours);
    const clockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!organizationName || organizationName.length > 80) {
      return res.status(400).json({
        message: "Organization name must contain 1 to 80 characters",
      });
    }

    if (!clockPattern.test(lateAfter) || !clockPattern.test(dayEnd)) {
      return res.status(400).json({ message: "Enter valid 24-hour times" });
    }

    if (lateAfter >= dayEnd) {
      return res.status(400).json({
        message: "The day-end time must be later than the late-arrival cutoff",
      });
    }

    if (!Number.isFinite(requiredHours) || requiredHours < 1 || requiredHours > 24) {
      return res.status(400).json({
        message: "Required daily hours must be between 1 and 24",
      });
    }

    const settings = await OrganizationSettings.findOneAndUpdate(
      { key: "organization" },
      {
        $set: { organizationName, lateAfter, dayEnd, requiredHours },
        $setOnInsert: { key: "organization" },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await recordAuditEvent({
      req,
      action: "settings.updated",
      targetType: "organization",
      targetId: settings._id,
      targetLabel: organizationName,
      details: { organizationName, lateAfter, dayEnd, requiredHours },
    });

    return res.status(200).json(settings);
  } catch (error) {
    console.error("Organization Settings Update Error:", error);
    return res.status(500).json({ message: "Failed to update organization settings" });
  }
};
