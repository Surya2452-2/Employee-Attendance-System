const User = require("../models/User");
const Department = require("../models/Department");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { recordAuditEvent } = require("../utils/auditLog");
const { getWorkspaceOwnerId, isWorkspaceOwner } = require("../utils/adminOwnership");

exports.signup = async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (role !== "employee") {
      return res.status(403).json({
        message: "Only employee accounts can be created through public signup",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role,
      isVerified: true,
    });

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Signup failed" });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (user.role === "employee" && !user.isVerified) {
      return res.status(403).json({ message: "This employee account is inactive" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
        name: user.name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.cookie("attendance_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    });

    res.status(200).json({
      message: "Login successful",
      token,
      role: user.role,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Login failed" });
  }
};

exports.logout = (req, res) => {
  res.clearCookie("attendance_token");
  return res.status(200).json({ message: "Logout successful" });
};

exports.getProfile = async (req, res) => {
  try {
    const [user, ownerId] = await Promise.all([
      User.findOne({ _id: req.user.id, role: "admin" })
        .select("name email role createdAt"),
      getWorkspaceOwnerId(),
    ]);

    if (!user) {
      return res.status(404).json({ message: "Admin profile not found" });
    }

    return res.status(200).json({
      ...user.toObject(),
      isOwner: ownerId === String(user._id),
    });
  } catch (error) {
    console.error("Admin Profile Error:", error);
    return res.status(500).json({ message: "Failed to fetch admin profile" });
  }
};

exports.getAdminAccounts = async (req, res) => {
  try {
    if (!(await isWorkspaceOwner(req.user.id))) {
      return res.status(403).json({ message: "Only the workspace owner can manage admin accounts" });
    }

    const [admins, ownerId] = await Promise.all([
      User.find({ role: "admin" })
        .select("name email createdAt")
        .sort({ createdAt: 1, _id: 1 })
        .lean(),
      getWorkspaceOwnerId(),
    ]);
    return res.status(200).json(
      admins.map((admin) => ({
        ...admin,
        isOwner: String(admin._id) === ownerId,
      }))
    );
  } catch (error) {
    console.error("Admin Account List Error:", error);
    return res.status(500).json({ message: "Failed to fetch admin accounts" });
  }
};

exports.createAdminAccount = async (req, res) => {
  try {
    if (!(await isWorkspaceOwner(req.user.id))) {
      return res.status(403).json({ message: "Only the workspace owner can add admins" });
    }

    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = req.body.password;
    if (!name || name.length > 100 || !email || email.length > 254 || !password) {
      return res.status(400).json({
        message: "Name, valid email, and password are required",
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Invalid email address" });
    }
    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }
    if (Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({ message: "Password must be no more than 72 bytes" });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }

    const admin = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 10),
      role: "admin",
      isVerified: true,
    });
    await recordAuditEvent({
      req,
      action: "admin.created",
      targetType: "user",
      targetId: admin._id,
      targetLabel: admin.name,
      details: { email: admin.email },
    });

    return res.status(201).json({
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      createdAt: admin.createdAt,
      isOwner: false,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account with that email already exists" });
    }
    console.error("Admin Account Create Error:", error);
    return res.status(500).json({ message: "Failed to create admin account" });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Invalid email address" });
    }

    const user = await User.findOne({ _id: req.user.id, role: "admin" });
    if (!user) {
      return res.status(404).json({ message: "Admin profile not found" });
    }

    user.name = name;
    user.email = email;
    await user.save();

    await recordAuditEvent({
      req,
      action: "admin.profile.updated",
      targetType: "user",
      targetId: user._id,
      targetLabel: user.name,
      details: { name: user.name, email: user.email },
    });
    const isOwner = await isWorkspaceOwner(req.user.id);

    return res.status(200).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      isOwner,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "That email address is already in use" });
    }
    console.error("Admin Profile Update Error:", error);
    return res.status(500).json({ message: "Failed to update admin profile" });
  }
};

exports.changeProfilePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      !currentPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        message: "Current password and new password are required",
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        message: "New password must be at least 8 characters",
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: "Choose a new password different from your current password",
      });
    }

    const user = await User.findOne({ _id: req.user.id, role: "admin" });
    if (!user) {
      return res.status(404).json({ message: "Admin profile not found" });
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isCurrentPasswordValid) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    await recordAuditEvent({
      req,
      action: "admin.password.changed",
      targetType: "user",
      targetId: user._id,
      targetLabel: user.name,
    });

    return res.status(200).json({ message: "Password updated successfully" });
  } catch (error) {
    console.error("Admin Password Update Error:", error);
    return res.status(500).json({ message: "Failed to update password" });
  }
};

