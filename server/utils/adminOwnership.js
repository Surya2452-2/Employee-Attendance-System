const User = require("../models/User");

async function getWorkspaceOwnerId() {
  const owner = await User.findOne({ role: "admin" })
    .sort({ createdAt: 1, _id: 1 })
    .select("_id")
    .lean();
  return owner ? String(owner._id) : null;
}

async function isWorkspaceOwner(userId) {
  const ownerId = await getWorkspaceOwnerId();
  return ownerId !== null && ownerId === String(userId);
}

module.exports = { getWorkspaceOwnerId, isWorkspaceOwner };
