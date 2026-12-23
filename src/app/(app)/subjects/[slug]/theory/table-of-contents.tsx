"use client";

import { useId, useState } from "react";
import { MathText } from "@/components/math-text";
import { Icon } from "@/components/ui";
import type { TheoryChapter } from "@/lib/theory/types";

export function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-bold">Tiến độ đọc</span>
        <span className="text-ink-soft tabular-nums">
          Đã hiểu <strong className="text-ink">{done}</strong>/{total} bài
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Tiến độ đọc lý thuyết"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep"
      >
        <div className="h-full rounded-full bg-emerald-600 transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
      </div>
    </div>
  );
}

export function TableOfContents({
  chapters,
  currentId,
  understood,
  query,
  onQueryChange,
  matches,
  onSelect,
}: {
  chapters: TheoryChapter[];
  currentId: string;
  understood: ReadonlySet<string>;
  query: string;
  onQueryChange: (query: string) => void;
  /** Bài khớp ô tìm kiếm; null khi không tìm. */
  matches: ReadonlySet<string> | null;
  onSelect: (id: string) => void;
}) {
  const baseId = useId();
  // Chỉ ghi lại chương người dùng tự gập/mở; mặc định mở chương đang đọc.
  const [toggled, setToggled] = useState<Readonly<Record<string, boolean>>>({});
  const shown = chapters
    .map((c) => ({ chapter: c, topics: matches ? c.topics.filter((t) => matches.has(t.id)) : c.topics }))
    .filter((c) => c.topics.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-line px-4 py-3">
        <label htmlFor={`${baseId}-search`} className="sr-only">
          Tìm bài lý thuyết
        </label>
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" />
          <input
            id={`${baseId}-search`}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Tên bài, từ khóa…"
            className="h-10 w-full rounded-xl border border-line bg-paper/60 pr-9 pl-9 text-base outline-none placeholder:text-ink-soft/70 focus:border-brand focus:bg-white sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Xóa tìm kiếm"
              className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-deep hover:text-ink"
            >
              <Icon name="x" className="size-3.5" />
            </button>
          )}
        </div>
        <p className="sr-only" aria-live="polite">
          {matches && `Tìm thấy ${matches.size} bài`}
        </p>
      </div>

      <nav aria-label="Mục lục lý thuyết" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {shown.length === 0 && (
          <p className="px-5 py-8 text-center text-sm text-ink-soft">Không có bài nào khớp. Thử từ khóa ngắn hơn.</p>
        )}
        <ul className="divide-y divide-line">
          {shown.map(({ chapter, topics }) => {
            const done = chapter.topics.filter((t) => understood.has(t.id)).length;
            const isCurrent = chapter.topics.some((t) => t.id === currentId);
            const open = matches !== null || (toggled[chapter.key] ?? isCurrent);
            const listId = `${baseId}-${chapter.key}`;
            return (
              <li key={chapter.key}>
                <button
                  type="button"
                  onClick={() => setToggled((prev) => ({ ...prev, [chapter.key]: !open }))}
                  disabled={matches !== null}
                  aria-expanded={open}
                  aria-controls={listId}
                  className="flex w-full items-center gap-2 px-4 py-3 text-left enabled:hover:bg-paper focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold tracking-wide text-margin uppercase">{chapter.label}</span>
                    <MathText text={chapter.title} className="block text-sm leading-snug font-semibold text-ink" />
                  </span>
                  <span className="shrink-0 text-xs text-ink-soft tabular-nums" title="Số bài đã hiểu">
                    {done}/{chapter.topics.length}
                  </span>
                  {matches === null && (
                    <Icon
                      name="chevronRight"
                      className={`size-4 shrink-0 text-ink-soft transition-transform ${open ? "rotate-90" : ""}`}
                    />
                  )}
                </button>
                {open && (
                  <ul id={listId} className="space-y-0.5 px-2 pb-3">
                    {topics.map((t) => {
                      const current = t.id === currentId;
                      const read = understood.has(t.id);
                      return (
                        <li key={t.id}>
                          <a
                            href={`?bai=${encodeURIComponent(t.id)}`}
                            onClick={(e) => {
                              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                              e.preventDefault();
                              onSelect(t.id);
                            }}
                            aria-current={current ? "true" : undefined}
                            className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-sm leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                              current ? "bg-brand-soft font-semibold text-brand-strong" : "text-ink hover:bg-paper"
                            }`}
                          >
                            <span
                              className={`mt-px flex size-4 shrink-0 items-center justify-center rounded-full border ${
                                read ? "border-emerald-600 bg-emerald-600 text-white" : "border-line bg-white"
                              }`}
                            >
                              {read && <Icon name="check" className="size-2.5" />}
                            </span>
                            <span className="min-w-0">
                              <MathText text={t.title} />
                              {read && <span className="sr-only"> (đã hiểu)</span>}
                            </span>
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
