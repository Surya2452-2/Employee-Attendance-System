export function BrandMark({
  light = false,
  title = "Daybook",
  subtitle = "Attendance",
}: {
  light?: boolean;
  title?: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-xl ${
          light ? "bg-white text-[#1f6f54]" : "bg-[#173f31] text-white"
        }`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
          <path d="M7 3v3M17 3v3M4.5 9.5h15M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="m8.5 14 2 2 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div className="min-w-0">
        <div className={`max-w-[150px] truncate text-[15px] font-semibold tracking-[-0.02em] ${light ? "text-white" : "text-[#17231f]"}`}>
          {title}
        </div>
        <div className={`truncate text-[10px] uppercase tracking-[0.18em] ${light ? "text-[#9ab8aa]" : "text-[#84918a]"}`}>
          {subtitle}
        </div>
      </div>
    </div>
  );
}
