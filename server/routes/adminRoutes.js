const express = require("express");
const { protect, authorize } = require("../middleware/authMiddleware");
const { getAuditLog } = require("../controllers/auditController");
const {
  getSettings,
  updateSettings,
} = require("../controllers/settingsController");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/audit-log", getAuditLog);
router.get("/settings", getSettings);
router.patch("/settings", updateSettings);

module.exports = router;
