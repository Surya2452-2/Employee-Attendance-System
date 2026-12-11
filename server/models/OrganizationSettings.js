const mongoose = require("mongoose");

const organizationSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "organization",
      unique: true,
    },
    organizationName: {
      type: String,
      default: "Daybook Attendance",
      trim: true,
      maxlength: 80,
    },
    lateAfter: {
      type: String,
      default: "09:30",
    },
    dayEnd: {
      type: String,
      default: "18:30",
    },
    requiredHours: {
      type: Number,
      default: 8,
      min: 1,
      max: 24,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("OrganizationSettings", organizationSettingsSchema);
