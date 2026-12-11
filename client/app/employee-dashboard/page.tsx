"use client";

import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "../components/Brand";
import { DatePicker } from "../components/DatePicker";
import { getTokenName, getTokenRole } from "../lib/auth";
import { apiUrl } from "../lib/api";

type AttendanceRecord = {
  date: string;
  loginTime?: string;
  logoutTime?: string;
  totalHours?: number;
  status: string;
};

type LeaveRecord = {
  _id?: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: string;
};

type DashboardTab = "overview" | "attendance" | "leave";

const navigation: { id: DashboardTab; label: string; icon: IconName }[] = [
  { id: "overview", label: "Overview", icon: "overview" },
  { id: "attendance", label: "Attendance", icon: "attendance" },
  { id: "leave", label: "Leave requests", icon: "leave" },
];

const timeZone = "Asia/Kolkata";

function getIndiaDateValue() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function formatIndiaDate(value: string) {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00+05:30`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(date);
}

function formatIndiaTime(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
  }).format(date);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "E";
}

function displayStatus(status: string) {
  return status.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

type IconName = "overview" | "attendance" | "leave" | "logout" | "calendar" | "clock" | "check" | "arrow" | "briefcase" | "spark";

function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const common = {
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  const paths: Record<IconName, ReactNode> = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    attendance: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    leave: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3h-6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
  };
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" {...common}>{paths[name]}</svg>;
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const color =
    normalized === "present" || normalized === "approved"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/10"
      : normalized === "late"
        ? "bg-amber-50 text-amber-700 ring-amber-600/10"
        : normalized === "pending"
          ? "bg-sky-50 text-sky-700 ring-sky-600/10"
          : normalized === "rejected" || normalized === "absent"
            ? "bg-rose-50 text-rose-700 ring-rose-600/10"
            : "bg-slate-100 text-slate-600 ring-slate-500/10";
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${color}`}>{displayStatus(status)}</span>;
}

