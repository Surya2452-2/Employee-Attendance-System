const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { changeProfilePassword } = require("../controllers/authController");

const originalFindOne = User.findOne;
const originalAuditCreate = AuditLog.create;
const adminId = "507f1f77bcf86cd799439011";

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test.beforeEach(() => {
  AuditLog.create = async () => ({});
});

test.afterEach(() => {
  User.findOne = originalFindOne;
  AuditLog.create = originalAuditCreate;
});

test("password changes require a current password and an eight-character minimum", async () => {
  const missingPasswordResponse = createResponse();
  await changeProfilePassword(
    { body: {}, user: { id: adminId } },
    missingPasswordResponse
  );
  assert.equal(missingPasswordResponse.statusCode, 400);

  const shortPasswordResponse = createResponse();
  await changeProfilePassword(
    {
      body: { currentPassword: "old-password", newPassword: "short" },
      user: { id: adminId },
    },
    shortPasswordResponse
  );
  assert.equal(shortPasswordResponse.statusCode, 400);
});

test("password changes reject an incorrect current password", async () => {
  const user = {
    password: await bcrypt.hash("correct-password", 4),
    save: async () => assert.fail("Password must not be changed"),
  };
  User.findOne = async () => user;
  const response = createResponse();

  await changeProfilePassword(
    {
      body: { currentPassword: "incorrect-password", newPassword: "new-password" },
      user: { id: adminId },
    },
    response
  );

  assert.equal(response.statusCode, 400);
  assert.equal(response.body.message, "Current password is incorrect");
});

test("password changes verify the current password and store a new hash", async () => {
  const previousHash = await bcrypt.hash("current-password", 4);
  let saved = false;
  const user = {
    password: previousHash,
    save: async () => {
      saved = true;
    },
  };
  User.findOne = async () => user;
  const response = createResponse();

  await changeProfilePassword(
    {
      body: { currentPassword: "current-password", newPassword: "new-password" },
      user: { id: adminId },
    },
    response
  );

  assert.equal(response.statusCode, 200);
  assert.equal(saved, true);
  assert.notEqual(user.password, previousHash);
  assert.equal(await bcrypt.compare("new-password", user.password), true);
});
