"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "../components/Brand";
import { DatePicker, MonthPicker } from "../components/DatePicker";
import { DropdownMenu, type DropdownOption } from "../components/DropdownMenu";
import { apiUrl } from "../lib/api";
import { getTokenRole } from "../lib/auth";

type AttendanceRecord = {
  _id: string;
  name: string;
  date: string;
  loginTime?: string;
  logoutTime?: string;
  totalHours: number;
  status: "Present" | "Late" | "Incomplete" | "Absent";
  correctionHistory?: { correctedAt: string }[];
};

type LeaveRecord = {
  _id: string;
  name: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: "Pending" | "Approved" | "Rejected";
};

type Employee = {
  _id: string;
  name: string;
  email: string;
  isVerified: boolean;
  departmentId: { _id: string; name: string } | null;
  permissions: { attendance: boolean; leave: boolean };
};

type Department = {
  _id: string;
  name: string;
  description: string;
  employeeCount: number;
};

type OrganizationSettings = {
  organizationName: string;
  lateAfter: string;
  dayEnd: string;
  requiredHours: number;
};

type AuditEntry = {
  _id: string;
  action: string;
  actorName: string;
  targetType: string;
  targetLabel: string;
  details: Record<string, unknown>;
  createdAt: string;
};

type AdminProfile = {
  _id: string;
  name: string;
  email: string;
  role: "admin";
  createdAt: string;
  isOwner: boolean;
};

type AdminAccount = {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  isOwner: boolean;
};

type Section =
  | "overview"
  | "attendance"
  | "leave"
  | "people"
  | "reports"
  | "profile"
  | "departments"
  | "activity"
  | "settings";
type AttendanceCounts = Record<AttendanceRecord["status"], number>;
type AttendancePagination = { page: number; pages: number; total: number; limit: number };
type AttendanceSort = "date_desc" | "date_asc" | "name_asc" | "hours_desc";

const INDIA_TIME_ZONE = "Asia/Kolkata";

function getIndiaToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: INDIA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatIndiaDate(date: Date | string, includeYear = true) {
  const value = typeof date === "string" ? new Date(`${date}T12:00:00+05:30`) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: INDIA_TIME_ZONE,
    weekday: includeYear ? "long" : undefined,
    day: "2-digit",
    month: includeYear ? "long" : "short",
    year: includeYear ? "numeric" : undefined,
  }).format(value);
}

function getIndiaGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: INDIA_TIME_ZONE,
      hour: "numeric",
      hour12: false,
    }).format(new Date())
  );
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const statusStyle: Record<AttendanceRecord["status"], string> = {
  Present: "border-[#cfe6da] bg-[#eef8f3] text-[#287353]",
  Late: "border-[#eadcaa] bg-[#fff7df] text-[#966d1a]",
  Incomplete: "border-[#eccac1] bg-[#fff1ed] text-[#ad5540]",
  Absent: "border-[#dfe5e1] bg-[#f2f5f3] text-[#69766f]",
};

const statusOptions: DropdownOption[] = [
  { value: "", label: "All statuses", description: "Every attendance state", icon: "✦" },
  { value: "Present", label: "Present", description: "Completed attendance", color: "#287353" },
  { value: "Late", label: "Late", description: "Checked in after schedule", color: "#c69229" },
  { value: "Incomplete", label: "Incomplete", description: "Below required hours", color: "#c46b50" },
  { value: "Absent", label: "Absent", description: "No check-in recorded", color: "#87948d" },
];

const sortOptions: DropdownOption[] = [
  { value: "date_desc", label: "Newest first", description: "Latest dates at the top", icon: "↓" },
  { value: "date_asc", label: "Oldest first", description: "Earlier dates at the top", icon: "↑" },
  { value: "name_asc", label: "Employee name", description: "Alphabetical order", icon: "A" },
  { value: "hours_desc", label: "Most hours", description: "Longest shifts first", icon: "◷" },
];

