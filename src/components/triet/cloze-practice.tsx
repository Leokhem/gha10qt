"use client";

import { useMemo, useState } from "react";
import { Badge, Icon, buttonClass } from "@/components/ui";
import { checkClozeAnswers, sampleItems, splitCloze } from "@/lib/triet-cloze";
import { setTrietProgressMember } from "@/lib/triet-progress";
import type { TrietChapter, TrietClozeDifficulty } from "@/types/triet";
import { CHAPTER_LABEL, FilterChip, FilterRow } from "./controls";
import { useTrietProgressState } from "./use-triet-progress";

export interface ClozeItem {
  id: string;
  chapter: TrietChapter;
  difficulty: TrietClozeDifficulty;
  prompt: string;
  answers: string[];
  acceptable_variants: string[][];
}

type ChapterFilter = "all" | TrietChapter;
type DifficultyFilter = "all" | TrietClozeDifficulty;

const RANDOM_COUNT = 10;
const CHAPTERS: readonly TrietChapter[] = [1, 2, 3, 4];

const DIFFICULTY: Record<TrietClozeDifficulty, { label: string; tone: "success" | "warning" | "danger" }> = {
  easy: { label: "Dễ", tone: "success" },
  medium: { label: "Vừa", tone: "warning" },
  hard: { label: "Khó", tone: "danger" },
};
const DIFFICULTIES = Object.keys(DIFFICULTY) as TrietClozeDifficulty[];

