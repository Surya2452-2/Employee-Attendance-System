const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  logout,
  getProfile,
  getAdminAccounts,
  createAdminAccount,
  updateProfile,
  changeProfilePassword,
  getEmployees,
  updateEmployeeStatus,
} = require("../controllers/authController");
const { protect, authorize } = require("../middleware/authMiddleware");
const authLimiter = require("../middleware/rateLimitMiddleware");

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/logout", logout);
router.get("/profile", protect, authorize("admin"), getProfile);
router.patch("/profile", protect, authorize("admin"), updateProfile);
router.patch("/profile/password", protect, authorize("admin"), changeProfilePassword);
router.get("/admins", protect, authorize("admin"), getAdminAccounts);
router.post("/admins", protect, authorize("admin"), createAdminAccount);
router.get("/employees", protect, authorize("admin"), getEmployees);
router.patch("/employees/:id", protect, authorize("admin"), updateEmployeeStatus);

module.exports = router;
