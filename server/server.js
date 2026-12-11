const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const adminRoutes = require("./routes/adminRoutes");
const departmentRoutes = require("./routes/departmentRoutes");

const { protect, authorize } = require("./middleware/authMiddleware");
const { autoMarkAbsent } = require("./controllers/attendanceController");

const app = express();

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is required");
  process.exit(1);
}

if (!process.env.MONGO_URI) {
  console.error("MONGO_URI is required");
  process.exit(1);
}

app.use(helmet());

app.use(
  cors({
    origin: (process.env.FRONTEND_URLS || "http://localhost:3000")
      .split(",")
      .map((url) => url.trim()),
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

connectDB()
  .then(() => {
    console.log("Database Connected");
    autoMarkAbsent();
    setInterval(autoMarkAbsent, 60 * 60 * 1000);
  })
  .catch((err) => {
    console.error("DB Connection Failed:", err.message);
  });

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/departments", departmentRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "employee-attendance-api",
  });
});

app.get(
  "/api/admin/test",
  protect,
  authorize("admin"),
  (req, res) => {
    res.json({
      message: "Admin access granted",
      user: req.user,
    });
  }
);

app.get(
  "/api/user/test",
  protect,
  (req, res) => {
    res.json({
      message: "User authenticated",
      user: req.user,
    });
  }
);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "Attendance Backend Running",
  });
});

app.use((err, req, res, next) => {
  console.error("Global Error:", err.message);
  res.status(500).json({
    message: "Something went wrong",
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
