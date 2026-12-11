"use client";

import { useEffect, useId, useRef, useState } from "react";

export type DropdownOption = {
  value: string;
  label: string;
  description?: string;
  color?: string;
  icon?: string;
};

type DropdownMenuProps = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  name?: string;
  placeholder?: string;
  compact?: boolean;
  placement?: "top" | "bottom";
  align?: "left" | "right";
  className?: string;
};

export function DropdownMenu({
  value,
  options,
  onChange,
  ariaLabel,
  name,
  placeholder = "Choose an option",
  compact = false,
  placement = "bottom",
  align = "right",
  className = "",
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  useEffect(() => {
    if (!open) return;
    optionRefs.current[activeIndex]?.focus();
  }, [activeIndex, open]);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  const openMenu = (index = selectedIndex >= 0 ? selectedIndex : 0) => {
    setActiveIndex(index);
    setOpen(true);
  };

  const choose = (option: DropdownOption) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const moveFocus = (index: number) => {
    const nextIndex = (index + options.length) % options.length;
    setActiveIndex(nextIndex);
  };

  return (
    <div
      ref={rootRef}
      className={`relative ${className}`}
      onBlur={(event) => {
        if (event.relatedTarget && !rootRef.current?.contains(event.relatedTarget as Node)) {
          setOpen(false);
        }
      }}
    >
      {name && <input type="hidden" name={name} value={value} />}
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!open) {
              openMenu(event.key === "ArrowDown" ? selectedIndex : selectedIndex);
            } else {
              moveFocus(activeIndex + (event.key === "ArrowDown" ? 1 : -1));
            }
          } else if (event.key === "Enter" || event.key === " ") {
            if (!open) {
              event.preventDefault();
              openMenu();
            }
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`flex w-full items-center justify-between gap-3 rounded-xl border border-[#dfe7e2] bg-white text-left text-[#34443e] shadow-[0_1px_2px_rgba(20,40,30,0.03)] outline-none transition hover:border-[#b8ccc1] hover:bg-[#fcfefd] focus-visible:ring-4 focus-visible:ring-[#1f6f54]/10 ${
          compact ? "h-9 min-w-[132px] px-3 text-xs" : "min-h-11 px-3.5 text-sm"
        } ${open ? "border-[#81a995] ring-4 ring-[#1f6f54]/10" : ""}`}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {selected?.color ? (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-[#f1f5f2]" style={{ backgroundColor: selected.color }} />
          ) : selected?.icon ? (
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#edf4f0] text-xs font-bold text-[#1f6f54]">{selected.icon}</span>
          ) : null}
          <span className="truncate font-semibold">{selected?.label || placeholder}</span>
        </span>
        <svg viewBox="0 0 20 20" fill="none" className={`h-4 w-4 shrink-0 text-[#829189] transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute ${align === "left" ? "left-0" : "right-0"} ${
            placement === "top"
              ? "bottom-full mb-2 origin-bottom-right"
              : "top-full mt-2 origin-top-right"
          } z-[80] w-[min(17rem,calc(100vw-2rem))] rounded-2xl border border-[#e1e9e4] bg-white p-1.5 shadow-[0_18px_48px_rgba(23,48,36,0.18)] ring-1 ring-black/[0.03] animate-[dropdown-in_120ms_ease-out]`}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              moveFocus(activeIndex + 1);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              moveFocus(activeIndex - 1);
            } else if (event.key === "Home") {
              event.preventDefault();
              setActiveIndex(0);
            } else if (event.key === "End") {
              event.preventDefault();
              setActiveIndex(options.length - 1);
            } else if (event.key === "Escape") {
              event.preventDefault();
              setOpen(false);
              triggerRef.current?.focus();
            }
          }}
        >
          <div className="px-2.5 pb-1.5 pt-1 text-[9px] font-bold uppercase tracking-[0.15em] text-[#98a49e]">
            {ariaLabel}
          </div>
          {options.map((option, index) => {
            const isSelected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => choose(option)}
                className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left outline-none transition ${
                  isSelected
                    ? "bg-[#eef6f1] text-[#1b6047]"
                    : "text-[#34443e] hover:bg-[#f5f8f6] focus:bg-[#f5f8f6]"
                }`}
              >
                {option.color ? (
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: option.color }} />
                ) : (
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${isSelected ? "bg-white text-[#1f6f54]" : "bg-[#f1f5f2] text-[#6e7c74]"}`}>
                    {option.icon || "•"}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold">{option.label}</span>
                  {option.description && <span className="mt-0.5 block truncate text-[10px] text-[#87948d]">{option.description}</span>}
                </span>
                {isSelected && (
                  <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4 shrink-0 text-[#1f6f54]" aria-hidden="true">
                    <path d="m4.5 10 3.5 3.5 7.5-7.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
