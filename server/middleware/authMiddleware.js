const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const cookieToken = req.cookies?.attendance_token;
    let token = cookieToken;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Token invalid or expired",
    });
  }
};

exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        message: "Not authenticated",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied",
      });
    }

    next();
  };
};

exports.requireEmployeePermission = (permission) => {
  return async (req, res, next) => {
    try {
      if (req.user?.role !== "employee") {
        return res.status(403).json({ message: "Access denied" });
      }

      const user = await User.findById(req.user.id).select(
        `isVerified permissions.${permission}`
      );
      if (!user || !user.isVerified) {
        return res.status(403).json({ message: "Your employee account is inactive" });
      }
      if (user.permissions?.[permission] === false) {
        return res.status(403).json({ message: `Your ${permission} access is disabled` });
      }

      return next();
    } catch (error) {
      console.error("Employee Permission Check Error:", error);
      return res.status(500).json({ message: "Could not verify employee access" });
    }
  };
};
