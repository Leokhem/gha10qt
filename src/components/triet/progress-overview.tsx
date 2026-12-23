"use client";

import { formatDateTime, formatScore } from "@/lib/exam/format";
import type { TrietProgressTotals } from "@/lib/triet-progress";
import { TRIET_TABS } from "./tabs";
import { useTrietProgress } from "./use-triet-progress";

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;

function Bar({ ratio, label, className = "h-2" }: { ratio: number; label: string; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      className={`overflow-hidden rounded-full bg-paper-deep ${className}`}
    >
      <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: percent(ratio) }} />
    </div>
  );
}

/** Thẻ tiến độ ôn tập tổng hợp (đọc localStorage, chỉ hiện sau khi hydrate). */
export function ProgressOverview({ totals }: { totals: TrietProgressTotals }) {
  const summary = useTrietProgress(totals);

  return (
    <section
      aria-labelledby="triet-progress-heading"
      className="rounded-2xl border border-line bg-white p-5 shadow-[0_1px_0_rgb(0_0_0/0.03)]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="triet-progress-heading" className="text-sm font-bold tracking-wide text-ink-soft uppercase">
          Tiến độ ôn tập
        </h2>
        <p className="font-serif text-3xl font-semibold text-brand-strong tabular-nums" aria-live="polite">
          {summary ? percent(summary.overall) : <span className="text-ink-soft/50">—</span>}
        </p>
      </div>

      {summary ? (
        <Bar ratio={summary.overall} label="Tiến độ ôn tập tổng hợp" className="mt-3 h-2.5" />
      ) : (
        <div className="mt-3 h-2.5 animate-pulse rounded-full bg-paper-deep" />
      )}

      <ul className="mt-5 space-y-3">
        {TRIET_TABS.map((tab) => {
          const section = summary?.[tab.key];
          return (
            <li key={tab.key}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-ink">
                  <span className="text-ink-soft">{tab.part} ·</span> {tab.title}
                </span>
                <span className="shrink-0 text-xs font-semibold text-ink-soft tabular-nums">
                  {section ? `${section.done}/${section.total}` : "…"}
                </span>
              </div>
              {section ? (
                <Bar ratio={section.ratio} label={tab.label} className="mt-1.5 h-1.5" />
              ) : (
                <div className="mt-1.5 h-1.5 animate-pulse rounded-full bg-paper-deep" />
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-5 border-t border-line pt-3 text-xs text-ink-soft">
        {summary === null ? (
          "Đang đọc tiến độ…"
        ) : summary.updatedAt ? (
          <>
            {summary.averageBestScore !== null && (
              <>
                Điểm Phần 2 TB: <span className="font-semibold text-ink">{formatScore(summary.averageBestScore)}/8</span>
                {" · "}
              </>
            )}
            Cập nhật {formatDateTime(summary.updatedAt)}
          </>
        ) : (
          "Chưa có dữ liệu ôn tập. Tiến độ được lưu trên trình duyệt này."
        )}
      </p>
    </section>
  );
}
