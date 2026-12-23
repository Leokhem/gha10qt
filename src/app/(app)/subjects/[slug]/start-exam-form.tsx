"use client";

import { useActionState, useState } from "react";
import { Icon, buttonClass } from "@/components/ui";
import { startExamAction, type StartExamState } from "@/app/exam/actions";
import type { ExamChapter, ExamMode } from "@/lib/exam/chapters";
import { formatScore } from "@/lib/exam/format";
import type { ChapterExamSummary } from "@/lib/generators/chapter-exam";

interface StartExamFormProps {
  slug: string;
  /** Tóm tắt đề chuẩn, ví dụ "40 câu · 60 phút". */
  standardSummary: string;
  /** Chương có thể chọn; null nếu môn chưa hỗ trợ đề theo chương. */
  chapters: readonly ExamChapter[] | null;
  /** Tóm tắt theo từng tổ hợp chương ("1,3" → số câu / phút / điểm). */
  summaries: Record<string, ChapterExamSummary>;
}

const MODE_OPTIONS: { value: ExamMode; title: string; hint: string }[] = [
  { value: "standard", title: "Đề thi thử chuẩn", hint: "Toàn bộ chương trình" },
  { value: "chapters", title: "Đề luyện theo chương", hint: "Tự chọn 1 hoặc nhiều chương" },
];

export function StartExamForm({ slug, standardSummary, chapters, summaries }: StartExamFormProps) {
  const [state, action, pending] = useActionState<StartExamState, FormData>(startExamAction, null);
  const [mode, setMode] = useState<ExamMode>("standard");
  const [selected, setSelected] = useState<string[]>([]);

  const ordered = (chapters ?? []).filter((c) => selected.includes(c.key)).map((c) => c.key);
  const summary = ordered.length > 0 ? summaries[ordered.join(",")] : undefined;
  const chapterMode = mode === "chapters" && chapters !== null;
  const canStart = !chapterMode || summary !== undefined;

  const toggle = (key: string) =>
    setSelected((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="mode" value={chapterMode ? "chapters" : "standard"} />

      {chapters && (
        // Nút (không phải <input type="radio">): bấm trước khi hydrate xong không làm
        // lệch trạng thái DOM với state của React.
        <div role="radiogroup" aria-label="Chọn loại đề" className="grid grid-cols-2 gap-2 rounded-2xl bg-paper-deep p-1">
          {MODE_OPTIONS.map((opt) => {
            const active = mode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMode(opt.value)}
                className={`rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none ${
                  active ? "bg-white shadow-sm" : "text-ink-soft hover:text-ink"
                }`}
              >
                <span className={`block text-sm font-semibold ${active ? "text-brand" : ""}`}>{opt.title}</span>
                <span className="block text-xs text-ink-soft">{opt.hint}</span>
              </button>
            );
          })}
        </div>
      )}

      {chapterMode ? (
        <fieldset className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-sm font-semibold">Chọn chương</legend>
            <button
              type="button"
              onClick={() => setSelected(selected.length === chapters.length ? [] : chapters.map((c) => c.key))}
              className="text-xs font-semibold text-brand hover:underline"
            >
              {selected.length === chapters.length ? "Bỏ chọn tất cả" : "Chọn tất cả"}
            </button>
          </div>
          <ul className="space-y-1.5">
            {chapters.map((c) => {
              const checked = selected.includes(c.key);
              return (
                <li key={c.key}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 text-sm transition-colors ${
                      checked ? "border-brand/40 bg-brand-soft/50" : "border-line hover:border-brand/30"
                    }`}
                  >
                    <input
                      type="checkbox"
                      name="chapter"
                      value={c.key}
                      checked={checked}
                      onChange={() => toggle(c.key)}
                      className="mt-0.5 size-4 accent-brand"
                    />
                    <span>
                      <span className="font-semibold">{c.label}</span>
                      <span className="text-ink-soft"> · {c.title}</span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="flex items-start gap-2 rounded-xl bg-paper px-3 py-2 text-xs text-ink-soft" aria-live="polite">
            <Icon name="clock" className="mt-0.5 size-3.5 shrink-0 text-brand" />
            {summary ? (
              <span>
                <span className="font-semibold text-ink">
                  {summary.questions} câu · {summary.minutes} phút · tối đa {formatScore(summary.maxScore)} điểm
                </span>
                {summary.parts.length > 1 && (
                  <> ({summary.parts.map(([key, n]) => `Phần ${key}: ${n}`).join(" · ")})</>
                )}
              </span>
            ) : (
              <span>Tích chọn ít nhất 1 chương để tạo đề.</span>
            )}
          </p>
        </fieldset>
      ) : (
        chapters && <p className="text-xs text-ink-soft">{standardSummary}</p>
      )}

      {state?.error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending || !canStart} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? "Đang chuẩn bị đề…" : chapterMode ? "Bắt đầu đề theo chương" : "Bắt đầu làm bài"}
      </button>
    </form>
  );
}
