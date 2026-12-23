"use client";

import type { ReactNode } from "react";

/** Nút lọc dạng viên thuốc, cùng kiểu bộ lọc học kỳ ở Dashboard. */
export function FilterChip({
  selected,
  onClick,
  count,
  disabled,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  count?: number;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      disabled={disabled}
      className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        selected
          ? "border-brand bg-brand text-white"
          : "border-line bg-white text-ink-soft hover:border-brand/40 hover:text-ink"
      }`}
    >
      {children}
      {count !== undefined && (
        <span className={`text-xs tabular-nums ${selected ? "text-white/70" : "text-ink-soft/70"}`}>{count}</span>
      )}
    </button>
  );
}

/** Một hàng bộ lọc có nhãn; cuộn ngang trên màn hẹp. */
export function FilterRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-16 shrink-0 text-xs font-bold tracking-wide text-ink-soft uppercase">{label}</span>
      <div role="group" aria-label={label} className="-my-1 flex min-w-0 gap-1.5 overflow-x-auto py-1 [scrollbar-width:none]">
        {children}
      </div>
    </div>
  );
}

/** Công tắc 2–3 lựa chọn. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  size = "md",
}: {
  value: T;
  onChange: (value: T) => void;
  options: readonly { value: T; label: ReactNode }[];
  label: string;
  size?: "sm" | "md";
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-xl border border-line bg-paper p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`inline-flex items-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand ${
              size === "sm" ? "h-7 px-2.5 text-xs" : "h-9 px-3.5 text-sm"
            } ${active ? "bg-white text-brand shadow-sm" : "text-ink-soft hover:text-ink"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export const CHAPTER_LABEL: Readonly<Record<number, string>> = {
  1: "Chương 1",
  2: "Chương 2",
  3: "Chương 3",
  4: "Chương 4",
};
