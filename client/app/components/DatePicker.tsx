"use client";

import { useEffect, useRef, useState } from "react";

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  compact?: boolean;
  align?: "left" | "right";
  className?: string;
};

const weekdays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseDate(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function toDateValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getIndiaDateValue() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function getIndiaMonthValue() {
  return getIndiaDateValue().slice(0, 7);
}

function formatDate(value: string) {
  const date = parseDate(value);
  return date
    ? new Intl.DateTimeFormat("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(date)
    : "";
}

export function DatePicker({
  value,
  onChange,
  ariaLabel,
  placeholder = "Select date",
  compact = false,
  align = "left",
  className = "",
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const date = parseDate(value) || new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const today = getIndiaDateValue();
  const monthLabel = new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
  }).format(visibleMonth);
  const firstDay = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth(),
    1
  ).getDay();
  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0
  ).getDate();
  const days = Array.from({ length: 42 }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });

  const changeMonth = (amount: number) => {
    setVisibleMonth(
      (current) => new Date(current.getFullYear(), current.getMonth() + amount, 1)
    );
  };

  const selectDate = (day: number) => {
    const date = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      day,
      12
    );
    onChange(toDateValue(date));
    setOpen(false);
  };

  const goToToday = () => {
    const date = parseDate(getIndiaDateValue()) || new Date();
    setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    onChange(getIndiaDateValue());
    setOpen(false);
  };

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`}
      onBlur={(event) => {
        if (
          event.relatedTarget &&
          !rootRef.current?.contains(event.relatedTarget as Node)
        ) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open) {
            const date = parseDate(value) || new Date();
            setVisibleMonth(new Date(date.getFullYear(), date.getMonth(), 1));
          }
          setOpen((current) => !current);
        }}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-[#dfe7e2] bg-white text-left text-[#34443e] shadow-[0_1px_2px_rgba(20,40,30,0.03)] outline-none transition hover:border-[#b8ccc1] hover:bg-[#fcfefd] focus-visible:ring-4 focus-visible:ring-[#1f6f54]/10 ${
          compact ? "h-9 min-w-0 px-2.5 text-[11px]" : "h-11 px-3.5 text-sm"
        } ${open ? "border-[#81a995] ring-4 ring-[#1f6f54]/10" : ""}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#edf5f1] text-[#1f6f54]">
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <rect x="3" y="5" width="14" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M6.5 3.5v3M13.5 3.5v3M3 8.5h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              <path d="m7 12 2 2 4-4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className={`truncate font-semibold ${value ? "" : "text-[#93a098]"}`}>
            {value ? formatDate(value) : placeholder}
          </span>
        </span>
        <svg viewBox="0 0 20 20" fill="none" className={`h-4 w-4 shrink-0 text-[#829189] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={ariaLabel}
          className={`absolute ${align === "right" ? "right-0" : "left-0"} top-full z-[90] mt-2 w-[min(292px,calc(100vw-2rem))] rounded-2xl border border-[#e1e9e4] bg-white p-4 shadow-[0_18px_48px_rgba(23,48,36,0.18)] ring-1 ring-black/[0.03] animate-[dropdown-in_120ms_ease-out]`}
        >
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-lg text-[#68766f] transition hover:bg-[#edf5f1] hover:text-[#1f6f54]"
              aria-label="Previous month"
            >
              ‹
            </button>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#91a098]">Choose a date</p>
              <p className="mt-1 text-sm font-semibold text-[#26332e]">{monthLabel}</p>
            </div>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-lg text-[#68766f] transition hover:bg-[#edf5f1] hover:text-[#1f6f54]"
              aria-label="Next month"
            >
              ›
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7">
            {weekdays.map((weekday) => (
              <span key={weekday} className="py-2 text-center text-[10px] font-semibold text-[#98a49e]">
                {weekday}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1">
            {days.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} />;
              const date = new Date(visibleMonth.getFullYear(), visibleMonth.getMonth(), day, 12);
              const dateValue = toDateValue(date);
              const isSelected = dateValue === value;
              const isToday = dateValue === today;
              return (
                <button
                  key={dateValue}
                  type="button"
                  aria-label={new Intl.DateTimeFormat("en-IN", {
                    dateStyle: "full",
                  }).format(date)}
                  aria-pressed={isSelected}
                  onClick={() => selectDate(day)}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-xl text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1f6f54] ${
                    isSelected
                      ? "bg-[#1f6f54] font-bold text-white shadow-[0_4px_12px_rgba(31,111,84,0.24)]"
                      : isToday
                        ? "border border-[#8cb5a0] font-bold text-[#1f6f54]"
                        : "text-[#43534b] hover:bg-[#edf5f1] hover:text-[#1f6f54]"
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[#edf1ef] pt-3">
            <button type="button" onClick={goToToday} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-[#1f6f54] transition hover:bg-[#edf5f1]">
              Today
            </button>
            {value && (
              <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-[#7b8982] transition hover:bg-[#f3f6f4]">
                Clear date
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

type MonthPickerProps = {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
};

export function MonthPicker({ value, onChange, ariaLabel }: MonthPickerProps) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => {
    const parsedYear = Number(value.slice(0, 4));
    return parsedYear || new Date().getFullYear();
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const monthNames = Array.from({ length: 12 }, (_, month) =>
    new Intl.DateTimeFormat("en-IN", { month: "short" }).format(new Date(2024, month, 1))
  );

  useEffect(() => {
    if (!open) return;
    const handleOutsidePointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", handleOutsidePointer);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("pointerdown", handleOutsidePointer);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          if (!open && value) setYear(Number(value.slice(0, 4)));
          setOpen((current) => !current);
        }}
        className={`flex h-11 min-w-[190px] items-center justify-between gap-3 rounded-xl border border-[#dfe7e2] bg-white px-3.5 text-sm text-[#34443e] shadow-[0_1px_2px_rgba(20,40,30,0.03)] outline-none transition hover:border-[#b8ccc1] focus-visible:ring-4 focus-visible:ring-[#1f6f54]/10 ${open ? "border-[#81a995] ring-4 ring-[#1f6f54]/10" : ""}`}
      >
        <span className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf5f1] text-[#1f6f54]">
            <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true">
              <rect x="3" y="5" width="14" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.4" />
              <path d="M6.5 3.5v3M13.5 3.5v3M3 8.5h14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="font-semibold">
            {value ? new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, 1)) : "Select month"}
          </span>
        </span>
        <svg viewBox="0 0 20 20" fill="none" className={`h-4 w-4 text-[#829189] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div role="dialog" aria-label={ariaLabel} className="absolute left-0 top-full z-[90] mt-2 w-[280px] rounded-2xl border border-[#e1e9e4] bg-white p-4 shadow-[0_18px_48px_rgba(23,48,36,0.18)] animate-[dropdown-in_120ms_ease-out]">
          <div className="mb-4 flex items-center justify-between">
            <button type="button" onClick={() => setYear((current) => current - 1)} className="flex h-9 w-9 items-center justify-center rounded-xl text-lg text-[#68766f] hover:bg-[#edf5f1]" aria-label="Previous year">‹</button>
            <div className="text-center">
              <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#91a098]">Choose a month</p>
              <p className="mt-1 text-sm font-semibold text-[#26332e]">{year}</p>
            </div>
            <button type="button" onClick={() => setYear((current) => current + 1)} className="flex h-9 w-9 items-center justify-center rounded-xl text-lg text-[#68766f] hover:bg-[#edf5f1]" aria-label="Next year">›</button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {monthNames.map((month, index) => {
              const monthValue = `${year}-${String(index + 1).padStart(2, "0")}`;
              const selected = monthValue === value;
              const current = monthValue === getIndiaMonthValue();
              return (
                <button
                  key={month}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => { onChange(monthValue); setOpen(false); }}
                  className={`rounded-xl px-2 py-3 text-xs font-semibold transition ${
                    selected
                      ? "bg-[#1f6f54] text-white shadow-[0_4px_12px_rgba(31,111,84,0.2)]"
                      : current
                        ? "border border-[#8cb5a0] text-[#1f6f54]"
                        : "text-[#52625a] hover:bg-[#edf5f1] hover:text-[#1f6f54]"
                  }`}
                >
                  {month}
                </button>
              );
            })}
          </div>
          <div className="mt-3 border-t border-[#edf1ef] pt-3 text-right">
            <button type="button" onClick={() => { const month = getIndiaMonthValue(); setYear(Number(month.slice(0, 4))); onChange(month); setOpen(false); }} className="rounded-lg px-2.5 py-2 text-xs font-semibold text-[#1f6f54] hover:bg-[#edf5f1]">
              This month
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
