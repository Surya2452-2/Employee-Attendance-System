const mongoose = require("mongoose");
const Department = require("../models/Department");
const User = require("../models/User");
const { recordAuditEvent } = require("../utils/auditLog");

exports.getDepartments = async (req, res) => {
  try {
    const [departments, employeeCounts] = await Promise.all([
      Department.find().sort({ name: 1 }),
      User.aggregate([
        { $match: { role: "employee", departmentId: { $ne: null } } },
        { $group: { _id: "$departmentId", count: { $sum: 1 } } },
      ]),
    ]);
    const countByDepartment = new Map(
      employeeCounts.map((entry) => [String(entry._id), entry.count])
    );

    return res.status(200).json(
      departments.map((department) => ({
        ...department.toObject(),
        employeeCount: countByDepartment.get(String(department._id)) || 0,
      }))
    );
  } catch (error) {
    console.error("Department List Error:", error);
    return res.status(500).json({ message: "Failed to fetch departments" });
  }
};

exports.createDepartment = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    if (!name || name.length > 80 || description.length > 240) {
      return res.status(400).json({
        message: "Enter a department name up to 80 characters and description up to 240 characters",
      });
    }

    const normalizedName = name.toLocaleLowerCase("en");
    const department = await Department.create({ name, normalizedName, description });
    await recordAuditEvent({
      req,
      action: "department.created",
      targetType: "department",
      targetId: department._id,
      targetLabel: department.name,
    });
    return res.status(201).json({ ...department.toObject(), employeeCount: 0 });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "A department with that name already exists" });
    }
    console.error("Department Create Error:", error);
    return res.status(500).json({ message: "Failed to create department" });
  }
};

exports.updateDepartment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    if (!name || name.length > 80 || description.length > 240) {
      return res.status(400).json({
        message: "Enter a department name up to 80 characters and description up to 240 characters",
      });
    }
    const normalizedName = name.toLocaleLowerCase("en");
    const duplicate = await Department.findOne({
      normalizedName,
      _id: { $ne: req.params.id },
    });
    if (duplicate) {
      return res.status(409).json({ message: "A department with that name already exists" });
    }

    const department = await Department.findByIdAndUpdate(
      req.params.id,
      { name, normalizedName, description },
      { new: true, runValidators: true }
    );
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }
    await recordAuditEvent({
      req,
      action: "department.updated",
      targetType: "department",
      targetId: department._id,
      targetLabel: department.name,
      details: { name, description },
    });
    return res.status(200).json(department);
  } catch (error) {
    console.error("Department Update Error:", error);
    return res.status(500).json({ message: "Failed to update department" });
  }
};

exports.deleteDepartment = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid department ID" });
    }
    const department = await Department.findById(req.params.id);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }
    const employeeCount = await User.countDocuments({ departmentId: department._id });
    if (employeeCount > 0) {
      return res.status(409).json({
        message: "Reassign employees before deleting this department",
      });
    }

    await department.deleteOne();
    await recordAuditEvent({
      req,
      action: "department.deleted",
      targetType: "department",
      targetId: department._id,
      targetLabel: department.name,
    });
    return res.status(200).json({ message: "Department deleted" });
  } catch (error) {
    console.error("Department Delete Error:", error);
    return res.status(500).json({ message: "Failed to delete department" });
  }
};
