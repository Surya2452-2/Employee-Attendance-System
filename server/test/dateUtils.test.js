const test = require("node:test");
const assert = require("node:assert/strict");

const {
  getIndiaDate,
  getIndiaTime,
  getAttendanceStatus,
  getWorkingHours,
  getCappedLogout,
} = require("../utils/dateUtils");

test("getIndiaDate uses the India calendar date", () => {
  assert.equal(getIndiaDate(new Date("2026-12-10T20:30:00Z")), "2026-12-11");
});

test("attendance remains present at the 9:30 AM threshold", () => {
  assert.equal(
    getAttendanceStatus(new Date("2026-12-11T04:00:00Z")),
    "Present"
  );
});

test("attendance is late after 9:30 AM", () => {
  assert.equal(
    getAttendanceStatus(new Date("2026-12-11T04:00:01Z")),
    "Late"
  );
});

test("attendance cutoff can be configured", () => {
  const afterTen = new Date("2026-12-11T04:31:00Z");
  assert.equal(getAttendanceStatus(afterTen, "10:00"), "Late");
  assert.equal(getAttendanceStatus(afterTen, "10:02"), "Present");
});

test("logout is capped at 6:30 PM India time", () => {
  const login = new Date("2026-12-11T04:00:00Z");
  const logout = getCappedLogout(login, new Date("2026-12-11T14:30:00Z"));

  assert.equal(logout.getHours(), 18);
  assert.equal(logout.getMinutes(), 30);
});

test("logout cap can be configured", () => {
  const login = new Date("2026-12-11T04:00:00Z");
  const logout = getCappedLogout(
    login,
    new Date("2026-12-11T14:30:00Z"),
    "17:00"
  );
  assert.equal(getIndiaTime(logout).getHours(), 17);
  assert.equal(getIndiaTime(logout).getMinutes(), 0);
});

test("working hours are calculated and rounded", () => {
  const login = new Date("2026-12-11T04:00:00Z");
  const logout = new Date("2026-12-11T10:30:00Z");

  assert.equal(getWorkingHours(login, logout), 6.5);
});
