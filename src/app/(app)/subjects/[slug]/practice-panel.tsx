"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { AnswerInput } from "@/components/exam/answer-inputs";
import { MathText } from "@/components/math-text";
import { McqReview, ShortAnswerReview, TrueFalseReview } from "@/components/review/answer-review";
import { Badge, Card, Icon, Skeleton, buttonClass } from "@/components/ui";
import { answerState, emptyResponse } from "@/lib/exam/answer-state";
import { DEFAULT_LINALG_OPTIONS, DIFFICULTY_NAME } from "@/lib/exam/linalg-options";
import { DIFFICULTIES, type Difficulty } from "@/lib/math/linear-algebra/types";
import type { PracticeChapter, PracticeCheckPayload, PracticeQuestionPayload } from "@/lib/practice/types";
import type { QuestionResult, QuestionResultStatus } from "@/lib/types/exam";
import type { QuestionResponse, QuestionType } from "@/lib/types/question";
import { checkPracticeAnswerAction, nextPracticeQuestionAction } from "./practice-actions";

const TYPE_LABEL: Record<QuestionType, string> = {
  mcq: "Trắc nghiệm 4 lựa chọn",
  true_false: "Đúng / Sai — 4 mệnh đề",
  short_answer: "Trả lời ngắn",
};

const RESULT_STYLE: Record<QuestionResultStatus, { box: string; icon: "check" | "x" | "alert"; title: string }> = {
  correct: { box: "border-emerald-300 bg-emerald-50 text-emerald-900", icon: "check", title: "Chính xác!" },
  partial: { box: "border-amber-300 bg-amber-50 text-amber-900", icon: "alert", title: "Đúng một phần" },
  incorrect: { box: "border-rose-300 bg-rose-50 text-rose-900", icon: "x", title: "Chưa đúng" },
  unanswered: { box: "border-line bg-paper text-ink", icon: "alert", title: "Chưa trả lời" },
};

function resultDetail(result: QuestionResult): string {
  if (result.statements) {
    const right = Object.values(result.statements).filter((v) => v === true).length;
    return `Đúng ${right}/4 ý. Xem đáp án từng mệnh đề và lời giải bên dưới.`;
  }
  if (result.status === "correct") return "Làm tốt lắm — xem lại lời giải để chắc cách làm rồi sinh câu mới.";
  return "Đối chiếu với đáp án và đọc lời giải từng bước bên dưới.";
}

// ---------------------------------------------------------------------------
// Chọn chương / dạng bài
// ---------------------------------------------------------------------------