export function ClozePractice({ items }: { items: readonly ClozeItem[] }) {
  const [chapter, setChapter] = useState<ChapterFilter>("all");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  /** Bộ câu ngẫu nhiên đang luyện; `null` = hiện theo bộ lọc. */
  const [randomIds, setRandomIds] = useState<string[] | null>(null);
  const [inputs, setInputs] = useState<Record<string, string[]>>({});
  /** Kết quả lần kiểm tra gần nhất; xóa khi sửa câu trả lời. */
  const [results, setResults] = useState<Record<string, boolean[]>>({});

  const progress = useTrietProgressState();
  const everCorrect = useMemo(() => new Set(progress?.cloze_correct ?? []), [progress]);

  const byId = useMemo(() => new Map(items.map((q) => [q.id, q])), [items]);
  const matches = (q: ClozeItem, ch: ChapterFilter, d: DifficultyFilter) =>
    (ch === "all" || q.chapter === ch) && (d === "all" || q.difficulty === d);
  const pool = items.filter((q) => matches(q, chapter, difficulty));
  const questions = randomIds ? randomIds.flatMap((id) => byId.get(id) ?? []) : pool;

  const checked = questions.filter((q) => results[q.id]);
  const correct = checked.filter((q) => results[q.id].every(Boolean));

  const clearRandom = () => setRandomIds(null);
  const drawRandom = () => setRandomIds(sampleItems(pool, RANDOM_COUNT).map((q) => q.id));

  const setInput = (id: string, i: number, value: string) => {
    setInputs((prev) => {
      const next = [...(prev[id] ?? [])];
      next[i] = value;
      return { ...prev, [id]: next };
    });
    setResults((prev) => {
      if (!prev[id]) return prev;
      const rest = { ...prev };
      delete rest[id];
      return rest;
    });
  };

  const check = (q: ClozeItem) => {
    const result = checkClozeAnswers(q, inputs[q.id] ?? []);
    setResults((prev) => ({ ...prev, [q.id]: result }));
    if (result.every(Boolean)) setTrietProgressMember("cloze_correct", q.id, true);
  };

  const reset = (ids: readonly string[]) => {
    const drop = <T,>(rec: Record<string, T>) => Object.fromEntries(Object.entries(rec).filter(([k]) => !ids.includes(k)));
    setInputs(drop);
    setResults(drop);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <FilterRow label="Chương">
          <FilterChip
            selected={chapter === "all"}
            count={items.filter((q) => matches(q, "all", difficulty)).length}
            onClick={() => {
              setChapter("all");
              clearRandom();
            }}
          >
            Tất cả
          </FilterChip>
          {CHAPTERS.map((ch) => {
            const count = items.filter((q) => matches(q, ch, difficulty)).length;
            return (
              <FilterChip
                key={ch}
                selected={chapter === ch}
                count={count}
                disabled={count === 0 && chapter !== ch}
                onClick={() => {
                  setChapter(ch);
                  clearRandom();
                }}
              >
                {CHAPTER_LABEL[ch]}
              </FilterChip>
            );
          })}
        </FilterRow>
        <FilterRow label="Độ khó">
          <FilterChip
            selected={difficulty === "all"}
            count={items.filter((q) => matches(q, chapter, "all")).length}
            onClick={() => {
              setDifficulty("all");
              clearRandom();
            }}
          >
            Tất cả
          </FilterChip>
          {DIFFICULTIES.map((d) => {
            const count = items.filter((q) => matches(q, chapter, d)).length;
            return (
              <FilterChip
                key={d}
                selected={difficulty === d}
                count={count}
                disabled={count === 0 && difficulty !== d}
                onClick={() => {
                  setDifficulty(d);
                  clearRandom();
                }}
              >
                {DIFFICULTY[d].label}
              </FilterChip>
            );
          })}
        </FilterRow>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-line bg-paper px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-ink" aria-live="polite">
          {randomIds ? (
            <span className="font-semibold text-brand">Bộ {questions.length} câu ngẫu nhiên · </span>
          ) : (
            <span className="font-semibold">{questions.length} câu · </span>
          )}
          Đã kiểm tra <span className="tabular-nums">{checked.length}</span>, đúng hết{" "}
          <span className="font-semibold text-emerald-700 tabular-nums">{correct.length}</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={drawRandom}
            disabled={pool.length === 0}
            className={buttonClass(randomIds ? "secondary" : "primary", "sm")}
          >
            <Icon name="shuffle" className="size-3.5" />
            {randomIds ? "Đổi bộ khác" : `Random ${Math.min(RANDOM_COUNT, pool.length)} câu`}
          </button>
          {randomIds && (
            <button type="button" onClick={clearRandom} className={buttonClass("ghost", "sm")}>
              Xem theo bộ lọc
            </button>
          )}
          {checked.length > 0 && (
            <button
              type="button"
              onClick={() => reset(questions.map((q) => q.id))}
              className={buttonClass("ghost", "sm")}
            >
              <Icon name="rotate" className="size-3.5" />
              Làm lại tất cả
            </button>
          )}
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line px-6 py-12 text-center text-ink-soft">
          Không có câu nào khớp bộ lọc.
        </div>
      ) : (
        <ol className="space-y-3">
          {questions.map((q, n) => (
            <li key={q.id}>
              <ClozeCard
                question={q}
                number={n + 1}
                values={inputs[q.id] ?? []}
                result={results[q.id]}
                everCorrect={everCorrect.has(q.id)}
                onInput={(i, v) => setInput(q.id, i, v)}
                onCheck={() => check(q)}
                onReset={() => reset([q.id])}
              />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function ClozeCard({
  question,
  number,
  values,
  result,
  everCorrect,
  onInput,
  onCheck,
  onReset,
}: {
  question: ClozeItem;
  number: number;
  values: string[];
  result: boolean[] | undefined;
  everCorrect: boolean;
  onInput: (index: number, value: string) => void;
  onCheck: () => void;
  onReset: () => void;
}) {
  const segments = useMemo(() => splitCloze(question.prompt), [question.prompt]);
  const allCorrect = result?.every(Boolean) ?? false;
  const wrong = result ? result.filter((ok) => !ok).length : 0;
  const filled = values.filter((v) => v?.trim()).length;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onCheck();
      }}
      className={`rounded-2xl border bg-white px-4 py-4 sm:px-5 ${
        result ? (allCorrect ? "border-emerald-500/50" : "border-rose-400/50") : "border-line"
      }`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-sm font-bold text-ink tabular-nums">Câu {number}</span>
        <Badge tone="neutral">{CHAPTER_LABEL[question.chapter]}</Badge>
        <Badge tone={DIFFICULTY[question.difficulty].tone}>{DIFFICULTY[question.difficulty].label}</Badge>
        {everCorrect && !result && (
          <Badge tone="success" title="Bạn đã từng điền đúng hết câu này">
            <Icon name="check" className="size-3" /> Đã từng đúng
          </Badge>
        )}
      </div>

      <p className="mt-3 font-serif text-[15px] leading-[2.4] text-ink sm:text-base">
        {segments.map((seg, i) => {
          if (seg.kind === "text") return <span key={i}>{seg.text}</span>;
          const answer = question.answers[seg.index] ?? "";
          const ok = result?.[seg.index];
          return (
            <span key={i} className="inline-flex flex-wrap items-baseline gap-1 align-baseline">
              <input
                type="text"
                value={values[seg.index] ?? ""}
                onChange={(e) => onInput(seg.index, e.target.value)}
                aria-label={`Chỗ trống ${seg.index + 1}`}
                aria-invalid={ok === false ? true : undefined}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                style={{ width: `${Math.min(Math.max(answer.length, 6) + 3, 30)}ch` }}
                className={`h-8 max-w-full rounded-lg border px-2 font-sans text-sm font-semibold outline-none transition-colors focus:ring-2 ${
                  ok === undefined
                    ? "border-brand/30 bg-brand-soft/40 text-brand-strong focus:border-brand focus:ring-brand/20"
                    : ok
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 focus:ring-emerald-500/20"
                      : "border-rose-400 bg-rose-50 text-rose-800 focus:ring-rose-400/20"
                }`}
              />
              {ok === false && (
                <span className="rounded-md bg-emerald-50 px-1.5 font-sans text-sm font-semibold text-emerald-800 ring-1 ring-emerald-600/20 ring-inset">
                  <span className="sr-only">Đáp án đúng: </span>
                  {answer}
                </span>
              )}
            </span>
          );
        })}
      </p>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm" aria-live="polite">
          {result ? (
            allCorrect ? (
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <Icon name="check" /> Chính xác!
              </span>
            ) : (
              <span className="font-semibold text-rose-700">
                Sai {wrong}/{result.length} chỗ — đáp án đúng hiện bên cạnh ô sai.
              </span>
            )
          ) : (
            <span className="text-ink-soft">
              Đã điền {filled}/{question.answers.length} chỗ trống
            </span>
          )}
        </p>
        <div className="flex gap-2">
          {(result || filled > 0) && (
            <button type="button" onClick={onReset} className={buttonClass("ghost", "sm")}>
              Làm lại
            </button>
          )}
          <button type="submit" disabled={filled === 0} className={buttonClass("primary", "sm")}>
            Kiểm tra
          </button>
        </div>
      </div>
    </form>
  );
}
