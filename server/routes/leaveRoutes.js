const express = require("express");
const {
  protect,
  authorize,
  requireEmployeePermission,
} = require("../middleware/authMiddleware");
const {
  requestLeave,
  getMyLeaves,
  getAllLeaves,
  updateLeaveStatus,
} = require("../controllers/leaveController");

const router = express.Router();

router.post(
  "/",
  protect,
  authorize("employee"),
  requireEmployeePermission("leave"),
  requestLeave
);
router.get("/my", protect, authorize("employee"), getMyLeaves);
router.get("/admin", protect, authorize("admin"), getAllLeaves);
router.patch("/admin/:id", protect, authorize("admin"), updateLeaveStatus);

module.exports = router;
