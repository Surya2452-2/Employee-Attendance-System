const express = require("express");
const {
  protect,
  authorize,
  requireEmployeePermission,
} = require("../middleware/authMiddleware");

const {
  markLogin,
  markLogout,
  getMyAttendance,
  getAllAttendance,
  exportAttendanceCSV,
  correctAttendance,
  getMonthlySummary,
} = require("../controllers/attendanceController");

const router = express.Router();

/* =====================================================
   EMPLOYEE ROUTES
===================================================== */

// Mark attendance (Login)
router.post(
  "/login",
  protect,
  authorize("employee"),
  requireEmployeePermission("attendance"),
  markLogin
);

// Mark logout
router.post(
  "/logout",
  protect,
  authorize("employee"),
  requireEmployeePermission("attendance"),
  markLogout
);

// Get logged-in employee attendance history
router.get(
  "/my",
  protect,
  authorize("employee"),
  requireEmployeePermission("attendance"),
  getMyAttendance
);


/* =====================================================
   ADMIN ROUTES
===================================================== */

// Get all attendance records
router.get(
  "/admin/attendance",
  protect,
  authorize("admin"),
  getAllAttendance
);

// Export attendance as CSV
router.get(
  "/admin/export",
  protect,
  authorize("admin"),
  exportAttendanceCSV
);

router.get(
  "/admin/summary",
  protect,
  authorize("admin"),
  getMonthlySummary
);

router.patch(
  "/admin/:id",
  protect,
  authorize("admin"),
  correctAttendance
);

module.exports = router;
