const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { createAdminAccount } = require("../controllers/authController");

const originalFindOne = User.findOne;
const originalCreate = User.create;
const originalAuditCreate = AuditLog.create;
const ownerId = "507f1f77bcf86cd799439011";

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

function mockOwnerLookup() {
  User.findOne = (filter) => {
    if (filter.role === "admin") {
      const query = {
        sort() {
          return this;
        },
        select() {
          return this;
        },
        lean: async () => ({ _id: ownerId }),
      };
      return query;
    }
    return Promise.resolve(null);
  };
}

test.beforeEach(() => {
  mockOwnerLookup();
  AuditLog.create = async () => ({});
});

test.afterEach(() => {
  User.findOne = originalFindOne;
  User.create = originalCreate;
  AuditLog.create = originalAuditCreate;
});

test("only the oldest admin can create another admin account", async () => {
  let created = false;
  User.create = async () => {
    created = true;
  };
  const response = createResponse();

  await createAdminAccount(
    {
      user: { id: "607f1f77bcf86cd799439012" },
      body: { name: "New Admin", email: "new@example.com", password: "password123" },
    },
    response
  );

  assert.equal(response.statusCode, 403);
  assert.equal(created, false);
});

test("workspace owner creates a password-hashed admin without returning credentials", async () => {
  let createdAdmin;
  User.create = async (data) => {
    createdAdmin = { ...data, _id: "707f1f77bcf86cd799439013", createdAt: new Date() };
    return createdAdmin;
  };
  const response = createResponse();

  await createAdminAccount(
    {
      user: { id: ownerId, name: "Owner" },
      body: { name: "New Admin", email: "NEW@example.com", password: "password123" },
    },
    response
  );

  assert.equal(response.statusCode, 201);
  assert.equal(createdAdmin.email, "new@example.com");
  assert.equal(await bcrypt.compare("password123", createdAdmin.password), true);
  assert.equal(Object.prototype.hasOwnProperty.call(response.body, "password"), false);
});