exports.getEmployees = async (req, res) => {
  try {
    const employees = await User.find({ role: "employee" })
      .select("name email isVerified createdAt departmentId permissions")
      .populate("departmentId", "name")
      .sort({ name: 1 });
    return res.status(200).json(employees);
  } catch (error) {
    console.error("Employee List Error:", error);
    return res.status(500).json({ message: "Failed to fetch employees" });
  }
};

exports.updateEmployeeStatus = async (req, res) => {
  try {
    const { isVerified, departmentId, permissions } = req.body;
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "Invalid employee ID" });
    }
    const hasVerification = Object.prototype.hasOwnProperty.call(req.body, "isVerified");
    const hasDepartment = Object.prototype.hasOwnProperty.call(req.body, "departmentId");
    const hasPermissions = Object.prototype.hasOwnProperty.call(req.body, "permissions");
    if (!hasVerification && !hasDepartment && !hasPermissions) {
      return res.status(400).json({ message: "No employee access changes were provided" });
    }
    if (hasVerification && typeof isVerified !== "boolean") {
      return res.status(400).json({ message: "isVerified must be a boolean" });
    }
    if (hasDepartment && departmentId !== null && departmentId !== "") {
      if (typeof departmentId !== "string" || !mongoose.Types.ObjectId.isValid(departmentId)) {
        return res.status(400).json({ message: "Invalid department ID" });
      }
      const department = await Department.findById(departmentId);
      if (!department) {
        return res.status(400).json({ message: "Department not found" });
      }
    }
    if (hasPermissions) {
      if (!permissions || typeof permissions !== "object" || Array.isArray(permissions)) {
        return res.status(400).json({ message: "Permissions must be an object" });
      }
      const permissionKeys = Object.keys(permissions);
      if (
        permissionKeys.length === 0 ||
        permissionKeys.some((key) => !["attendance", "leave"].includes(key)) ||
        permissionKeys.some((key) => typeof permissions[key] !== "boolean")
      ) {
        return res.status(400).json({ message: "Only boolean attendance and leave permissions can be changed" });
      }
    }

    const employee = await User.findOne({ _id: req.params.id, role: "employee" })
      .select("name email isVerified departmentId permissions");

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const previousAccess = {
      isVerified: employee.isVerified,
      departmentId: employee.departmentId ? String(employee.departmentId) : null,
      permissions: {
        attendance: employee.permissions?.attendance !== false,
        leave: employee.permissions?.leave !== false,
      },
    };
    const updates = {};
    if (hasVerification) updates.isVerified = isVerified;
    if (hasDepartment) updates.departmentId = departmentId || null;
    if (hasPermissions) {
      for (const [permission, enabled] of Object.entries(permissions)) {
        updates[`permissions.${permission}`] = enabled;
      }
    }
    const updatedEmployee = await User.findOneAndUpdate(
      { _id: req.params.id, role: "employee" },
      { $set: updates },
      { new: true, runValidators: true }
    )
      .select("name email isVerified departmentId permissions")
      .populate("departmentId", "name");
    if (!updatedEmployee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    await recordAuditEvent({
      req,
      action: "employee.access.updated",
      targetType: "user",
      targetId: updatedEmployee._id,
      targetLabel: updatedEmployee.name,
      details: {
        before: previousAccess,
        after: {
          isVerified: updatedEmployee.isVerified,
          departmentId: updatedEmployee.departmentId?._id
            ? String(updatedEmployee.departmentId._id)
            : null,
          permissions: updatedEmployee.permissions,
        },
      },
    });

    return res.status(200).json({
      _id: updatedEmployee._id,
      name: updatedEmployee.name,
      email: updatedEmployee.email,
      isVerified: updatedEmployee.isVerified,
      departmentId: updatedEmployee.departmentId,
      permissions: updatedEmployee.permissions,
    });
  } catch (error) {
    console.error("Employee Status Error:", error);
    return res.status(500).json({ message: "Failed to update employee" });
  }
};
