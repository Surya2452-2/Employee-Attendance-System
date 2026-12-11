const mongoose = require("mongoose");

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    normalizedName: {
      type: String,
      required: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 240,
      default: "",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Department", departmentSchema);
