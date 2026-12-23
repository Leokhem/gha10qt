"use client";

import { useActionState, type ReactNode } from "react";
import { startExamAction, type StartExamState } from "@/app/exam/actions";
import { Badge, Icon, buttonClass } from "@/components/ui";
import { DEFAULT_LINALG_OPTIONS, DIFFICULTY_LABEL, type EuclidMode } from "@/lib/exam/linalg-options";
import type { Difficulty } from "@/lib/math/linear-algebra/types";

const DIFFICULTY_CHOICES: { value: Difficulty; note: string }[] = [
  { value: "standard_plus", note: "16 câu đúng dạng và thứ tự của đề mẫu, số liệu mới." },
  { value: "hard", note: "Cùng 16 dạng, ma trận lớn hơn hoặc thêm một bước suy luận." },
];

const EUCLID_CHOICES: { value: EuclidMode; label: string; note: string }[] = [
  { value: "mixed", label: "Gộp Euclid vào đề", note: "4 trong 16 câu thuộc Không gian Euclid." },
  { value: "off", label: "Không gộp Euclid", note: "Chỉ 4 chương chung." },
  { value: "only", label: "Luyện riêng Không gian Euclid", note: "Cả 16 câu, giữ nguyên thang điểm 4-4-2." },
];

function Choice({
  name,
  value,
  label,
  note,
  defaultChecked,
}: {
  name: string;
  value: string;
  label: string;
  note: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line px-3.5 py-2.5 transition-colors hover:bg-paper has-checked:border-brand has-checked:bg-brand-soft/50 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
      <input type="radio" name={name} value={value} defaultChecked={defaultChecked} className="mt-0.5 size-4 shrink-0 accent-brand" />
      <span className="min-w-0 text-sm">
        <span className="block font-semibold text-ink">{label}</span>
        <span className="block text-ink-soft">{note}</span>
      </span>
    </label>
  );
}

function ChoiceGroup({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-2">
      <legend className="mb-2 text-sm font-semibold text-ink">{legend}</legend>
      {children}
    </fieldset>
  );
}

/** Tạo đề Đại số tuyến tính. `euclidAllowed` do server đọc từ tài khoản và được kiểm tra lại khi tạo đề. */
export function LinalgExamForm({ slug, euclidAllowed }: { slug: string; euclidAllowed: boolean }) {
  const [state, action, pending] = useActionState<StartExamState, FormData>(startExamAction, null);
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="slug" value={slug} />
      <ChoiceGroup legend="Độ khó">
        {DIFFICULTY_CHOICES.map(({ value, note }) => (
          <Choice
            key={value}
            name="difficulty"
            value={value}
            label={DIFFICULTY_LABEL[value]}
            note={note}
            defaultChecked={value === DEFAULT_LINALG_OPTIONS.difficulty}
          />
        ))}
      </ChoiceGroup>
      {euclidAllowed && (
        <div className="space-y-3">
          <Badge tone="brand">Chương trình Tự động hóa (có Không gian Euclid)</Badge>
          <ChoiceGroup legend="Nội dung đề">
            {EUCLID_CHOICES.map((choice) => (
              <Choice key={choice.value} name="euclid" {...choice} defaultChecked={choice.value === "mixed"} />
            ))}
          </ChoiceGroup>
        </div>
      )}
      {state?.error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
        <Icon name="spark" /> {pending ? "Đang tạo đề…" : "Tạo đề mới (4-4-2)"}
      </button>
    </form>
  );
}
