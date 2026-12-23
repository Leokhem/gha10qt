import type { ReactNode } from "react";
import { MathText } from "@/components/math-text";
import { Icon, type IconName } from "@/components/ui";
import type { TheoryExample, TheoryStep, TheoryTopic } from "@/lib/theory/types";

type Tone = "plain" | "info" | "warning";

const TONES: Record<Tone, { box: string; heading: string }> = {
  plain: { box: "border-line bg-white", heading: "text-brand-strong" },
  info: { box: "border-sky-200 bg-sky-50", heading: "text-sky-800" },
  warning: { box: "border-amber-300 bg-amber-50", heading: "text-amber-900" },
};

function Block({ tone = "plain", icon, title, children }: { tone?: Tone; icon: IconName; title: string; children: ReactNode }) {
  return (
    <section className={`rounded-2xl border p-4 sm:p-6 ${TONES[tone].box}`}>
      <h3 className={`flex items-center gap-2 font-bold ${TONES[tone].heading}`}>
        <Icon name={icon} className="size-5 shrink-0" />
        {title}
      </h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function NumberedList({ items }: { items: ReactNode[] }) {
  return (
    <ol className="space-y-4">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 sm:gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand tabular-nums">
            {i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-0.5 leading-relaxed">{item}</div>
        </li>
      ))}
    </ol>
  );
}

function Step({ step }: { step: TheoryStep }) {
  return (
    <>
      <MathText as="div" text={step.action} className="font-semibold text-ink" />
      {step.detail && <MathText as="div" text={step.detail} className="mt-0.5 text-ink-soft" />}
    </>
  );
}

function Example({ example }: { example: TheoryExample }) {
  return (
    <Block icon="flag" title="Ví dụ mẫu có lời giải">
      <MathText block text={example.problem} className="font-serif text-[17px] leading-relaxed" />
      <details className="group mt-5 rounded-xl border border-brand/20 bg-brand-soft/40" data-testid="worked-example">
        <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-brand-strong focus-visible:outline-2 focus-visible:outline-brand">
          <Icon name="eye" />
          <span className="group-open:hidden">Xem từng bước giải và đáp số</span>
          <span className="hidden group-open:inline">Ẩn lời giải</span>
          <Icon name="chevronRight" className="ml-auto size-4 transition-transform group-open:rotate-90" />
        </summary>
        <div className="border-t border-brand/15 px-3 py-5 sm:px-4">
          <NumberedList items={example.solutionSteps.map((s, i) => <MathText key={i} as="div" text={s} />)} />
          <div className="mt-5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-emerald-950">
            <p className="text-sm font-bold text-emerald-800">Đáp số</p>
            <MathText as="div" text={example.finalAnswer} className="mt-1 leading-relaxed" />
          </div>
        </div>
      </details>
    </Block>
  );
}

/** Nội dung một bài học. Mục nào file dữ liệu để trống thì không hiện. */
export function Lesson({ topic }: { topic: TheoryTopic }) {
  return (
    <div className="space-y-5">
      {topic.intuition && (
        <Block tone="info" icon="bulb" title="Hiểu nhanh bản chất">
          <MathText block text={topic.intuition} className="leading-relaxed text-ink" />
        </Block>
      )}

      {topic.formulas.length > 0 && (
        <Block icon="book" title="Công thức & định lý chốt">
          <ul className="space-y-3">
            {topic.formulas.map((f, i) => (
              <li key={i} className="overflow-hidden rounded-xl border border-line">
                <MathText as="div" text={f.label} className="bg-paper px-4 py-2.5 text-sm font-semibold text-ink" />
                <MathText as="div" text={f.latex} className="border-y border-line px-4 py-2" />
                {f.note && <MathText as="div" text={f.note} className="px-4 py-2.5 text-sm leading-relaxed text-ink-soft" />}
              </li>
            ))}
          </ul>
        </Block>
      )}

      {topic.steps.length > 0 && (
        <Block icon="list" title="Quy trình giải từng bước">
          <NumberedList items={topic.steps.map((s, i) => <Step key={i} step={s} />)} />
        </Block>
      )}

      {topic.traps.length > 0 && (
        <Block tone="warning" icon="alert" title="Bẫy hay mất điểm">
          <ul className="space-y-3">
            {topic.traps.map((trap, i) => (
              <li key={i} className="flex gap-3 text-amber-950">
                <Icon name="x" className="mt-1.5 size-4 shrink-0 text-amber-700" />
                <MathText as="div" text={trap} className="min-w-0 flex-1 leading-relaxed" />
              </li>
            ))}
          </ul>
        </Block>
      )}

      {topic.example && <Example example={topic.example} />}
    </div>
  );
}