function DifficultyPicker({ value, onChange }: { value: Difficulty; onChange: (next: Difficulty) => void }) {
  return (
    <fieldset className="border-b border-line px-5 py-3.5">
      <legend className="sr-only">Độ khó</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-paper-deep p-1">
        {DIFFICULTIES.map((d) => (
          <label
            key={d}
            className="cursor-pointer rounded-lg px-3 py-1.5 text-center text-sm font-semibold text-ink-soft transition-colors hover:text-ink has-checked:bg-white has-checked:text-brand has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-brand"
          >
            <input
              type="radio"
              name="practice-difficulty"
              value={d}
              checked={value === d}
              onChange={() => onChange(d)}
              className="sr-only"
            />
            {DIFFICULTY_NAME[d]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function TopicPicker({
  chapters,
  selected,
  onChange,
  difficultyPicker,
}: {
  chapters: PracticeChapter[];
  selected: ReadonlySet<string>;
  onChange: (next: Set<string>) => void;
  difficultyPicker: ReactNode;
}) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const total = chapters.reduce((n, c) => n + c.topics.length, 0);

  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(selected);
    for (const id of ids) {
      if (on) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };
  const toggleExpanded = (key: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Card className="overflow-hidden lg:sticky lg:top-24">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          <h3 className="font-bold">Chọn chương / dạng bài</h3>
          <p className="text-xs text-ink-soft" aria-live="polite">
            Đã chọn <strong className="text-ink tabular-nums">{selected.size}</strong>/{total} dạng
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            className={buttonClass("ghost", "sm", "whitespace-nowrap disabled:opacity-40")}
            onClick={() => onChange(new Set(chapters.flatMap((c) => c.topics.map((t) => t.id))))}
            disabled={selected.size === total}
          >
            Tất cả
          </button>
          <button
            type="button"
            className={buttonClass("ghost", "sm", "whitespace-nowrap disabled:opacity-40")}
            onClick={() => onChange(new Set())}
            disabled={selected.size === 0}
          >
            Bỏ chọn
          </button>
        </div>
      </div>

      {difficultyPicker}

      <ul className="divide-y divide-line lg:max-h-[calc(100vh-18rem)] lg:overflow-y-auto">
        {chapters.map((chapter) => {
          const ids = chapter.topics.map((t) => t.id);
          const count = ids.filter((id) => selected.has(id)).length;
          const all = count === ids.length;
          const some = count > 0 && !all;
          const mixedTypes = new Set(chapter.topics.map((t) => t.type)).size > 1;
          const open = expanded.has(chapter.key);
          const listId = `practice-topics-${chapter.key}`;
          return (
            <li key={chapter.key} data-testid={`practice-chapter-${chapter.key}`}>
              <div className={`flex items-center gap-2 px-5 py-3 ${count > 0 ? "bg-brand-soft/40" : ""}`}>
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={all}
                    ref={(el) => {
                      if (el) el.indeterminate = some;
                    }}
                    onChange={() => toggle(ids, !all)}
                    className="mt-0.5 size-4 shrink-0 accent-brand"
                    aria-describedby={`${listId}-count`}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold tracking-wide text-margin uppercase">{chapter.label}</span>
                    <span className="block text-sm leading-snug font-semibold text-ink">{chapter.title}</span>
                  </span>
                </label>
                <span id={`${listId}-count`} className="shrink-0 text-xs text-ink-soft tabular-nums">
                  {count}/{ids.length}
                </span>
                <button
                  type="button"
                  onClick={() => toggleExpanded(chapter.key)}
                  aria-expanded={open}
                  aria-controls={listId}
                  aria-label={`${open ? "Thu gọn" : "Chọn từng dạng của"} ${chapter.label}`}
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-ink-soft hover:bg-paper-deep hover:text-ink"
                >
                  <Icon name="chevronRight" className={`size-4 transition-transform ${open ? "rotate-90" : ""}`} />
                </button>
              </div>
              {open && (
                <ul id={listId} className="space-y-0.5 px-3 pb-3">
                  {chapter.topics.map((topic) => (
                    <li key={topic.id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-1.5 hover:bg-paper">
                        <input
                          type="checkbox"
                          checked={selected.has(topic.id)}
                          onChange={(e) => toggle([topic.id], e.target.checked)}
                          className="mt-0.5 size-4 shrink-0 accent-brand"
                        />
                        <span className="w-11 shrink-0 font-mono text-xs leading-5 font-semibold text-brand">{topic.code}</span>
                        <span className="min-w-0 text-sm leading-snug text-ink">
                          {topic.title}
                          {mixedTypes && <span className="block text-xs text-ink-soft">{TYPE_LABEL[topic.type]}</span>}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line bg-paper/60 px-5 py-2.5 text-xs text-ink-soft">
        Tích cả chương hoặc bấm <Icon name="chevronRight" className="inline size-3" /> để chọn từng dạng. Lựa chọn mới áp
        dụng từ câu tiếp theo.
      </p>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Bảng luyện tập
// ---------------------------------------------------------------------------

export function PracticePanel({
  slug,
  chapters,
  hasDifficulty,
  initialChapter,
}: {
  slug: string;
  chapters: PracticeChapter[];
  hasDifficulty: boolean;
  /** Chương được chọn sẵn khi mở trang. */
  initialChapter?: string;
}) {
  const [difficulty, setDifficulty] = useState<Difficulty>(DEFAULT_LINALG_OPTIONS.difficulty);
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(chapters.find((c) => c.key === initialChapter)?.topics.map((t) => t.id)),
  );
  const [current, setCurrent] = useState<PracticeQuestionPayload | null>(null);
  const [response, setResponse] = useState<QuestionResponse | null>(null);
  const [checked, setChecked] = useState<PracticeCheckPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState({ done: 0, correct: 0 });
  // Khóa stem của 5 câu gần nhất: server tự sinh lại nếu câu mới trùng một trong số đó.
  const [recentStems, setRecentStems] = useState<readonly string[]>([]);
  const [loading, startLoading] = useTransition();
  const [checking, startChecking] = useTransition();
  const areaRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  // Phần này được stream sau khi chuyển trang nên lúc router xử lý #luyen-tap nó chưa có mặt.
  useEffect(() => {
    if (window.location.hash === "#luyen-tap") sectionRef.current?.scrollIntoView();
  }, []);

  const orderedIds = useMemo(() => chapters.flatMap((c) => c.topics.map((t) => t.id)), [chapters]);
  const busy = loading || checking;
  const canCheck = current !== null && response !== null && answerState(current.question, response) !== "empty";

  const generate = () => {
    const ids = orderedIds.filter((id) => selected.has(id));
    if (ids.length === 0) return;
    const previous = current?.ticket.generatorId ?? null;
    setError(null);
    startLoading(async () => {
      const res = await nextPracticeQuestionAction(slug, ids, previous, difficulty, recentStems);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setRecentStems((keys) => [...keys, res.data.stemKey].slice(-5));
      setCurrent(res.data);
      setResponse(emptyResponse(res.data.question));
      setChecked(null);
      requestAnimationFrame(() => {
        const el = areaRef.current;
        if (!el) return;
        const top = el.getBoundingClientRect().top;
        if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  };

  const check = () => {
    if (!current || !response) return;
    const { ticket } = current;
    setError(null);
    startChecking(async () => {
      const res = await checkPracticeAnswerAction(slug, ticket, response);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setChecked(res.data);
      setStats((s) => ({ done: s.done + 1, correct: s.correct + (res.data.result.status === "correct" ? 1 : 0) }));
    });
  };

  const generateLabel = selected.size === 0 ? "Chọn ít nhất 1 dạng bài" : `${selected.size} dạng đã chọn`;

  return (
    <section ref={sectionRef} id="luyen-tap" aria-labelledby="practice-heading" className="mt-14 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wide text-brand uppercase">Practice mode</p>
          <h2 id="practice-heading" className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Luyện tập theo chương / dạng bài
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            Không bấm giờ · chấm ngay từng câu bằng bộ chấm của phòng thi · lời giải từng bước · sinh câu mới không giới hạn.
          </p>
        </div>
        {stats.done > 0 && (
          <p className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink-soft" data-testid="practice-stats">
            Phiên này: <strong className="text-ink tabular-nums">{stats.done}</strong> câu ·{" "}
            <strong className="text-emerald-700 tabular-nums">{stats.correct}</strong> đúng
          </p>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
        <TopicPicker
          chapters={chapters}
          selected={selected}
          onChange={setSelected}
          difficultyPicker={hasDifficulty && <DifficultyPicker value={difficulty} onChange={setDifficulty} />}
        />

        <div ref={areaRef} className="scroll-mt-24" aria-live="polite" aria-busy={busy}>
          {error && (
            <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {error}
            </p>
          )}

          {!current && !loading && (
            <Card className="flex flex-col items-center px-6 py-14 text-center">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                <Icon name="spark" className="size-7" />
              </span>
              <h3 className="mt-5 text-lg font-bold">Luyện đúng phần bạn còn yếu</h3>
              <ol className="mt-3 max-w-md space-y-1.5 text-left text-sm text-ink-soft">
                <li>
                  <strong className="text-ink">1.</strong> Tích chọn một hoặc nhiều chương / dạng bài.
                </li>
                <li>
                  <strong className="text-ink">2.</strong> Làm bài thoải mái, bấm <strong className="text-ink">Kiểm tra</strong> để
                  chấm ngay.
                </li>
                <li>
                  <strong className="text-ink">3.</strong> Đọc lời giải từng bước rồi bấm{" "}
                  <strong className="text-ink">Sinh câu mới</strong> để luyện tiếp.
                </li>
              </ol>
              <button
                type="button"
                onClick={generate}
                disabled={selected.size === 0 || busy}
                className={buttonClass("primary", "lg", "mt-7")}
              >
                <Icon name="spark" /> Bắt đầu luyện tập
              </button>
              <p className="mt-2 text-xs text-ink-soft">{generateLabel}</p>
            </Card>
          )}

          {loading && !current && (
            <div className="space-y-4 rounded-2xl border border-line bg-white p-6">
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-20" />
              <Skeleton className="h-40" />
            </div>
          )}

          {current && response && (
            <article
              data-testid="practice-question"
              className={`paper-margin rounded-2xl border border-line bg-white py-6 pr-5 pl-12 transition-opacity sm:pr-7 ${loading ? "opacity-50" : ""}`}
            >
              <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <h3 className="text-sm font-bold tracking-wide text-margin uppercase">
                  {current.topic.chapterLabel} · Dạng {current.topic.code}
                </h3>
                <Badge tone="neutral">{TYPE_LABEL[current.question.type]}</Badge>
                {current.ticket.difficulty && <Badge tone="brand">{DIFFICULTY_NAME[current.ticket.difficulty]}</Badge>}
              </header>
              <p className="mt-1 text-sm font-semibold text-ink-soft">{current.topic.title}</p>

              <MathText block text={current.question.stem} className="mt-4 font-serif text-[17px] leading-relaxed" />

              <div className="mt-5">
                {!checked ? (
                  <AnswerInput question={current.question} response={response} onChange={setResponse} disabled={busy} />
                ) : (
                  <>
                    {checked.question.type === "mcq" && <McqReview question={checked.question} response={response} />}
                    {checked.question.type === "true_false" && (
                      <TrueFalseReview question={checked.question} response={response} result={checked.result} />
                    )}
                    {checked.question.type === "short_answer" && (
                      <ShortAnswerReview question={checked.question} response={response} status={checked.result.status} />
                    )}
                  </>
                )}
              </div>

              {checked && (
                <div
                  data-testid="practice-result"
                  className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 ${RESULT_STYLE[checked.result.status].box}`}
                >
                  <Icon name={RESULT_STYLE[checked.result.status].icon} className="mt-0.5 size-5 shrink-0" />
                  <div>
                    <p className="font-bold">{RESULT_STYLE[checked.result.status].title}</p>
                    <p className="text-sm opacity-85">{resultDetail(checked.result)}</p>
                  </div>
                </div>
              )}

              {checked?.question.solution && (
                <details open className="group mt-5 rounded-xl border border-brand/20 bg-brand-soft/40">
                  <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-brand-strong">
                    <Icon name="book" />
                    Lời giải từng bước
                    <Icon name="chevronRight" className="ml-auto size-4 transition-transform group-open:rotate-90" />
                  </summary>
                  <MathText
                    block
                    text={checked.question.solution}
                    className="border-t border-brand/15 px-4 py-4 font-serif leading-relaxed text-ink"
                  />
                </details>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-2">
                {!checked ? (
                  <>
                    <button type="button" onClick={check} disabled={!canCheck || busy} className={buttonClass("primary", "lg")}>
                      <Icon name="check" /> {checking ? "Đang chấm…" : "Kiểm tra"}
                    </button>
                    <button
                      type="button"
                      onClick={generate}
                      disabled={selected.size === 0 || busy}
                      className={buttonClass("ghost", "lg")}
                    >
                      Bỏ qua, đổi câu khác
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={generate}
                    disabled={selected.size === 0 || busy}
                    className={buttonClass("primary", "lg")}
                  >
                    <Icon name="spark" /> {loading ? "Đang sinh câu…" : "Sinh câu mới"}
                  </button>
                )}
                {selected.size === 0 && (
                  <span className="text-xs text-ink-soft">Chọn ít nhất 1 dạng bài để sinh câu tiếp theo.</span>
                )}
                {!checked && !canCheck && selected.size > 0 && (
                  <span className="text-xs text-ink-soft">Trả lời câu hỏi để bấm Kiểm tra.</span>
                )}
              </div>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
