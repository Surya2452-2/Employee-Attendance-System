const INDIA_TIME_ZONE = "Asia/Kolkata";

function getIndiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return `${values.year}-${values.month}-${values.day}`;
}

function getIndiaTime(date = new Date()) {
  return new Date(
    date.toLocaleString("en-US", { timeZone: INDIA_TIME_ZONE })
  );
}

function setClock(date, time) {
  const [hours, minutes] = time.split(":").map(Number);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function getAttendanceStatus(date = new Date(), lateAfter = "09:30") {
  const indiaTime = getIndiaTime(date);
  const threshold = setClock(new Date(indiaTime), lateAfter);
  return indiaTime > threshold ? "Late" : "Present";
}

function getCappedLogout(loginTime, logoutTime = new Date(), dayEnd = "18:30") {
  const login = getIndiaTime(loginTime);
  const logout = getIndiaTime(logoutTime);
  const cappedEnd = setClock(new Date(login), dayEnd);
  return logout > cappedEnd ? cappedEnd : logout;
}

function getWorkingHours(loginTime, logoutTime = new Date(), dayEnd = "18:30") {
  const cappedLogout = getCappedLogout(loginTime, logoutTime, dayEnd);
  const indiaLogin = getIndiaTime(loginTime);
  const hours = (cappedLogout - indiaLogin) / (1000 * 60 * 60);
  return Number(hours.toFixed(2));
}

module.exports = {
  getIndiaDate,
  getIndiaTime,
  getAttendanceStatus,
  getCappedLogout,
  getWorkingHours,
};
