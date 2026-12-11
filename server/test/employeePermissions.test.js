const test = require("node:test");
const assert = require("node:assert/strict");
const User = require("../models/User");
const { requireEmployeePermission } = require("../middleware/authMiddleware");
const { login } = require("../controllers/authController");

const originalFindById = User.findById;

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

test.afterEach(() => {
  User.findById = originalFindById;
});

test("disabled employee permissions reject the matching operation", async () => {
  User.findById = () => ({
    select: async () => ({
      isVerified: true,
      permissions: { attendance: false },
    }),
  });
  const response = createResponse();
  let continued = false;

  await requireEmployeePermission("attendance")(
    { user: { id: "employee-id", role: "employee" } },
    response,
    () => {
      continued = true;
    }
  );

  assert.equal(response.statusCode, 403);
  assert.equal(continued, false);
});

test("enabled employee permissions allow the operation", async () => {
  User.findById = () => ({
    select: async () => ({
      isVerified: true,
      permissions: { leave: true },
    }),
  });
  const response = createResponse();
  let continued = false;

  await requireEmployeePermission("leave")(
    { user: { id: "employee-id", role: "employee" } },
    response,
    () => {
      continued = true;
    }
  );

  assert.equal(response.statusCode, 200);
  assert.equal(continued, true);
});

test("deactivated employees cannot start a new session", async () => {
  User.findOne = async () => ({ role: "employee", isVerified: false });
  const response = createResponse();

  await login(
    { body: { email: "employee@example.com", password: "password" } },
    response
  );

  assert.equal(response.statusCode, 403);
  assert.equal(response.body.message, "This employee account is inactive");
});