function Icon({ name, className = "h-5 w-5" }: { name: Section | "logout" | "export"; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></>,
    attendance: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4M17 3v4M3 10h18" /><path d="m8 15 2 2 5-5" /></>,
    leave: <><path d="M6 3v3M18 3v3M4 9h16" /><rect x="3" y="5" width="18" height="16" rx="3" /></>,
    people: <><circle cx="9" cy="8" r="4" /><path d="M3 21v-2a6 6 0 0 1 12 0v2M16 4a4 4 0 0 1 0 8M17 15a5 5 0 0 1 4 5" /></>,
    reports: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-4 3 2 6-7" /></>,
    profile: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
    departments: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 21v-3h4v3" /></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4" /><circle cx="12" cy="12" r="9" /></>,
    settings: <><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" /><path d="m19.4 15 .1.1 1.4 1.1-1.5 2.6-1.7-.7a8 8 0 0 1-1.5.9l-.3 1.8h-3l-.3-1.8a8 8 0 0 1-1.5-.9l-1.7.7-1.5-2.6 1.4-1.1a7 7 0 0 1 0-1.8l-1.4-1.1 1.5-2.6 1.7.7a8 8 0 0 1 1.5-.9l.3-1.8h3l.3 1.8a8 8 0 0 1 1.5.9l1.7-.7 1.5 2.6-1.4 1.1a7 7 0 0 1 0 1.8Z" /></>,
    export: <><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></>,
    logout: <><path d="M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M15 8l4 4-4 4M8 12h11" /></>,
  };
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("overview");
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [counts, setCounts] = useState<AttendanceCounts>({
    Present: 0,
    Late: 0,
    Incomplete: 0,
    Absent: 0,
  });
  const [pagination, setPagination] = useState<AttendancePagination>({ page: 1, pages: 1, total: 0, limit: 20 });
  const [leaves, setLeaves] = useState<LeaveRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminAccessLoading, setAdminAccessLoading] = useState(false);
  const [adminAccessChecked, setAdminAccessChecked] = useState(false);
  const [adminAccessError, setAdminAccessError] = useState("");
  const [adminCreateError, setAdminCreateError] = useState("");
  const [adminCreateSuccess, setAdminCreateSuccess] = useState("");
  const [adminCreating, setAdminCreating] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [organizationSettings, setOrganizationSettings] = useState<OrganizationSettings | null>(null);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditPage, setAuditPage] = useState(1);
  const [auditPages, setAuditPages] = useState(1);
  const [auditSearch, setAuditSearch] = useState("");
  const [departmentError, setDepartmentError] = useState("");
  const [departmentSuccess, setDepartmentSuccess] = useState("");
  const [peopleError, setPeopleError] = useState("");
  const [settingsError, setSettingsError] = useState("");
  const [settingsSuccess, setSettingsSuccess] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [auditError, setAuditError] = useState("");
  const [departmentLoading, setDepartmentLoading] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<AttendanceSort>("date_desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [dateDefaultsReady, setDateDefaultsReady] = useState(false);
  const [indiaGreeting, setIndiaGreeting] = useState("Good day");
  const [monthlySummary, setMonthlySummary] = useState<{
    month: string;
    totalHours: number;
    present: number;
    late: number;
    incomplete: number;
    absent: number;
    records: number;
  } | null>(null);
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [correctionTimes, setCorrectionTimes] = useState({
    loginDate: "",
    loginClock: "",
    logoutDate: "",
    logoutClock: "",
  });
  const [editError, setEditError] = useState("");
  const [savingCorrection, setSavingCorrection] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  function token() {
    return localStorage.getItem("token");
  }

  useEffect(() => {
    const today = getIndiaToday();
    setSelectedDate(today);
    setSelectedMonth(today.slice(0, 7));
    setIndiaGreeting(getIndiaGreeting());
    setDateDefaultsReady(true);
  }, []);

  const openCorrection = (record: AttendanceRecord) => {
    const login = toLocalDateTime(record.loginTime)?.split("T") || ["", ""];
    const logout = toLocalDateTime(record.logoutTime)?.split("T") || ["", ""];
    setCorrectionTimes({
      loginDate: login[0],
      loginClock: login[1],
      logoutDate: logout[0],
      logoutClock: logout[1],
    });
    setEditError("");
    setEditingRecord(record);
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || getTokenRole(token) !== "admin") {
      localStorage.removeItem("token");
      router.replace("/adminlogin");
      return;
    }

    const load = async () => {
      const headers = { Authorization: `Bearer ${token}` };
      const [leaveResponse, employeeResponse, settingsResponse] = await Promise.all([
        fetch(apiUrl("/api/leaves/admin"), { headers }),
        fetch(apiUrl("/api/auth/employees"), { headers }),
        fetch(apiUrl("/api/admin/settings"), { headers }),
      ]);

      if (leaveResponse.ok) setLeaves((await leaveResponse.json()) as LeaveRecord[]);
      if (employeeResponse.ok) setEmployees((await employeeResponse.json()) as Employee[]);
      if (settingsResponse.ok) setOrganizationSettings((await settingsResponse.json()) as OrganizationSettings);
    };
    load();
  }, [router]);

  useEffect(() => {
    if (!dateDefaultsReady) return;
    const authToken = token();
    if (!authToken) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(currentPage),
      limit: "20",
      sort: sortBy,
    });
    if (selectedDate) params.set("date", selectedDate);
    if (statusFilter) params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          apiUrl(`/api/attendance/admin/attendance?${params.toString()}`),
          {
            headers: { Authorization: `Bearer ${authToken}` },
            signal: controller.signal,
          }
        );
        if (!response.ok) return;
        const data = await response.json();
        setRecords(data.records as AttendanceRecord[]);
        setCounts(data.counts as AttendanceCounts);
        setPagination(data.pagination as AttendancePagination);
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Attendance fetch failed:", error);
        }
      }
    }, search.trim() ? 250 : 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [currentPage, dateDefaultsReady, refreshKey, search, selectedDate, sortBy, statusFilter]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || section !== "reports") return;
    const loadSummary = async () => {
      try {
        const response = await fetch(
          apiUrl(`/api/attendance/admin/summary?month=${encodeURIComponent(selectedMonth)}`),
          { headers: { Authorization: `Bearer ${authToken}` } }
        );
        if (response.ok) setMonthlySummary(await response.json());
      } catch (error) {
        console.error("Monthly summary fetch failed:", error);
      }
    };
    loadSummary();
  }, [section, selectedMonth]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || section !== "profile") return;

    let active = true;
    setProfileLoading(true);
    setProfileError("");
    fetch(apiUrl("/api/auth/profile"), {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Could not load the admin profile.");
        }
        if (active) setAdminProfile(data as AdminProfile);
      })
      .catch((error: unknown) => {
        if (active) {
          setProfileError(
            error instanceof Error ? error.message : "Could not load the admin profile."
          );
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || !["departments", "people"].includes(section)) return;

    let active = true;
    setDepartmentLoading(true);
    setDepartmentError("");
    fetch(apiUrl("/api/departments"), {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load departments.");
        if (active) setDepartments(data as Department[]);
      })
      .catch((error: unknown) => {
        if (active) setDepartmentError(error instanceof Error ? error.message : "Could not load departments.");
      })
      .finally(() => {
        if (active) setDepartmentLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || section !== "settings") return;

    let active = true;
    setSettingsLoading(true);
    setSettingsError("");
    fetch(apiUrl("/api/admin/settings"), {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load organization settings.");
        if (active) setOrganizationSettings(data as OrganizationSettings);
      })
      .catch((error: unknown) => {
        if (active) setSettingsError(error instanceof Error ? error.message : "Could not load organization settings.");
      })
      .finally(() => {
        if (active) setSettingsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || section !== "settings") return;

    let active = true;
    setAdminAccessLoading(true);
    setAdminAccessError("");
    setAdminAccessChecked(false);
    fetch(apiUrl("/api/auth/profile"), {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (response) => {
        const profile = await response.json();
        if (!response.ok) throw new Error(profile.message || "Could not verify admin access.");
        if (!active) return;
        setAdminProfile(profile as AdminProfile);
        if (!profile.isOwner) {
          setAdminAccounts([]);
          return;
        }
        const adminsResponse = await fetch(apiUrl("/api/auth/admins"), {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const admins = await adminsResponse.json();
        if (!adminsResponse.ok) {
          throw new Error(admins.message || "Could not load admin accounts.");
        }
        if (active) setAdminAccounts(admins as AdminAccount[]);
      })
      .catch((error: unknown) => {
        if (active) setAdminAccessError(error instanceof Error ? error.message : "Could not load admin access.");
      })
      .finally(() => {
        if (active) {
          setAdminAccessLoading(false);
          setAdminAccessChecked(true);
        }
      });

    return () => {
      active = false;
    };
  }, [section]);

  useEffect(() => {
    const authToken = token();
    if (!authToken || section !== "activity") return;

    let active = true;
    setAuditError("");
    const params = new URLSearchParams({
      page: String(auditPage),
      limit: "25",
    });
    if (auditSearch.trim()) params.set("search", auditSearch.trim());

    fetch(apiUrl(`/api/admin/audit-log?${params.toString()}`), {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load the activity log.");
        if (active) {
          setAuditEntries(data.entries as AuditEntry[]);
          setAuditPages(Math.max(data.pagination.pages, 1));
        }
      })
      .catch((error: unknown) => {
        if (active) setAuditError(error instanceof Error ? error.message : "Could not load the activity log.");
      });

    return () => {
      active = false;
    };
  }, [section, auditPage, auditSearch]);

  const updateLeave = async (id: string, status: "Approved" | "Rejected") => {
    const authToken = token();
    if (!authToken) return;
    const response = await fetch(apiUrl(`/api/leaves/admin/${id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      setLeaves((current) => current.map((leave) => leave._id === id ? { ...leave, status } : leave));
    }
  };

  const saveCorrection = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingRecord) return;
    const authToken = token();
    if (!authToken) return;
    setSavingCorrection(true);
    setEditError("");

    const formData = new FormData(event.currentTarget);
    const dateTimeValue = (prefix: "login" | "logout") => {
      const date = String(formData.get(`${prefix}Date`) || "");
      const time = String(formData.get(`${prefix}Clock`) || "");
      return date && time ? new Date(`${date}T${time}`).toISOString() : null;
    };

    try {
      const response = await fetch(apiUrl(`/api/attendance/admin/${editingRecord._id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
        body: JSON.stringify({
          loginTime: dateTimeValue("login"),
          logoutTime: dateTimeValue("logout"),
          totalHours: Number(formData.get("totalHours")),
          status: formData.get("status"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setEditError(data.message || "Could not save this correction.");
        return;
      }
      setEditingRecord(null);
      setRefreshKey((key) => key + 1);
    } catch {
      setEditError("The server could not be reached. Please try again.");
    } finally {
      setSavingCorrection(false);
    }
  };

  const updateEmployee = async (
    id: string,
    changes: {
      isVerified?: boolean;
      departmentId?: string | null;
      permissions?: Partial<Employee["permissions"]>;
    }
  ) => {
    const authToken = token();
    if (!authToken) return;
    const response = await fetch(apiUrl(`/api/auth/employees/${id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${authToken}` },
      body: JSON.stringify(changes),
    });
    const data = await response.json();
    if (!response.ok) {
      setPeopleError(data.message || "Could not update employee access.");
      return;
    }
    setPeopleError("");
    setEmployees((current) =>
      current.map((employee) => employee._id === id ? { ...employee, ...data } : employee)
    );
  };

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const authToken = token();
    if (!authToken) return;
    setProfileSaving(true);
    setProfileError("");
    setProfileSuccess("");

    const formData = new FormData(event.currentTarget);
    try {
      const response = await fetch(apiUrl("/api/auth/profile"), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setProfileError(data.message || "Could not update the admin profile.");
        return;
      }
      setAdminProfile(data as AdminProfile);
      setProfileSuccess("Your profile has been updated.");
    } catch {
      setProfileError("The server could not be reached. Please try again.");
    } finally {
      setProfileSaving(false);
    }
  };

  const changeProfilePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const currentPassword = String(formData.get("currentPassword") || "");
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const authToken = token();
    if (!authToken) return;

    setPasswordError("");
    setPasswordSuccess("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }

    setPasswordSaving(true);
    try {
      const response = await fetch(apiUrl("/api/auth/profile/password"), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await response.json();
      if (!response.ok) {
        setPasswordError(data.message || "Could not update your password.");
        return;
      }
      form.reset();
      setPasswordSuccess(data.message || "Your password has been updated.");
    } catch {
      setPasswordError("The server could not be reached. Please try again.");
    } finally {
      setPasswordSaving(false);
    }
  };

  const saveOrganizationSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const authToken = token();
    if (!authToken) return;
    setSettingsSaving(true);
    setSettingsError("");
    setSettingsSuccess("");

    try {
      const response = await fetch(apiUrl("/api/admin/settings"), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          organizationName: formData.get("organizationName"),
          lateAfter: formData.get("lateAfter"),
          dayEnd: formData.get("dayEnd"),
          requiredHours: formData.get("requiredHours"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setSettingsError(data.message || "Could not save organization settings.");
        return;
      }
      setOrganizationSettings(data as OrganizationSettings);
      setSettingsSuccess("Organization settings saved.");
    } catch {
      setSettingsError("The server could not be reached. Please try again.");
    } finally {
      setSettingsSaving(false);
    }
  };

  const createAdminAccount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const name = String(formData.get("name") || "");
    const email = String(formData.get("email") || "");
    const password = String(formData.get("password") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    const authToken = token();
    if (!authToken) return;

    setAdminCreateError("");
    setAdminCreateSuccess("");
    if (password !== confirmPassword) {
      setAdminCreateError("The passwords do not match.");
      return;
    }

    setAdminCreating(true);
    try {
      const response = await fetch(apiUrl("/api/auth/admins"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAdminCreateError(data.message || "Could not create admin account.");
        return;
      }
      setAdminAccounts((current) =>
        [...current, data as AdminAccount].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      );
      setAdminCreateSuccess(`Admin account created for ${data.name}.`);
      form.reset();
    } catch {
      setAdminCreateError("The server could not be reached. Please try again.");
    } finally {
      setAdminCreating(false);
    }
  };

  const createDepartment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const authToken = token();
    if (!authToken) return;
    setDepartmentError("");
    setDepartmentSuccess("");

    try {
      const response = await fetch(apiUrl("/api/departments"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: formData.get("name"),
          description: formData.get("description"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setDepartmentError(data.message || "Could not create department.");
        return;
      }
      setDepartments((current) => [...current, data as Department].sort((a, b) => a.name.localeCompare(b.name)));
      setDepartmentSuccess("Department created.");
      form.reset();
    } catch {
      setDepartmentError("The server could not be reached. Please try again.");
    }
  };

  const updateDepartment = async (id: string, form: HTMLFormElement) => {
    const formData = new FormData(form);
    const authToken = token();
    if (!authToken) return;
    setDepartmentError("");
    setDepartmentSuccess("");

    try {
      const response = await fetch(apiUrl(`/api/departments/${id}`), {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name: formData.get("name"),
          description: formData.get("description"),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setDepartmentError(data.message || "Could not update department.");
        return;
      }
      setDepartments((current) =>
        current
          .map((department) =>
            department._id === id
              ? { ...(data as Department), employeeCount: department.employeeCount }
              : department
          )
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setDepartmentSuccess("Department updated.");
    } catch {
      setDepartmentError("The server could not be reached. Please try again.");
    }
  };

  const deleteDepartment = async (id: string) => {
    const authToken = token();
    if (!authToken) return;
    setDepartmentError("");
    setDepartmentSuccess("");
    try {
      const response = await fetch(apiUrl(`/api/departments/${id}`), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = await response.json();
      if (!response.ok) {
        setDepartmentError(data.message || "Could not delete department.");
        return;
      }
      setDepartments((current) => current.filter((department) => department._id !== id));
      setDepartmentSuccess("Department deleted.");
    } catch {
      setDepartmentError("The server could not be reached. Please try again.");
    }
  };

  const exportCsv = async () => {
    const authToken = token();
    if (!authToken) return;
    const params = new URLSearchParams();
    if (selectedDate) params.set("date", selectedDate);
    if (statusFilter) params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const query = params.size > 0 ? `?${params.toString()}` : "";
    const response = await fetch(apiUrl(`/api/attendance/admin/export${query}`), {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!response.ok) return;
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "attendance-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const logout = async () => {
    try {
      await fetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
    } catch {
      // Local cleanup remains reliable if the server is unavailable.
    }
    localStorage.removeItem("token");
    router.replace("/");
  };

  const pendingLeaves = leaves.filter((leave) => leave.status === "Pending");
  const visibleRecords = records;

  const navItems: { id: Section; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "attendance", label: "Attendance" },
    { id: "leave", label: "Leave requests" },
    { id: "people", label: "People" },
    { id: "reports", label: "Reports" },
    { id: "profile", label: "Profile" },
    { id: "departments", label: "Departments" },
    { id: "activity", label: "Activity log" },
    { id: "settings", label: "Settings" },
  ];

  const sectionTitle = {
    overview: indiaGreeting,
    attendance: "Attendance",
    leave: "Leave requests",
    people: "People",
    reports: "Reports",
    profile: "Profile",
    departments: "Departments",
    activity: "Activity log",
    settings: "Settings",
  }[section];

  return (
    <main className="min-h-screen bg-[#f3f6f4] text-[#17231f]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[236px] flex-col border-r border-[#dde7e1] bg-[#173f31] px-4 py-5 lg:flex">
        <div className="px-2 pb-8">
          <BrandMark light title={organizationSettings?.organizationName || "Daybook"} />
        </div>

        <nav className="min-h-0 space-y-1 overflow-y-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              aria-current={section === item.id ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                section === item.id
                  ? "bg-white text-[#173f31]"
                  : "text-[#bdd0c7] hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon name={item.id} className="h-5 w-5" />
              {item.label}
              {item.id === "leave" && pendingLeaves.length > 0 && (
                <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] ${section === item.id ? "bg-[#edf5f1] text-[#1f6f54]" : "bg-[#e5b867] text-[#173f31]"}`}>
                  {pendingLeaves.length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto">
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#bdd0c7] transition hover:bg-white/10 hover:text-white">
            <Icon name="logout" />
            Sign out
          </button>
          <button type="button" onClick={() => setSection("profile")} className="mt-4 flex w-full items-center gap-3 border-t border-white/10 px-2 pt-5 text-left">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#71b08f] text-xs font-bold text-[#173f31]">
              {adminProfile?.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "AD"}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">{adminProfile?.name || "Administrator"}</p>
              <p className="text-xs text-[#98b5a7]">Admin profile</p>
            </div>
          </button>
        </div>
      </aside>

      <section className="lg:pl-[236px]">
        <header className="sticky top-0 z-30 border-b border-[#e1e8e4] bg-[#f9fbfa]/95 px-4 backdrop-blur md:px-8">
          <div className="flex h-[68px] items-center justify-between gap-3">
            <div className="lg:hidden"><BrandMark title={organizationSettings?.organizationName || "Daybook"} /></div>
            <div className="hidden lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8d9b94]">Administration</p>
              <p className="mt-1 text-sm font-semibold text-[#34443e]">{sectionTitle}</p>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="hidden sm:inline">Date</span>
              <DatePicker
                value={selectedDate}
                onChange={(value) => {
                  setSelectedDate(value);
                  setCurrentPage(1);
                }}
                ariaLabel="Select attendance date"
                compact
                align="right"
                className="min-w-0"
              />
              <button type="button" onClick={exportCsv} className="flex h-10 shrink-0 items-center gap-2 rounded-xl bg-[#17231f] px-3 text-sm font-semibold text-white transition hover:bg-[#2a3833] sm:px-4">
                <Icon name="export" className="h-4 w-4" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>
          <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto pb-2 lg:hidden">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={section === item.id ? "page" : undefined}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                  section === item.id
                    ? "bg-[#eaf3ee] text-[#1f6f54]"
                    : "text-[#718078] hover:bg-[#edf2ef]"
                }`}
              >
                <Icon name={item.id} className="h-4 w-4" />
                {item.label}
                {item.id === "leave" && pendingLeaves.length > 0 && (
                  <span className="rounded-full bg-[#fff0d0] px-1.5 py-0.5 text-[10px] text-[#8e671c]">{pendingLeaves.length}</span>
                )}
              </button>
            ))}
          </nav>
        </header>

        <div className="mx-auto max-w-[1260px] px-5 py-7 md:px-8 md:py-9">
          {section === "overview" && (
            <>
              <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm font-semibold text-[#1f6f54]">
                    {selectedDate ? formatIndiaDate(selectedDate, false) : "All dates"}
                  </p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-[-0.04em] md:text-[38px]">{indiaGreeting}</h1>
                </div>
                <p className="max-w-sm text-sm leading-6 text-[#718078]">Here is the workforce snapshot for the selected date and pending requests.</p>
              </div>

              <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {([
                  ["Present", counts.Present, "#287353", selectedDate ? "Selected date" : "All dates"],
                  ["Late", counts.Late, "#966d1a", selectedDate ? "Selected date" : "All dates"],
                  ["Incomplete", counts.Incomplete, "#ad5540", selectedDate ? "Selected date" : "All dates"],
                  ["Absent", counts.Absent, "#69766f", selectedDate ? "Selected date" : "All dates"],
                ] as const).map(([label, value, color, note]) => (
                  <article key={label} className="rounded-[18px] border border-[#dde7e1] bg-white p-5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-[#718078]">{label}</p>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                    </div>
                    <p className="mt-5 text-[34px] font-semibold leading-none" style={{ color }}>{value}</p>
                    <p className="mt-4 text-xs font-semibold text-[#98a49e]">{note}</p>
                  </article>
                ))}
              </section>

              <section className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
                <AttendancePanel
                  records={visibleRecords}
                  search={search}
                  setSearch={(value) => {
                    setSearch(value);
                    setCurrentPage(1);
                  }}
                  selectedDate={selectedDate}
                  setSelectedDate={(value) => {
                    setSelectedDate(value);
                    setCurrentPage(1);
                  }}
                  statusFilter={statusFilter}
                  setStatusFilter={(value) => {
                    setStatusFilter(value);
                    setCurrentPage(1);
                  }}
                  sortBy={sortBy}
                  setSortBy={(value) => {
                    setSortBy(value);
                    setCurrentPage(1);
                  }}
                  pagination={pagination}
                  setCurrentPage={setCurrentPage}
                  onEdit={openCorrection}
                />
                <LeaveQueue leaves={pendingLeaves} updateLeave={updateLeave} />
              </section>
            </>
          )}

          {section === "attendance" && (
            <>
              <PageHeading title="Attendance register" description="Review, search, and export daily workforce records." />
              <AttendancePanel
                records={visibleRecords}
                search={search}
                setSearch={(value) => {
                  setSearch(value);
                  setCurrentPage(1);
                }}
                selectedDate={selectedDate}
                setSelectedDate={(value) => {
                  setSelectedDate(value);
                  setCurrentPage(1);
                }}
                statusFilter={statusFilter}
                setStatusFilter={(value) => {
                  setStatusFilter(value);
                  setCurrentPage(1);
                }}
                sortBy={sortBy}
                setSortBy={(value) => {
                  setSortBy(value);
                  setCurrentPage(1);
                }}
                pagination={pagination}
                setCurrentPage={setCurrentPage}
                onEdit={openCorrection}
              />
            </>
          )}

          {section === "leave" && (
            <>
              <PageHeading title="Leave requests" description="Approve or return employee time-off requests." />
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {leaves.map((leave) => (
                  <article key={leave._id} className="rounded-[18px] border border-[#dde7e1] bg-white p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{leave.name}</p>
                        <p className="mt-1 text-xs text-[#7b8982]">{leave.fromDate} – {leave.toDate}</p>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${leave.status === "Approved" ? "bg-[#eef8f3] text-[#287353]" : leave.status === "Rejected" ? "bg-[#fff1ed] text-[#ad5540]" : "bg-[#fff7df] text-[#966d1a]"}`}>{leave.status}</span>
                    </div>
                    <p className="mt-5 min-h-12 text-sm leading-6 text-[#68766f]">{leave.reason}</p>
                    {leave.status === "Pending" && (
                      <div className="mt-4 flex gap-2">
                        <button type="button" onClick={() => updateLeave(leave._id, "Approved")} className="flex-1 rounded-lg bg-[#287353] py-2.5 text-xs font-semibold text-white">Approve</button>
                        <button type="button" onClick={() => updateLeave(leave._id, "Rejected")} className="flex-1 rounded-lg border border-[#dde5e1] py-2.5 text-xs font-semibold text-[#68766f]">Reject</button>
                      </div>
                    )}
                  </article>
                ))}
                {leaves.length === 0 && <p className="text-sm text-[#718078]">No leave requests found.</p>}
              </div>
            </>
          )}

          {section === "reports" && (
            <>
              <PageHeading title="Monthly reports" description="Attendance totals and working hours for a selected month." />
              <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[18px] border border-[#dde7e1] bg-white p-4">
                <span className="text-sm font-semibold text-[#34443e]">Report month</span>
                <MonthPicker
                  value={selectedMonth}
                  onChange={setSelectedMonth}
                  ariaLabel="Select report month"
                />
              </div>
              {monthlySummary && (
                <>
                  <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
                    {([
                      ["Total records", monthlySummary.records, "text-[#34443e]"],
                      ["Hours recorded", `${monthlySummary.totalHours}h`, "text-[#1f6f54]"],
                      ["Present", monthlySummary.present, "text-[#287353]"],
                      ["Late", monthlySummary.late, "text-[#966d1a]"],
                      ["Incomplete", monthlySummary.incomplete, "text-[#ad5540]"],
                      ["Absent", monthlySummary.absent, "text-[#69766f]"],
                    ] as const).map(([label, value, color]) => (
                      <article key={label} className="rounded-[18px] border border-[#dde7e1] bg-white p-5">
                        <p className="text-sm text-[#718078]">{label}</p>
                        <p className={`mt-4 text-3xl font-semibold ${color}`}>{value}</p>
                      </article>
                    ))}
                  </div>
                  <p className="text-xs text-[#8a9891]">
                    Summary for {monthlySummary.month}. Counts represent attendance records, not unique employees.
                  </p>
                </>
              )}
            </>
          )}

          {section === "settings" && (
            <>
              <PageHeading title="Organization settings" description="Set the organization name and attendance rules used for new records." />
              {settingsLoading && !organizationSettings ? (
                <div className="rounded-[18px] border border-[#dde7e1] bg-white p-6 text-sm text-[#718078]">Loading settings…</div>
              ) : organizationSettings ? (
                <form onSubmit={saveOrganizationSettings} className="max-w-3xl rounded-[18px] border border-[#dde7e1] bg-white p-6 md:p-8">
                  <div className="mb-7">
                    <h2 className="text-base font-semibold text-[#26332e]">Attendance policy</h2>
                    <p className="mt-1 text-sm text-[#718078]">These rules apply to attendance actions from now on.</p>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block text-sm font-semibold text-[#34443e] sm:col-span-2">
                      Organization name
                      <input name="organizationName" required maxLength={80} defaultValue={organizationSettings.organizationName} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10" />
                    </label>
                    <label className="block text-sm font-semibold text-[#34443e]">
                      Late arrival cutoff
                      <input name="lateAfter" type="time" required defaultValue={organizationSettings.lateAfter} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10" />
                    </label>
                    <label className="block text-sm font-semibold text-[#34443e]">
                      Attendance day ends
                      <input name="dayEnd" type="time" required defaultValue={organizationSettings.dayEnd} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10" />
                    </label>
                    <label className="block text-sm font-semibold text-[#34443e]">
                      Required daily hours
                      <input name="requiredHours" type="number" min="1" max="24" step="0.25" required defaultValue={organizationSettings.requiredHours} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10" />
                    </label>
                    <div className="flex items-end pb-3 text-xs text-[#718078]">
                      <span className="rounded-full bg-[#edf5f1] px-3 py-1.5 font-semibold text-[#287353]">Timezone: Asia/Kolkata</span>
                    </div>
                  </div>
                  {settingsError && <p role="alert" className="mt-5 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{settingsError}</p>}
                  {settingsSuccess && <p role="status" className="mt-5 rounded-xl bg-[#eef8f3] px-4 py-3 text-sm text-[#287353]">{settingsSuccess}</p>}
                  <div className="mt-7 flex justify-end border-t border-[#edf1ef] pt-5">
                    <button type="submit" disabled={settingsSaving} className="rounded-xl bg-[#1f6f54] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#195d46] disabled:cursor-not-allowed disabled:opacity-60">
                      {settingsSaving ? "Saving…" : "Save settings"}
                    </button>
                  </div>
                </form>
              ) : (
                <p role="alert" className="rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{settingsError || "Organization settings are unavailable."}</p>
              )}
              <section className="mt-5 max-w-3xl rounded-[18px] border border-[#dde7e1] bg-white p-6 md:p-8">
                <div className="mb-6">
                  <h2 className="text-base font-semibold text-[#26332e]">Admin access management</h2>
                  <p className="mt-1 text-sm text-[#718078]">The original admin account is the workspace owner and can add other administrators.</p>
                </div>
                {adminAccessLoading || !adminAccessChecked ? (
                  <p className="text-sm text-[#718078]">Checking admin access…</p>
                ) : adminAccessError ? (
                  <p role="alert" className="rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{adminAccessError}</p>
                ) : !adminProfile?.isOwner ? (
                  <p className="rounded-xl bg-[#f3f7f5] px-4 py-3 text-sm text-[#68766f]">Only the workspace owner can add administrators.</p>
                ) : (
                  <>
                    <form onSubmit={createAdminAccount} className="rounded-xl bg-[#f8faf9] p-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Full name
                          <input name="name" type="text" required maxLength={100} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] bg-white px-3.5 text-sm font-normal outline-none focus:border-[#77a991]" />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Email address
                          <input name="email" type="email" required maxLength={254} className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] bg-white px-3.5 text-sm font-normal outline-none focus:border-[#77a991]" />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Temporary password
                          <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] bg-white px-3.5 text-sm font-normal outline-none focus:border-[#77a991]" />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Confirm password
                          <input name="confirmPassword" type="password" autoComplete="new-password" minLength={8} maxLength={72} required className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] bg-white px-3.5 text-sm font-normal outline-none focus:border-[#77a991]" />
                        </label>
                      </div>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <p className="text-xs text-[#8a9891]">Use at least 8 characters. The new admin can change this after signing in.</p>
                        <button type="submit" disabled={adminCreating} className="rounded-xl bg-[#1f6f54] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#195d46] disabled:cursor-not-allowed disabled:opacity-60">
                          {adminCreating ? "Creating…" : "Add administrator"}
                        </button>
                      </div>
                      {adminCreateError && <p role="alert" className="mt-4 rounded-lg bg-[#fff1ed] px-3 py-2 text-sm text-[#ad5540]">{adminCreateError}</p>}
                      {adminCreateSuccess && <p role="status" className="mt-4 rounded-lg bg-[#eef8f3] px-3 py-2 text-sm text-[#287353]">{adminCreateSuccess}</p>}
                    </form>

                    <div className="mt-6">
                      <h3 className="mb-3 text-sm font-semibold text-[#34443e]">Administrator accounts</h3>
                      <div className="divide-y divide-[#edf1ef] rounded-xl border border-[#edf1ef]">
                        {adminAccounts.map((admin) => (
                          <div key={admin._id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                            <div>
                              <p className="text-sm font-semibold text-[#34443e]">{admin.name}</p>
                              <p className="mt-1 text-xs text-[#718078]">{admin.email}</p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${admin.isOwner ? "bg-[#fff4da] text-[#966d1a]" : "bg-[#eaf4ee] text-[#287353]"}`}>
                                {admin.isOwner ? "Workspace owner" : "Administrator"}
                              </span>
                              <span className="text-xs text-[#8a9891]">{new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: INDIA_TIME_ZONE }).format(new Date(admin.createdAt))}</span>
                            </div>
                          </div>
                        ))}
                        {adminAccounts.length === 0 && <p className="px-4 py-5 text-sm text-[#718078]">No admin accounts found.</p>}
                      </div>
                    </div>
                  </>
                )}
              </section>
            </>
          )}

          {section === "departments" && (
            <>
              <PageHeading title="Departments & teams" description="Organize employees into teams and manage department ownership." />
              <form onSubmit={createDepartment} className="mb-5 rounded-[18px] border border-[#dde7e1] bg-white p-5">
                <h2 className="font-semibold text-[#26332e]">Add a department</h2>
                <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]">
                  <input name="name" required maxLength={80} placeholder="Department name" aria-label="Department name" className="h-11 rounded-xl border border-[#dfe7e2] px-3.5 text-sm outline-none focus:border-[#77a991]" />
                  <input name="description" maxLength={240} placeholder="Short description (optional)" aria-label="Department description" className="h-11 rounded-xl border border-[#dfe7e2] px-3.5 text-sm outline-none focus:border-[#77a991]" />
                  <button type="submit" className="h-11 rounded-xl bg-[#1f6f54] px-5 text-sm font-semibold text-white hover:bg-[#195d46]">Add department</button>
                </div>
              </form>
              {departmentError && <p role="alert" className="mb-4 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{departmentError}</p>}
              {departmentSuccess && <p role="status" className="mb-4 rounded-xl bg-[#eef8f3] px-4 py-3 text-sm text-[#287353]">{departmentSuccess}</p>}
              {departmentLoading ? (
                <div className="rounded-[18px] border border-[#dde7e1] bg-white p-6 text-sm text-[#718078]">Loading departments…</div>
              ) : departments.length ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {departments.map((department) => (
                    <form
                      key={department._id}
                      onSubmit={(event) => {
                        event.preventDefault();
                        void updateDepartment(department._id, event.currentTarget);
                      }}
                      className="rounded-[18px] border border-[#dde7e1] bg-white p-5"
                    >
                      <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                          <h2 className="font-semibold text-[#26332e]">{department.name}</h2>
                          <p className="mt-1 text-xs text-[#718078]">{department.employeeCount} employees</p>
                        </div>
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf5f1] text-[#287353]"><Icon name="departments" /></span>
                      </div>
                      <label className="block text-xs font-semibold text-[#52625a]">
                        Name
                        <input name="name" required maxLength={80} defaultValue={department.name} className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe7e2] px-3 text-sm font-normal outline-none focus:border-[#77a991]" />
                      </label>
                      <label className="mt-3 block text-xs font-semibold text-[#52625a]">
                        Description
                        <input name="description" maxLength={240} defaultValue={department.description} className="mt-1.5 h-10 w-full rounded-lg border border-[#dfe7e2] px-3 text-sm font-normal outline-none focus:border-[#77a991]" />
                      </label>
                      <div className="mt-4 flex justify-between gap-2">
                        <button type="button" onClick={() => void deleteDepartment(department._id)} className="rounded-lg border border-[#f0d7d0] px-3 py-2 text-xs font-semibold text-[#ad5540] hover:bg-[#fff7f4]">Delete</button>
                        <button type="submit" className="rounded-lg bg-[#1f6f54] px-3 py-2 text-xs font-semibold text-white hover:bg-[#195d46]">Save changes</button>
                      </div>
                    </form>
                  ))}
                </div>
              ) : (
                <div className="rounded-[18px] border border-[#dde7e1] bg-white p-10 text-center text-sm text-[#718078]">No departments yet. Create one above to start assigning employees.</div>
              )}
            </>
          )}

          {section === "activity" && (
            <>
              <PageHeading title="Activity log" description="Review administrative changes to attendance, access, settings, and teams." />
              <section className="overflow-hidden rounded-[18px] border border-[#dde7e1] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#edf1ef] p-4 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-semibold text-[#26332e]">Recent activity</h2>
                    <p className="mt-1 text-xs text-[#8a9891]">Newest administrative events first</p>
                  </div>
                  <input
                    type="search"
                    value={auditSearch}
                    onChange={(event) => {
                      setAuditSearch(event.target.value);
                      setAuditPage(1);
                    }}
                    placeholder="Search activity"
                    aria-label="Search activity log"
                    className="h-10 w-full rounded-xl border border-[#dfe7e2] px-3 text-sm outline-none focus:border-[#77a991] sm:max-w-xs"
                  />
                </div>
                {auditError && <p role="alert" className="m-4 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{auditError}</p>}
                <div className="divide-y divide-[#edf1ef]">
                  {auditEntries.map((entry) => (
                    <article key={entry._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 gap-3">
                        <span className="mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#edf5f1] text-[#287353]"><Icon name="activity" className="h-4 w-4" /></span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#34443e]">{auditActionLabel(entry.action)}</p>
                          <p className="mt-1 truncate text-sm text-[#718078]">{entry.targetLabel || entry.targetType}</p>
                          <p className="mt-2 text-xs text-[#8a9891]">{formatAuditDetails(entry.details)}</p>
                        </div>
                      </div>
                      <div className="shrink-0 text-left sm:text-right">
                        <p className="text-xs font-semibold text-[#52625a]">{entry.actorName}</p>
                        <time className="mt-1 block text-xs text-[#8a9891]" dateTime={entry.createdAt}>
                          {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: INDIA_TIME_ZONE }).format(new Date(entry.createdAt))}
                        </time>
                      </div>
                    </article>
                  ))}
                  {!auditEntries.length && !auditError && (
                    <p className="px-5 py-12 text-center text-sm text-[#718078]">No activity matches this search.</p>
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-[#edf1ef] px-5 py-3">
                  <p className="text-xs text-[#8a9891]">Page {auditPage} of {auditPages}</p>
                  <div className="flex gap-2">
                    <button type="button" disabled={auditPage <= 1} onClick={() => setAuditPage((page) => page - 1)} className="rounded-lg border border-[#dfe6e2] px-3 py-1.5 text-xs font-semibold text-[#52625a] disabled:opacity-40">Previous</button>
                    <button type="button" disabled={auditPage >= auditPages} onClick={() => setAuditPage((page) => page + 1)} className="rounded-lg border border-[#dfe6e2] px-3 py-1.5 text-xs font-semibold text-[#52625a] disabled:opacity-40">Next</button>
                  </div>
                </div>
              </section>
            </>
          )}

          {section === "profile" && (
            <>
              <PageHeading title="Admin profile" description="Manage the account details used to identify you across the workspace." />
              {profileLoading && !adminProfile ? (
                <div className="rounded-[18px] border border-[#dde7e1] bg-white p-6 text-sm text-[#718078]">Loading profile…</div>
              ) : adminProfile ? (
                <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                  <div className="space-y-5">
                    <form onSubmit={saveProfile} className="rounded-[18px] border border-[#dde7e1] bg-white p-6 md:p-8">
                      <div className="mb-7 flex items-center gap-4 border-b border-[#edf1ef] pb-6">
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf4ee] text-lg font-bold text-[#1f6f54]">
                          {adminProfile.name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "AD"}
                        </div>
                        <div>
                          <p className="font-semibold text-[#26332e]">{adminProfile.name}</p>
                          <p className="mt-1 text-sm text-[#718078]">Administrator account</p>
                        </div>
                      </div>
                      <div className="grid gap-5 sm:grid-cols-2">
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Full name
                          <input
                            name="name"
                            type="text"
                            required
                            maxLength={100}
                            defaultValue={adminProfile.name}
                            className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
                          />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Email address
                          <input
                            name="email"
                            type="email"
                            required
                            maxLength={254}
                            defaultValue={adminProfile.email}
                            className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
                          />
                        </label>
                      </div>
                      {profileError && <p role="alert" className="mt-5 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{profileError}</p>}
                      {profileSuccess && <p role="status" className="mt-5 rounded-xl bg-[#eef8f3] px-4 py-3 text-sm text-[#287353]">{profileSuccess}</p>}
                      <div className="mt-7 flex justify-end border-t border-[#edf1ef] pt-5">
                        <button type="submit" disabled={profileSaving} className="rounded-xl bg-[#1f6f54] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#195d46] disabled:cursor-not-allowed disabled:opacity-60">
                          {profileSaving ? "Saving…" : "Save changes"}
                        </button>
                      </div>
                    </form>

                    <form onSubmit={changeProfilePassword} className="rounded-[18px] border border-[#dde7e1] bg-white p-6 md:p-8">
                      <div className="mb-6">
                        <h2 className="text-base font-semibold text-[#26332e]">Change password</h2>
                        <p className="mt-1 text-sm text-[#718078]">Verify your current password before choosing a new one.</p>
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-sm font-semibold text-[#34443e] sm:col-span-2">
                          Current password
                          <input
                            name="currentPassword"
                            type="password"
                            autoComplete="current-password"
                            required
                            className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
                          />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          New password
                          <input
                            name="newPassword"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
                          />
                        </label>
                        <label className="block text-sm font-semibold text-[#34443e]">
                          Confirm new password
                          <input
                            name="confirmPassword"
                            type="password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            className="mt-2 h-11 w-full rounded-xl border border-[#dfe7e2] px-3.5 text-sm font-normal outline-none transition focus:border-[#77a991] focus:ring-4 focus:ring-[#1f6f54]/10"
                          />
                        </label>
                      </div>
                      {passwordError && <p role="alert" className="mt-5 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{passwordError}</p>}
                      {passwordSuccess && <p role="status" className="mt-5 rounded-xl bg-[#eef8f3] px-4 py-3 text-sm text-[#287353]">{passwordSuccess}</p>}
                      <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#edf1ef] pt-5">
                        <p className="text-xs text-[#8a9891]">Use at least 8 characters.</p>
                        <button type="submit" disabled={passwordSaving} className="shrink-0 rounded-xl bg-[#17231f] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2a3833] disabled:cursor-not-allowed disabled:opacity-60">
                          {passwordSaving ? "Updating…" : "Update password"}
                        </button>
                      </div>
                    </form>
                  </div>

                  <aside className="rounded-[18px] border border-[#dde7e1] bg-white p-6">
                    <p className="text-sm font-semibold text-[#26332e]">Account details</p>
                    <dl className="mt-5 space-y-4">
                      <div className="flex items-center justify-between gap-3 border-b border-[#edf1ef] pb-4">
                        <dt className="text-sm text-[#718078]">Role</dt>
                        <dd className="rounded-full bg-[#eaf4ee] px-3 py-1 text-xs font-semibold text-[#1f6f54]">Administrator</dd>
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <dt className="text-sm text-[#718078]">Member since</dt>
                        <dd className="text-right text-sm font-medium text-[#34443e]">
                          {adminProfile.createdAt ? formatIndiaDate(new Date(adminProfile.createdAt)) : "—"}
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-6 rounded-xl bg-[#f3f7f5] p-4">
                      <p className="text-sm font-semibold text-[#34443e]">Administrator access</p>
                      <p className="mt-2 text-xs leading-5 text-[#718078]">Your account can manage attendance records, leave requests, employee access, and reports.</p>
                    </div>
                  </aside>
                </div>
              ) : !profileError ? (
                <div className="rounded-[18px] border border-[#dde7e1] bg-white p-6 text-sm text-[#718078]">Your profile details are unavailable.</div>
              ) : (
                <p role="alert" className="rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{profileError}</p>
              )}
            </>
          )}

          {section === "people" && (
            <>
              <PageHeading title="People" description="Manage employee account access." />
              {peopleError && <p role="alert" className="mb-4 rounded-xl bg-[#fff1ed] px-4 py-3 text-sm text-[#ad5540]">{peopleError}</p>}
              <PeopleTable
                employees={employees}
                departments={departments}
                updateEmployee={updateEmployee}
              />
            </>
          )}
        </div>
      </section>

      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#10251d]/55 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="correction-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="correction-title" className="text-xl font-semibold">Correct attendance</h2>
                <p className="mt-1 text-sm text-[#718078]">{editingRecord.name} · {formatIndiaDate(editingRecord.date, false)}</p>
              </div>
              <button type="button" onClick={() => setEditingRecord(null)} className="rounded-lg px-3 py-1 text-xl text-[#718078] hover:bg-[#f2f5f3]" aria-label="Close correction dialog">×</button>
            </div>

            <form onSubmit={saveCorrection} className="mt-6 space-y-4">
              <div className="block text-sm font-semibold text-[#34443e]">
                <span>Check-in time</span>
                <div className="mt-2 grid grid-cols-[1fr_110px] gap-2">
                  <DatePicker
                    value={correctionTimes.loginDate}
                    onChange={(loginDate) => setCorrectionTimes((current) => ({ ...current, loginDate }))}
                    ariaLabel="Correct check-in date"
                    placeholder="Select date"
                    compact
                  />
                  <input
                    name="loginClock"
                    type="time"
                    value={correctionTimes.loginClock}
                    onChange={(event) => setCorrectionTimes((current) => ({ ...current, loginClock: event.target.value }))}
                    className="h-9 w-full rounded-xl border border-[#dfe7e2] bg-white px-2 text-xs font-normal outline-none focus:border-[#77a991]"
                    aria-label="Correct check-in time"
                  />
                  <input type="hidden" name="loginDate" value={correctionTimes.loginDate} />
                </div>
              </div>
              <div className="block text-sm font-semibold text-[#34443e]">
                <span>Check-out time</span>
                <div className="mt-2 grid grid-cols-[1fr_110px] gap-2">
                  <DatePicker
                    value={correctionTimes.logoutDate}
                    onChange={(logoutDate) => setCorrectionTimes((current) => ({ ...current, logoutDate }))}
                    ariaLabel="Correct check-out date"
                    placeholder="Select date"
                    compact
                  />
                  <input
                    name="logoutClock"
                    type="time"
                    value={correctionTimes.logoutClock}
                    onChange={(event) => setCorrectionTimes((current) => ({ ...current, logoutClock: event.target.value }))}
                    className="h-9 w-full rounded-xl border border-[#dfe7e2] bg-white px-2 text-xs font-normal outline-none focus:border-[#77a991]"
                    aria-label="Correct check-out time"
                  />
                  <input type="hidden" name="logoutDate" value={correctionTimes.logoutDate} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="block text-sm font-semibold text-[#34443e]">
                  <span>Status</span>
                  <DropdownMenu
                    name="status"
                    value={editingRecord.status}
                    onChange={(value) => setEditingRecord((current) =>
                      current ? { ...current, status: value as AttendanceRecord["status"] } : current
                    )}
                    options={statusOptions.filter((option) => option.value)}
                    ariaLabel="Correction status"
                    placement="top"
                    align="left"
                    className="mt-2"
                  />
                </div>
                <label className="block text-sm font-semibold text-[#34443e]">
                  Total hours
                  <input name="totalHours" type="number" min="0" max="24" step="0.01" required defaultValue={editingRecord.totalHours} className="mt-2 h-11 w-full rounded-lg border border-[#dfe6e2] px-3 text-sm font-normal outline-none focus:border-[#77a991]" />
                </label>
              </div>
              {editingRecord.correctionHistory && editingRecord.correctionHistory.length > 0 && (
                <p className="text-xs text-[#718078]">Previously corrected {editingRecord.correctionHistory.length} time(s).</p>
              )}
              {editError && <p role="alert" className="rounded-lg bg-[#fff1ed] px-3 py-2 text-sm text-[#ad5540]">{editError}</p>}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setEditingRecord(null)} className="rounded-lg border border-[#dfe6e2] px-4 py-2.5 text-sm font-semibold text-[#68766f]">Cancel</button>
                <button type="submit" disabled={savingCorrection} className="rounded-lg bg-[#1f6f54] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  {savingCorrection ? "Saving..." : "Save correction"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

function toLocalDateTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function auditActionLabel(action: string) {
  const labels: Record<string, string> = {
    "admin.created": "Administrator account created",
    "attendance.corrected": "Attendance record corrected",
    "leave.status.updated": "Leave request updated",
    "employee.access.updated": "Employee access updated",
    "department.created": "Department created",
    "department.updated": "Department updated",
    "department.deleted": "Department deleted",
    "settings.updated": "Organization settings updated",
    "admin.profile.updated": "Admin profile updated",
    "admin.password.changed": "Admin password changed",
  };
  return labels[action] || action.replace(/[._]/g, " ");
}

function formatAuditDetails(details: Record<string, unknown>) {
  const entries = Object.entries(details || {});
  if (!entries.length) return "Account security event";
  return entries
    .map(([key, value]) => {
      const label = key.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
      const formatted = value && typeof value === "object" ? JSON.stringify(value) : String(value);
      return `${label}: ${formatted}`;
    })
    .join(" · ");
}

function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-7">
      <h1 className="text-3xl font-semibold tracking-[-0.04em]">{title}</h1>
      <p className="mt-2 text-sm text-[#718078]">{description}</p>
    </div>
  );
}

function AttendancePanel({
  records,
  search,
  setSearch,
  selectedDate,
  setSelectedDate,
  statusFilter,
  setStatusFilter,
  sortBy,
  setSortBy,
  pagination,
  setCurrentPage,
  onEdit,
}: {
  records: AttendanceRecord[];
  search: string;
  setSearch: (value: string) => void;
  selectedDate: string;
  setSelectedDate: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  sortBy: AttendanceSort;
  setSortBy: (value: AttendanceSort) => void;
  pagination: AttendancePagination;
  setCurrentPage: (page: number) => void;
  onEdit: (record: AttendanceRecord) => void;
}) {
  return (
    <article className="overflow-hidden rounded-[18px] border border-[#dde7e1] bg-white">
      <div className="flex flex-col justify-between gap-3 border-b border-[#edf1ef] px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-[15px] font-semibold">Attendance register</h2>
          <p className="mt-1 text-xs text-[#8a9891]">
            {pagination.total} records · page {pagination.page} of {Math.max(pagination.pages, 1)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search"
            className="h-9 w-28 rounded-lg border border-[#dfe6e2] px-3 text-xs outline-none focus:border-[#77a991] sm:w-36"
          />
          <DropdownMenu
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
            ariaLabel="Filter by attendance status"
            compact
          />
          <DatePicker
            value={selectedDate}
            onChange={setSelectedDate}
            ariaLabel="Filter by date"
            compact
          />
          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate("")}
              className="h-9 rounded-lg px-2 text-xs font-semibold text-[#1f6f54] hover:bg-[#edf5f1]"
              aria-label="Show attendance for all dates"
            >
              All dates
            </button>
          )}
          <DropdownMenu
            value={sortBy}
            onChange={(value) => setSortBy(value as AttendanceSort)}
            options={sortOptions}
            ariaLabel="Sort attendance records"
            compact
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.12em] text-[#95a199]">
              <th className="px-5 py-3 font-semibold">Employee</th>
              <th className="px-3 py-3 font-semibold">Date</th>
              <th className="px-3 py-3 font-semibold">In</th>
              <th className="px-3 py-3 font-semibold">Out</th>
              <th className="px-3 py-3 font-semibold">Hours</th>
              <th className="px-3 py-3 text-right font-semibold">Status</th>
              <th className="px-5 py-3 text-right font-semibold">Action</th>
            </tr>
          </thead>
          <tbody>
            {records.map((record) => (
              <tr key={record._id} className="border-t border-[#edf1ef] text-xs">
                <td className="px-5 py-3.5 font-semibold text-[#34443e]">{record.name}</td>
                <td className="px-3 py-3.5 text-[#718078]">{formatIndiaDate(record.date, false)}</td>
                <td className="px-3 py-3.5 text-[#718078]">{record.loginTime ? new Date(record.loginTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                <td className="px-3 py-3.5 text-[#718078]">{record.logoutTime ? new Date(record.logoutTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—"}</td>
                <td className="px-3 py-3.5 font-semibold">{record.totalHours}h</td>
                <td className="px-3 py-3.5 text-right">
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle[record.status]}`}>{record.status}</span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => onEdit(record)}
                    className="rounded-lg border border-[#dde5e1] px-2.5 py-1.5 text-[10px] font-semibold text-[#52625a] hover:bg-[#f4f7f5]"
                    aria-label={`Correct attendance for ${record.name} on ${formatIndiaDate(record.date, false)}`}
                  >
                    Correct
                  </button>
                </td>
              </tr>
            ))}
            {records.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#718078]">No matching records.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between border-t border-[#edf1ef] px-5 py-3">
        <p className="text-xs text-[#8a9891]">
          Showing {records.length ? (pagination.page - 1) * pagination.limit + 1 : 0}–
          {(pagination.page - 1) * pagination.limit + records.length} of {pagination.total}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => setCurrentPage(pagination.page - 1)}
            className="rounded-lg border border-[#dfe6e2] px-3 py-1.5 text-xs font-semibold text-[#52625a] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={pagination.page >= pagination.pages}
            onClick={() => setCurrentPage(pagination.page + 1)}
            className="rounded-lg border border-[#dfe6e2] px-3 py-1.5 text-xs font-semibold text-[#52625a] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </article>
  );
}

function LeaveQueue({
  leaves,
  updateLeave,
}: {
  leaves: LeaveRecord[];
  updateLeave: (id: string, status: "Approved" | "Rejected") => void;
}) {
  return (
    <article className="rounded-[18px] border border-[#dde7e1] bg-white p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold">Leave queue</h2>
          <p className="mt-1 text-xs text-[#8a9891]">Pending approval</p>
        </div>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#fff4da] text-sm font-semibold text-[#966d1a]">{leaves.length}</span>
      </div>
      <div className="mt-4 space-y-3">
        {leaves.slice(0, 4).map((leave) => (
          <div key={leave._id} className="rounded-xl border border-[#edf1ef] p-3.5">
            <p className="text-xs font-semibold">{leave.name}</p>
            <p className="mt-1 text-[11px] text-[#87958d]">{leave.fromDate} – {leave.toDate}</p>
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#68766f]">{leave.reason}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => updateLeave(leave._id, "Approved")} className="rounded-lg bg-[#287353] px-3 py-2 text-[10px] font-semibold text-white">Approve</button>
              <button type="button" onClick={() => updateLeave(leave._id, "Rejected")} className="rounded-lg border border-[#dde5e1] px-3 py-2 text-[10px] font-semibold text-[#68766f]">Reject</button>
            </div>
          </div>
        ))}
        {leaves.length === 0 && <p className="py-8 text-center text-xs text-[#718078]">The queue is clear.</p>}
      </div>
    </article>
  );
}

function PeopleTable({
  employees,
  departments,
  updateEmployee,
}: {
  employees: Employee[];
  departments: Department[];
  updateEmployee: (
    id: string,
    changes: {
      isVerified?: boolean;
      departmentId?: string | null;
      permissions?: Partial<Employee["permissions"]>;
    }
  ) => void;
}) {
  const departmentOptions: DropdownOption[] = [
    { value: "", label: "Unassigned", description: "No department" },
    ...departments.map((department) => ({
      value: department._id,
      label: department.name,
      description: "Assign employee to this department",
    })),
  ];

  return (
    <article className="overflow-hidden rounded-[18px] border border-[#dde7e1] bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.12em] text-[#95a199]">
              <th className="px-5 py-4 font-semibold">Employee</th>
              <th className="px-4 py-4 font-semibold">Department</th>
              <th className="px-4 py-4 font-semibold">Permissions</th>
              <th className="px-4 py-4 font-semibold">Status</th>
              <th className="px-5 py-4 text-right font-semibold">Account</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => (
              <tr key={employee._id} className="border-t border-[#edf1ef] text-sm">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#edf5f1] text-xs font-bold text-[#287353]">
                      {employee.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
                    </span>
                    <div className="min-w-[140px]">
                      <p className="font-semibold">{employee.name}</p>
                      <p className="mt-1 text-xs text-[#8a9891]">{employee.email}</p>
                    </div>
                  </div>
                </td>
                <td className="min-w-[190px] px-4 py-4">
                  <DropdownMenu
                    value={employee.departmentId?._id || ""}
                    onChange={(value) =>
                      updateEmployee(employee._id, { departmentId: value || null })
                    }
                    options={departmentOptions}
                    ariaLabel={`Department for ${employee.name}`}
                    compact
                  />
                </td>
                <td className="px-4 py-4">
                  <div className="flex min-w-[170px] flex-wrap gap-2">
                    <PermissionToggle
                      label="Attendance"
                      enabled={employee.permissions?.attendance !== false}
                      onChange={(attendance) =>
                        updateEmployee(employee._id, { permissions: { attendance } })
                      }
                    />
                    <PermissionToggle
                      label="Leave"
                      enabled={employee.permissions?.leave !== false}
                      onChange={(leave) =>
                        updateEmployee(employee._id, { permissions: { leave } })
                      }
                    />
                  </div>
                </td>
                <td className="px-4 py-4">
                  <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${employee.isVerified ? "bg-[#eef8f3] text-[#287353]" : "bg-[#fff1ed] text-[#ad5540]"}`}>
                    {employee.isVerified ? "Active" : "Deactivated"}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  <button type="button" onClick={() => updateEmployee(employee._id, { isVerified: !employee.isVerified })} className="rounded-lg border border-[#dde5e1] px-3 py-2 text-xs font-semibold text-[#68766f] hover:bg-[#f4f7f5]">
                    {employee.isVerified ? "Deactivate" : "Activate"}
                  </button>
                </td>
              </tr>
            ))}
            {employees.length === 0 && (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-sm text-[#718078]">No employee accounts found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}

function PermissionToggle({
  label,
  enabled,
  onChange,
}: {
  label: string;
  enabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={enabled}
      onClick={() => onChange(!enabled)}
      className={`rounded-full px-2.5 py-1.5 text-[10px] font-semibold transition ${
        enabled
          ? "bg-[#eaf4ee] text-[#287353] hover:bg-[#dcefe4]"
          : "bg-[#f1f3f2] text-[#849189] hover:bg-[#e6eae8]"
      }`}
      title={`${label} access ${enabled ? "enabled" : "disabled"}`}
    >
      {label} {enabled ? "On" : "Off"}
    </button>
  );
}
