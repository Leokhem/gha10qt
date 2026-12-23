"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { TrietProgressTotals } from "@/lib/triet-progress";
import { TRIET_TABS } from "./tabs";
import { useTrietProgress } from "./use-triet-progress";

/** Thanh 3 tab của /triet — mỗi tab là một route con, nên chia sẻ / tải lại vẫn giữ đúng tab. */
export function TrietTabs({ totals }: { totals: TrietProgressTotals }) {
  const pathname = usePathname();
  const summary = useTrietProgress(totals);

  return (
    <nav
      aria-label="Các phần ôn tập"
      className="grid grid-cols-3 gap-1 rounded-2xl border border-line bg-white p-1.5 shadow-[0_1px_0_rgb(0_0_0/0.03)]"
    >
      {TRIET_TABS.map((tab) => {
        const active = pathname === tab.href;
        const section = summary?.[tab.key];
        return (
          <Link
            key={tab.key}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            title={tab.label}
            className={`group flex min-w-0 flex-col justify-center rounded-xl px-2.5 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:px-4 sm:py-3 ${
              active ? "bg-brand text-white shadow-sm" : "text-ink hover:bg-brand-soft/60"
            }`}
          >
            <span
              className={`flex items-center justify-between gap-2 text-[11px] font-bold tracking-wide uppercase ${
                active ? "text-white/75" : "text-ink-soft"
              }`}
            >
              <span className="whitespace-nowrap">{tab.part}:</span>
              {/* Màn hẹp: số đếm đã có ở thẻ Tiến độ, ẩn bớt cho tab gọn. */}
              <span className="hidden tabular-nums sm:inline" aria-hidden={section ? undefined : true}>
                {section ? `${section.done}/${section.total}` : ""}
              </span>
            </span>
            <span className="mt-0.5 text-sm leading-snug font-semibold sm:text-[15px]">
              {tab.title}{" "}
              <span className={`font-medium whitespace-nowrap ${active ? "text-white/80" : "text-brand"}`}>
                ({tab.points})
              </span>
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