function AttendanceTable({ records }: { records: AttendanceRecord[] }) {
  if (!records.length) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center">
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm"><Icon name="calendar" /></span>
        <p className="text-sm font-semibold text-slate-700">No attendance records yet</p>
        <p className="mt-1 text-sm text-slate-500">Your check-ins will appear here.</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-3 sm:hidden">
        {records.map((record, index) => (
          <div key={`${record.date}-${index}`} className="rounded-2xl border border-slate-100 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold text-slate-800">{formatIndiaDate(record.date)}</p>
              <StatusBadge status={record.status} />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div><p className="text-slate-400">Check in</p><p className="mt-1 font-medium text-slate-700">{formatIndiaTime(record.loginTime)}</p></div>
              <div><p className="text-slate-400">Check out</p><p className="mt-1 font-medium text-slate-700">{formatIndiaTime(record.logoutTime)}</p></div>
              <div><p className="text-slate-400">Hours</p><p className="mt-1 font-medium text-slate-700">{record.totalHours ? `${record.totalHours}h` : "—"}</p></div>
            </div>
          </div>
        ))}
      </div>
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full min-w-[610px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <th className="pb-3 pr-4">Date</th>
              <th className="pb-3 pr-4">Check in</th>
              <th className="pb-3 pr-4">Check out</th>
              <th className="pb-3 pr-4">Hours</th>
              <th className="pb-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {records.map((record, index) => (
              <tr key={`${record.date}-${index}`} className="text-slate-600">
                <td className="py-4 pr-4 font-medium text-slate-800">{formatIndiaDate(record.date)}</td>
                <td className="py-4 pr-4">{formatIndiaTime(record.loginTime)}</td>
                <td className="py-4 pr-4">{formatIndiaTime(record.logoutTime)}</td>
                <td className="py-4 pr-4">{record.totalHours ? `${record.totalHours}h` : "—"}</td>
                <td className="py-4"><StatusBadge status={record.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function EmployeeDashboard() {
  const router = useRouter();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submittingLeave, setSubmittingLeave] = useState(false);
  const [attendanceError, setAttendanceError] = useState("");
  const [leaveError, setLeaveError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reason, setReason] = useState("");
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [employeeName, setEmployeeName] = useState("Employee");
  const [todayValue, setTodayValue] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || getTokenRole(token) !== "employee") {
      router.push("/employeelogin");
      return;
    }

    setEmployeeName(getTokenName(token) ?? "Employee");
    setTodayValue(getIndiaDateValue());
    let active = true;

    const loadDashboard = async () => {
      try {
        const [attendanceResponse, leaveResponse] = await Promise.all([
          fetch(apiUrl("/api/attendance/my"), { headers: { Authorization: `Bearer ${token}` } }),
          fetch(apiUrl("/api/leaves/my"), { headers: { Authorization: `Bearer ${token}` } }),
        ]);
        if (!active) return;

        if (attendanceResponse.ok) {
          setRecords(await attendanceResponse.json());
        } else {
          const data = await attendanceResponse.json();
          setAttendanceError(data.message || "Unable to load attendance records.");
        }

        if (leaveResponse.ok) {
          setLeaves(await leaveResponse.json());
        } else {
          const data = await leaveResponse.json();
          setLeaveError(data.message || "Unable to load leave requests.");
        }
      } catch {
        if (active) setAttendanceError("Unable to connect to the server. Please try again.");
      } finally {
        if (active) setLoadingData(false);
      }
    };

    void loadDashboard();
    return () => { active = false; };
  }, [router]);

  const refresh = async (token: string) => {
    const [attendanceResponse, leaveResponse] = await Promise.all([
      fetch(apiUrl("/api/attendance/my"), { headers: { Authorization: `Bearer ${token}` } }),
      fetch(apiUrl("/api/leaves/my"), { headers: { Authorization: `Bearer ${token}` } }),
    ]);
    if (attendanceResponse.ok) setRecords(await attendanceResponse.json());
    if (leaveResponse.ok) setLeaves(await leaveResponse.json());
  };

  const todayRecord = records.find((record) => record.date.slice(0, 10) === todayValue);
  const monthRecords = todayValue ? records.filter((record) => record.date.slice(0, 7) === todayValue.slice(0, 7)) : [];
  const attendedDays = monthRecords.filter((record) => record.loginTime).length;
  const lateDays = monthRecords.filter((record) => record.status.toLowerCase() === "late").length;
  const monthlyHours = monthRecords.reduce((total, record) => total + (Number(record.totalHours) || 0), 0);
  const pendingLeaves = leaves.filter((leave) => leave.status.toLowerCase() === "pending").length;
  const firstName = employeeName.trim().split(/\s+/)[0] || "Employee";
  const tabTitle = navigation.find((item) => item.id === activeTab)?.label ?? "Overview";

  const markAttendance = async (action: "login" | "logout") => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/employeelogin");
      return;
    }
    setLoading(true);
    setAttendanceError("");
    try {
      const response = await fetch(apiUrl(`/api/attendance/${action}`), {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to update attendance.");
      await refresh(token);
    } catch (error) {
      setAttendanceError(error instanceof Error ? error.message : "Unable to update attendance.");
    } finally {
      setLoading(false);
    }
  };

  const submitLeave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLeaveError("");
    if (!startDate || !endDate || !reason.trim()) {
      setLeaveError("Please complete all fields.");
      return;
    }
    if (new Date(`${endDate}T00:00:00`) < new Date(`${startDate}T00:00:00`)) {
      setLeaveError("End date cannot be before start date.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/employeelogin");
      return;
    }
    setSubmittingLeave(true);
    try {
      const response = await fetch(apiUrl("/api/leaves"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fromDate: startDate, toDate: endDate, reason: reason.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to submit your leave request.");
      setStartDate("");
      setEndDate("");
      setReason("");
      await refresh(token);
    } catch (error) {
      setLeaveError(error instanceof Error ? error.message : "Unable to submit your leave request.");
    } finally {
      setSubmittingLeave(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    router.push("/employeelogin");
  };

  const currentStatus = todayRecord?.logoutTime
    ? "Day complete"
    : todayRecord?.loginTime
      ? "Checked in"
      : "Not checked in";

  return (
    <main className="min-h-screen bg-[#f5f7f6] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] flex-col bg-[#102e29] px-5 py-6 text-white lg:flex">
        <div className="px-2"><BrandMark light title="Daybook" subtitle="Employee workspace" /></div>
        <div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/50">Workspace</div>
        <nav className="mt-3 space-y-1.5" aria-label="Employee navigation">
          {navigation.map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${activeTab === item.id ? "bg-emerald-300 text-[#102e29] shadow-lg shadow-black/10" : "text-emerald-50/75 hover:bg-white/10 hover:text-white"}`}>
              <Icon name={item.icon} className="h-[18px] w-[18px]" />
              {item.label}
              {item.id === "leave" && pendingLeaves > 0 && <span className={`ml-auto rounded-full px-2 py-0.5 text-[11px] font-bold ${activeTab === item.id ? "bg-[#102e29]/10 text-[#102e29]" : "bg-white/10 text-white"}`}>{pendingLeaves}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-200 text-sm font-bold text-[#102e29]">{initials(employeeName)}</span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{employeeName}</p>
                <p className="mt-0.5 text-xs text-emerald-100/55">Employee account</p>
              </div>
            </div>
            <button onClick={logout} className="mt-4 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-emerald-50/70 transition hover:bg-white/10 hover:text-white">
              <Icon name="logout" className="h-4 w-4" /> Sign out
            </button>
          </div>
          <p className="mt-5 px-2 text-[11px] text-emerald-100/35">A better rhythm for every workday.</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[250px]">
        <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[68px] max-w-[1440px] items-center justify-between px-4 sm:px-7 lg:px-10">
            <div className="flex items-center gap-3 lg:hidden">
              <BrandMark title="Daybook" subtitle="Employee" />
            </div>
            <div className="hidden lg:block">
              <p className="text-[10px] font-bold uppercase tracking-[0.19em] text-emerald-700">Employee workspace</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">{tabTitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-xs font-medium text-slate-500">Today</p>
                <p className="text-sm font-semibold text-slate-800">{todayValue ? formatIndiaDate(todayValue) : "—"}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e2f2eb] text-sm font-bold text-[#1e6b52]">{initials(employeeName)}</span>
              <button onClick={logout} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 lg:hidden">Sign out</button>
            </div>
          </div>
          <nav className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden" aria-label="Employee navigation">
            {navigation.map((item) => (
              <button key={item.id} type="button" onClick={() => setActiveTab(item.id)} className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${activeTab === item.id ? "bg-[#e2f2eb] text-[#1e6b52]" : "text-slate-500 hover:bg-slate-100"}`}>
                <Icon name={item.icon} className="h-4 w-4" />{item.label}
              </button>
            ))}
          </nav>
        </header>

        <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <Icon name="spark" className="h-4 w-4" /> YOUR WORKDAY, IN ONE PLACE
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {activeTab === "overview" ? `Welcome back, ${firstName}` : tabTitle}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                {activeTab === "overview" ? "A clear view of your attendance, hours, and time away." : activeTab === "attendance" ? "Review your check-ins and daily work hours." : "Plan time away and keep track of your requests."}
              </p>
            </div>
            {todayValue && <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 shadow-sm sm:flex"><Icon name="calendar" className="h-4 w-4 text-emerald-700" />{formatIndiaDate(todayValue)}</div>}
          </div>

          {activeTab === "overview" && (
            <>
              <section className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4" aria-label="Monthly summary">
                <MetricCard icon="attendance" label="Days checked in" value={String(attendedDays)} detail="This month" tone="green" />
                <MetricCard icon="clock" label="Hours worked" value={`${monthlyHours.toFixed(1)}h`} detail="This month" tone="blue" />
                <MetricCard icon="spark" label="Late arrivals" value={String(lateDays)} detail="This month" tone="amber" />
                <MetricCard icon="leave" label="Pending leave" value={String(pendingLeaves)} detail="Awaiting review" tone="violet" />
              </section>

              <section className="grid gap-4 xl:grid-cols-[1.4fr_0.85fr]">
                <div className="relative overflow-hidden rounded-[26px] bg-[#123b32] p-6 text-white shadow-xl shadow-emerald-950/10 sm:p-8">
                  <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/[0.045]" />
                  <div className="pointer-events-none absolute -right-2 -top-10 h-48 w-48 rounded-full border border-white/[0.08]" />
                  <div className="relative flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/65">Today&apos;s attendance</p>
                      <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-[28px]">{currentStatus === "Day complete" ? "Nice work today." : currentStatus === "Checked in" ? "You&apos;re on the clock." : "Ready to start your day?"}</h2>
                      <p className="mt-2 max-w-md text-sm leading-6 text-emerald-50/70">
                        {currentStatus === "Day complete" ? "Your attendance for today is complete. Have a great rest of your day." : currentStatus === "Checked in" ? "Your workday is in progress. Remember to check out when you finish." : "Check in when you begin work to keep your attendance up to date."}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-3 py-1.5 text-xs font-semibold text-emerald-50">
                      <span className={`h-1.5 w-1.5 rounded-full ${todayRecord?.loginTime && !todayRecord.logoutTime ? "animate-pulse bg-emerald-300" : "bg-emerald-200/70"}`} />
                      {currentStatus}
                    </span>
                  </div>

                  <div className="relative mt-8 flex flex-wrap items-center gap-3">
                    <button onClick={() => markAttendance("login")} disabled={loading || loadingData || Boolean(todayRecord?.loginTime)} className="inline-flex min-w-[145px] items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 py-3 text-sm font-bold text-[#10362e] shadow-lg shadow-black/10 transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-45">
                      <Icon name="check" className="h-4 w-4" />{loading && !todayRecord?.loginTime ? "Checking in..." : "Check in"}
                    </button>
                    <button onClick={() => markAttendance("logout")} disabled={loading || loadingData || !todayRecord?.loginTime || Boolean(todayRecord?.logoutTime)} className="inline-flex min-w-[145px] items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-40">
                      <Icon name="arrow" className="h-4 w-4" />{loading && todayRecord?.loginTime ? "Checking out..." : "Check out"}
                    </button>
                  </div>
                  {attendanceError && <p role="alert" className="relative mt-4 rounded-xl border border-rose-200/20 bg-rose-300/10 px-3.5 py-2.5 text-sm text-rose-100">{attendanceError}</p>}
                  <div className="relative mt-7 grid grid-cols-2 gap-3 border-t border-white/10 pt-5">
                    <div><p className="text-xs text-emerald-100/55">Check-in time</p><p className="mt-1 text-sm font-semibold">{formatIndiaTime(todayRecord?.loginTime)}</p></div>
                    <div><p className="text-xs text-emerald-100/55">Check-out time</p><p className="mt-1 text-sm font-semibold">{formatIndiaTime(todayRecord?.logoutTime)}</p></div>
                  </div>
                </div>

                <div className="rounded-[26px] border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.15em] text-slate-400">Your day</p>
                      <h2 className="mt-2 text-lg font-bold text-slate-900">Attendance summary</h2>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eaf5ef] text-emerald-700"><Icon name="briefcase" /></span>
                  </div>
                  <div className="mt-6 space-y-5">
                    <SummaryRow icon="clock" label="Time at work" value={todayRecord?.totalHours ? `${todayRecord.totalHours} hours` : todayRecord?.loginTime ? "In progress" : "Not started"} />
                    <SummaryRow icon="calendar" label="Date" value={todayValue ? formatIndiaDate(todayValue) : "—"} />
                    <SummaryRow icon="check" label="Attendance status" value={todayRecord ? displayStatus(todayRecord.status) : "Not checked in"} />
                  </div>
                  <div className="mt-6 rounded-2xl bg-[#f4f8f5] p-4">
                    <p className="text-sm font-semibold text-slate-800">Keep your records up to date</p>
                    <p className="mt-1.5 text-xs leading-5 text-slate-500">Check in at the start of your workday and check out when you finish.</p>
                  </div>
                </div>
              </section>

              <section className="mt-5 grid gap-4 xl:grid-cols-[1.35fr_0.85fr]">
                <div className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading title="Recent attendance" subtitle="Your latest workday records" actionLabel="View all" onAction={() => setActiveTab("attendance")} />
                  {loadingData ? <LoadingState label="Loading attendance..." /> : attendanceError && !records.length ? <InlineError message={attendanceError} /> : <AttendanceTable records={records.slice(0, 5)} />}
                </div>
                <div className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                  <SectionHeading title="Leave requests" subtitle="Latest updates on your time away" actionLabel="Manage" onAction={() => setActiveTab("leave")} />
                  {loadingData ? <LoadingState label="Loading requests..." /> : leaves.length === 0 ? <EmptyMessage title="No leave requests" detail="Your submitted requests will show up here." /> : (
                    <div className="space-y-3">
                      {leaves.slice(0, 4).map((leave, index) => <LeaveSummary key={leave._id ?? `${leave.fromDate}-${index}`} leave={leave} />)}
                    </div>
                  )}
                  {leaveError && <p role="alert" className="mt-3 text-xs text-rose-600">{leaveError}</p>}
                </div>
              </section>
            </>
          )}

          {activeTab === "attendance" && (
            <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
              <SectionHeading title="Attendance history" subtitle="A complete record of your check-ins and daily hours" />
              {loadingData ? <LoadingState label="Loading attendance..." /> : attendanceError && !records.length ? <InlineError message={attendanceError} /> : <AttendanceTable records={records} />}
              {attendanceError && records.length > 0 && <p role="alert" className="mt-4 text-sm text-rose-600">{attendanceError}</p>}
            </section>
          )}

          {activeTab === "leave" && (
            <section className="grid items-start gap-5 xl:grid-cols-[0.85fr_1.15fr]">
              <div className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <div className="mb-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.15em] text-emerald-700">TIME AWAY</p>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">Request leave</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">Choose your dates and tell your manager why you need time away.</p>
                </div>
                <form onSubmit={submitLeave} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-600">First day</label>
                      <DatePicker value={startDate} onChange={setStartDate} ariaLabel="Leave start date" placeholder="Select date" />
                    </div>
                    <div>
                      <label className="mb-2 block text-xs font-semibold text-slate-600">Last day</label>
                      <DatePicker value={endDate} onChange={setEndDate} ariaLabel="Leave end date" placeholder="Select date" align="right" />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="leave-reason" className="mb-2 block text-xs font-semibold text-slate-600">Reason</label>
                    <textarea id="leave-reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={4} placeholder="Add a short note for your manager..." className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10" />
                  </div>
                  {leaveError && <p role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">{leaveError}</p>}
                  <button type="submit" disabled={submittingLeave} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#17634d] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/10 transition hover:bg-[#125440] disabled:cursor-not-allowed disabled:opacity-60">
                    {submittingLeave ? "Submitting request..." : "Submit leave request"}{!submittingLeave && <Icon name="arrow" className="h-4 w-4" />}
                  </button>
                </form>
              </div>

              <div className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <SectionHeading title="Your requests" subtitle="Track the status and dates of your leave" />
                {loadingData ? <LoadingState label="Loading leave requests..." /> : leaveError && !leaves.length ? <InlineError message={leaveError} /> : leaves.length === 0 ? <EmptyMessage title="Nothing here yet" detail="Once you submit a request, you can follow its progress here." /> : (
                  <div className="space-y-3">
                    {leaves.map((leave, index) => <LeaveCard key={leave._id ?? `${leave.fromDate}-${index}`} leave={leave} />)}
                  </div>
                )}
              </div>
            </section>
          )}
          <footer className="mt-9 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-5 text-xs text-slate-400">
            <span>Daybook · Employee workspace</span><span>Attendance dates and times shown in India Standard Time</span>
          </footer>
        </div>
      </div>
    </main>
  );
}

function MetricCard({ icon, label, value, detail, tone }: { icon: IconName; label: string; value: string; detail: string; tone: "green" | "blue" | "amber" | "violet" }) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    blue: "bg-blue-50 text-blue-700",
    amber: "bg-amber-50 text-amber-700",
    violet: "bg-violet-50 text-violet-700",
  };
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:rounded-[22px] sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold leading-4 text-slate-500 sm:text-xs">{label}</span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon name={icon} className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400 sm:text-xs">{detail}</p>
    </div>
  );
}

