"use client";

import type { AnswerState } from "@/lib/exam/answer-state";
import type { QuestionResultStatus } from "@/lib/types/exam";

export type NavState = AnswerState | QuestionResultStatus;

export interface NavItem {
  id: string;
  number: number;
  state: NavState;
  flagged?: boolean;
}

export interface NavSection {
  key: string;
  title: string;
  items: NavItem[];
}

const STATE_CLASS: Record<NavState, string> = {
  empty: "border-line bg-white text-ink-soft hover:border-brand/50",
  partial: "border-brand/40 bg-brand-soft text-brand",
  complete: "border-brand bg-brand text-white",
  unanswered: "border-line bg-paper-deep text-ink-soft",
  correct: "border-emerald-600 bg-emerald-600 text-white",
  incorrect: "border-rose-600 bg-rose-600 text-white",
};

const STATE_LABEL: Record<NavState, string> = {
  empty: "chưa làm",
  partial: "làm một phần",
  complete: "đã làm",
  unanswered: "bỏ trống",
  correct: "đúng",
  incorrect: "sai",
};

const PARTIAL_SCORE_CLASS = "border-amber-500 bg-amber-400 text-amber-950";

export function QuestionNavigator({
  sections,
  currentId,
  onSelect,
  mode,
}: {
  sections: NavSection[];
  currentId?: string;
  onSelect: (id: string) => void;
  mode: "exam" | "review";
}) {
  const legend =
    mode === "exam"
      ? [
          { cls: STATE_CLASS.complete, label: "Đã làm" },
          { cls: STATE_CLASS.partial, label: "Làm một phần" },
          { cls: STATE_CLASS.empty, label: "Chưa làm" },
        ]
      : [
          { cls: STATE_CLASS.correct, label: "Đúng" },
          { cls: PARTIAL_SCORE_CLASS, label: "Đúng một phần" },
          { cls: STATE_CLASS.incorrect, label: "Sai" },
          { cls: STATE_CLASS.unanswered, label: "Bỏ trống" },
        ];

  return (
    <nav aria-label="Danh sách câu hỏi" className="space-y-5">
      {sections.map((section) => (
        <div key={section.key}>
          <p className="mb-2 text-xs font-bold tracking-wide text-ink-soft uppercase">
            Phần {section.key}
            <span className="ml-1.5 font-medium normal-case">· {section.title}</span>
          </p>
          <div className="grid grid-cols-6 gap-1.5">
            {section.items.map((item) => {
              const current = item.id === currentId;
              const cls =
                mode === "review" && item.state === "partial" ? PARTIAL_SCORE_CLASS : STATE_CLASS[item.state];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelect(item.id)}
                  aria-current={current ? "step" : undefined}
                  aria-label={`Phần ${section.key} câu ${item.number}, ${
                    mode === "review" && item.state === "partial" ? "đúng một phần" : STATE_LABEL[item.state]
                  }${item.flagged ? ", đã đánh dấu" : ""}`}
                  className={`relative flex aspect-square items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${cls} ${
                    current ? "ring-2 ring-ink ring-offset-2 ring-offset-white" : ""
                  }`}
                >
                  {item.number}
                  {item.flagged && (
                    <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-white bg-amber-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-4 text-xs text-ink-soft">
        {legend.map((l) => (
          <li key={l.label} className="flex items-center gap-1.5">
            <span className={`size-3 rounded border ${l.cls}`} />
            {l.label}
          </li>
        ))}
        {mode === "exam" && (
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-amber-500" />
            Đánh dấu xem lại
          </li>
        )}
      </ul>
    </nav>
  );
}