function SummaryRow({ icon, label, value }: { icon: IconName; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-50 text-slate-500"><Icon name={icon} className="h-4 w-4" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-400">{label}</p>
        <p className="mt-0.5 truncate text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

function SectionHeading({ title, subtitle, actionLabel, onAction }: { title: string; subtitle: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">{subtitle}</p>
      </div>
      {actionLabel && onAction && <button onClick={onAction} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50">{actionLabel}<Icon name="arrow" className="h-3.5 w-3.5" /></button>}
    </div>
  );
}

function LeaveSummary({ leave }: { leave: LeaveRecord }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-800">{formatIndiaDate(leave.fromDate)} <span className="font-normal text-slate-400">to</span> {formatIndiaDate(leave.toDate)}</p>
        <p className="mt-1 truncate text-xs text-slate-500">{leave.reason}</p>
      </div>
      <StatusBadge status={leave.status} />
    </div>
  );
}

function LeaveCard({ leave }: { leave: LeaveRecord }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Icon name="calendar" className="h-4 w-4 text-emerald-700" />{formatIndiaDate(leave.fromDate)} <span className="font-normal text-slate-400">to</span> {formatIndiaDate(leave.toDate)}</div>
        <StatusBadge status={leave.status} />
      </div>
      <p className="mt-3 border-t border-slate-200/70 pt-3 text-sm leading-6 text-slate-600">{leave.reason}</p>
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return <div className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-5 text-sm text-slate-500"><span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600/20 border-t-emerald-600" />{label}</div>;
}

function InlineError({ message }: { message: string }) {
  return <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{message}</p>;
}

function EmptyMessage({ title, detail }: { title: string; detail: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center"><p className="text-sm font-semibold text-slate-700">{title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p></div>;
}
