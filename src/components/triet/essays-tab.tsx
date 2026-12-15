"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { TrietGradeResponse } from "@/app/api/triet/grade/route";
import { Badge, Icon, Skeleton, buttonClass } from "@/components/ui";
import { formatDateTime } from "@/lib/exam/format";
import {
  ESSAY_LAST_PROBLEM_KEY,
  ESSAY_TIMER_HIDDEN_KEY,
  ESSAY_WORDS,
  clearEssayDraft,
  countWords,
  essayLengthLevel,
  loadEssayDraft,
  loadEssayResult,
  readStorage,
  saveEssayDraft,
  saveEssayResult,
  writeStorage,
  type StoredEssayResult,
} from "@/lib/triet-essay";
import { isEssayPassed, recentEssayAttempts, recordTrietEssayAttempt } from "@/lib/triet-progress";
import { TRIET_ESSAY_PASS_PERCENT, type TrietChapter, type TrietGradeResult } from "@/types/triet";
import { CHAPTER_LABEL, FilterChip } from "./controls";
import { ANTI_CHEAT_REASON, EssayResult, formatPercent, formatScore8, scoreTone } from "./essay-result";
import { ExamTimer } from "./exam-timer";
import { useTrietProgressState } from "./use-triet-progress";

/** Dữ liệu một vấn đề gửi xuống client (không có `evaluation_hint`, `keywords`). */
export interface EssayProblemView {
  id: string;
  number: number;
  chapter: TrietChapter;
  chapter_name: string;
  title: string;
  prompts: { statement: string; question: string }[];
  rubric: { id: string; name: string; weight: number }[];
  model_outline: string;
  sample_essay: string;
}

const noopSubscribe = () => () => {};

/** `false` khi render ở server / lần hydrate đầu, `true` sau đó. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Tab 3: chọn đề, viết bài có đồng hồ 75 phút, nộp chấm AI và xem kết quả.
 * Toàn bộ trạng thái (bản nháp, kết quả, tiến độ) nằm trong localStorage nên
 * chỉ dựng phần làm bài sau khi hydrate.
 */
export function EssaysTab({ problems, durationMinutes }: { problems: readonly EssayProblemView[]; durationMinutes: number }) {
  const hydrated = useHydrated();
  if (!hydrated) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-24" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => (
            <Skeleton key={p.id} className="h-20" />
          ))}
        </div>
      </div>
    );
  }
  return <EssayWorkspace problems={problems} durationMinutes={durationMinutes} />;
}

interface Selection {
  problemId: string | null;
  promptIndex: number;
  text: string;
  savedAt: string | null;
  stored: StoredEssayResult | null;
}

function loadSelection(problems: readonly EssayProblemView[], problemId: string | null, promptIndex?: number): Selection {
  const problem = problems.find((p) => p.id === problemId);
  if (!problem) return { problemId: null, promptIndex: 0, text: "", savedAt: null, stored: null };
  const draft = loadEssayDraft(problem.id);
  const index = promptIndex ?? draft?.promptIndex ?? 0;
  return {
    problemId: problem.id,
    promptIndex: Math.min(Math.max(0, index), problem.prompts.length - 1),
    text: draft?.text ?? "",
    savedAt: draft?.text ? draft.savedAt || null : null,
    stored: loadEssayResult(problem.id),
  };
}

const randomInt = (n: number) => Math.floor(Math.random() * n);

function EssayWorkspace({ problems, durationMinutes }: { problems: readonly EssayProblemView[]; durationMinutes: number }) {
  const [sel, setSel] = useState<Selection>(() => loadSelection(problems, readStorage(ESSAY_LAST_PROBLEM_KEY)));
  const [timerHidden, setTimerHidden] = useState(() => readStorage(ESSAY_TIMER_HIDDEN_KEY) === "1");
  const [grading, setGrading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  /** Cho xem dàn ý / bài mẫu trước khi chấm. */
  const [peek, setPeek] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const examRef = useRef<HTMLDivElement>(null);
  const scrollToResult = useRef(false);

  const progress = useTrietProgressState();
  const problem = problems.find((p) => p.id === sel.problemId) ?? null;
  const prompt = problem?.prompts[sel.promptIndex] ?? null;
  const words = countWords(sel.text);
  const lengthLevel = essayLengthLevel(words);
  const graded = sel.stored !== null;

  const passedCount = problems.filter((p) => isEssayPassed(progress?.essays[p.id])).length;
  const attemptedCount = problems.filter((p) => (progress?.essays[p.id]?.attempts ?? 0) > 0).length;
  const history = useMemo(() => (progress ? recentEssayAttempts(progress, 8) : []), [progress]);
  const problemById = useMemo(() => new Map(problems.map((p) => [p.id, p])), [problems]);
  const rubricNames = useMemo(
    () => Object.fromEntries((problem?.rubric ?? []).map((r) => [r.id, r.name])),
    [problem],
  );

  // Hủy yêu cầu chấm đang chạy khi rời trang.
  useEffect(() => () => abortRef.current?.abort(), []);

  // Đếm giây trong lúc chờ chấm.
  useEffect(() => {
    if (!grading) return;
    const startedAt = Date.now();
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [grading]);

  // Cuộn tới kết quả ngay sau khi chấm xong.
  useEffect(() => {
    if (sel.stored && scrollToResult.current) {
      scrollToResult.current = false;
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [sel.stored]);

  const selectProblem = (problemId: string, promptIndex?: number) => {
    if (grading) return;
    writeStorage(ESSAY_LAST_PROBLEM_KEY, problemId);
    const next = loadSelection(problems, problemId, promptIndex);
    setSel(next);
    setError(null);
    setPeek(false);
    if (promptIndex !== undefined && next.problemId) {
      saveEssayDraft(next.problemId, { text: next.text, promptIndex: next.promptIndex, savedAt: new Date().toISOString() });
    }
    requestAnimationFrame(() => examRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const drawRandom = () => {
    if (grading || problems.length === 0) return;
    let p = problems[randomInt(problems.length)];
    let i = randomInt(p.prompts.length);
    // Tránh bốc trùng đúng đề đang làm.
    if (problems.length > 1 && p.id === sel.problemId && i === sel.promptIndex) {
      p = problems[(problems.indexOf(p) + 1 + randomInt(problems.length - 1)) % problems.length];
      i = randomInt(p.prompts.length);
    }
    selectProblem(p.id, i);
  };

  const updateDraft = (patch: Partial<Pick<Selection, "text" | "promptIndex">>) => {
    if (!sel.problemId) return;
    const savedAt = new Date().toISOString();
    const next = { ...sel, ...patch, savedAt };
    setSel(next);
    saveEssayDraft(sel.problemId, { text: next.text, promptIndex: next.promptIndex, savedAt });
  };

  const clearDraft = () => {
    if (!sel.problemId || grading || !sel.text) return;
    if (!window.confirm("Xóa toàn bộ bài đang viết của vấn đề này? Không thể hoàn tác.")) return;
    clearEssayDraft(sel.problemId);
    setSel({ ...sel, text: "", savedAt: null });
  };

  const changeTimerHidden = (hidden: boolean) => {
    setTimerHidden(hidden);
    writeStorage(ESSAY_TIMER_HIDDEN_KEY, hidden ? "1" : null);
  };

  const submit = async () => {
    if (!problem || !prompt || grading) return;
    if (words === 0) {
      setError("Bạn chưa viết gì. Hãy viết bài luận vào khung soạn bài trước khi nộp.");
      return;
    }
    const promptIndex = sel.promptIndex;
    const controller = new AbortController();
    abortRef.current?.abort();
    abortRef.current = controller;
    setGrading(true);
    setElapsed(0);
    setError(null);
    try {
      const res = await fetch("/api/triet/grade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ problemId: problem.id, statement: prompt.statement, studentAnswer: sel.text }),
        signal: controller.signal,
      });
      const data = (await res.json().catch(() => null)) as Partial<TrietGradeResponse> & { error?: string } | null;
      if (!res.ok || !data?.result) {
        setError(data?.error ?? `Chấm bài không thành công (mã lỗi ${res.status}). Vui lòng thử lại.`);
        return;
      }
      const result: TrietGradeResult = data.result;
      const stored: StoredEssayResult = {
        result,
        promptIndex,
        words: data.meta?.words ?? words,
        gradedAt: new Date().toISOString(),
      };
      saveEssayResult(problem.id, stored);
      recordTrietEssayAttempt(problem.id, result, promptIndex, stored.gradedAt);
      if (data.meta?.remainingToday != null) setRemainingToday(data.meta.remainingToday);
      scrollToResult.current = true;
      setSel((s) => (s.problemId === problem.id ? { ...s, stored } : s));
    } catch (e) {
      if (controller.signal.aborted) return;
      console.error(e);
      setError("Không kết nối được máy chủ chấm bài. Kiểm tra mạng rồi thử lại.");
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setGrading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sẵn sàng đi thi */}
      <ReadinessCard passed={passedCount} attempted={attemptedCount} total={problems.length} />

      {/* Chọn đề */}
      <section aria-labelledby="essay-pick-heading">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 id="essay-pick-heading" className="text-xs font-bold tracking-wide text-ink-soft uppercase">
            Chọn vấn đề
          </h3>
          <button type="button" onClick={drawRandom} disabled={grading} className={buttonClass("primary", "sm")}>
            <Icon name="shuffle" className="size-4" /> Bốc ngẫu nhiên 1 đề
          </button>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {problems.map((p) => {
            const entry = progress?.essays[p.id];
            const passed = isEssayPassed(entry);
            const selected = p.id === sel.problemId;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => selectProblem(p.id)}
                  disabled={grading && !selected}
                  aria-pressed={selected}
                  className={`flex h-full w-full gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    selected ? "border-brand bg-brand-soft/60 ring-1 ring-brand" : "border-line bg-white hover:border-brand/40"
                  }`}
                >
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg font-serif text-sm font-semibold ${
                      passed ? "bg-emerald-100 text-emerald-700" : "bg-brand-soft text-brand"
                    }`}
                  >
                    {passed ? <Icon name="check" className="size-4" /> : p.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-ink-soft">
                      Vấn đề {p.number} · {CHAPTER_LABEL[p.chapter]}
                    </span>
                    <span className="mt-0.5 block text-sm leading-snug font-semibold text-ink">{p.title}</span>
                    {entry && entry.attempts > 0 ? (
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <Badge tone={passed ? "success" : "neutral"}>
                          Cao nhất {formatScore8(entry.best_score)}/8 · {formatPercent(entry.best_percent)}
                        </Badge>
                        <span className="text-xs text-ink-soft">{entry.attempts} lần chấm</span>
                      </span>
                    ) : (
                      <span className="mt-1.5 block text-xs text-ink-soft/80">Chưa viết</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {problem && prompt ? (
        <div ref={examRef} className="scroll-mt-28 space-y-5">
          {/* Đề thi */}
          <section aria-labelledby="essay-exam-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id="essay-exam-heading" className="text-xs font-bold tracking-wide text-ink-soft uppercase">
                Đề thi · Vấn đề {problem.number}: {problem.title}
              </h3>
              <div role="group" aria-label="Chọn luận điểm" className="flex flex-wrap gap-1.5">
                {problem.prompts.map((_, i) => (
                  <FilterChip
                    key={i}
                    selected={i === sel.promptIndex}
                    onClick={() => {
                      updateDraft({ promptIndex: i });
                      setError(null);
                    }}
                    disabled={grading}
                  >
                    Luận điểm {i + 1}
                  </FilterChip>
                ))}
              </div>
            </div>

            <article className="rounded-2xl border border-line bg-paper px-5 py-5 sm:px-7">
              <p className="text-xs font-bold tracking-wide text-ink-soft uppercase">
                Phần 2 (8 điểm) · Tự luận đề đóng, không sử dụng tài liệu
              </p>
              <p className="mt-3 font-serif text-lg leading-relaxed text-ink">
                <span className="font-semibold">Luận điểm:</span> “{prompt.statement}”
              </p>
              <p className="mt-3 leading-relaxed text-ink">{prompt.question}</p>
            </article>

            <ExamTimer minutes={durationMinutes} hidden={timerHidden} onHiddenChange={changeTimerHidden} />
          </section>

          {/* Soạn bài */}
          <section aria-labelledby="essay-editor-heading">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <label htmlFor="essay-answer" id="essay-editor-heading" className="text-xs font-bold tracking-wide text-ink-soft uppercase">
                Bài làm
              </label>
              <span className="text-xs text-ink-soft" aria-live="polite">
                {sel.savedAt ? `Đã lưu nháp lúc ${formatDateTime(sel.savedAt)}` : "Bản nháp tự lưu trên trình duyệt này"}
              </span>
            </div>
            <textarea
              id="essay-answer"
              value={sel.text}
              onChange={(e) => updateDraft({ text: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void submit();
                }
              }}
              readOnly={grading}
              spellCheck={false}
              placeholder={`Mở bài → Khái niệm, kết cấu → Nội dung / quan hệ biện chứng → Ý nghĩa phương pháp luận → Vận dụng đánh giá luận điểm…`}
              className="block min-h-[28rem] w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-[15px] leading-7 text-ink shadow-inner outline-none placeholder:text-ink-soft/60 focus:border-brand focus:ring-2 focus:ring-brand/20 read-only:bg-paper"
            />
            <WordCounter words={words} level={lengthLevel} />

            {error && (
              <div role="alert" className="mt-3 flex gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                <Icon name="alert" className="mt-0.5 size-4 text-rose-600" />
                <p>{error}</p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void submit()}
                disabled={grading || words === 0}
                aria-busy={grading}
                className={buttonClass("primary", "lg")}
              >
                {grading ? (
                  <>
                    <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
                    Đang chấm… {elapsed}s
                  </>
                ) : (
                  <>
                    <Icon name="send" className="size-4" /> Nộp bài &amp; Chấm AI
                  </>
                )}
              </button>
              <button type="button" onClick={clearDraft} disabled={grading || !sel.text} className={buttonClass("ghost", "md")}>
                <Icon name="trash" className="size-4" /> Xóa bài
              </button>
              <span className="text-xs text-ink-soft">
                {grading
                  ? "AI đang đọc và chấm theo thang điểm, thường mất 15–60 giây. Đừng đóng trang."
                  : remainingToday !== null
                    ? `Còn ${remainingToday} lượt chấm hôm nay · Ctrl + Enter để nộp`
                    : "Ctrl + Enter để nộp · tối đa 10 lượt chấm mỗi ngày"}
              </span>
            </div>
          </section>

          {/* Kết quả */}
          <div ref={resultRef} className="scroll-mt-28">
            {grading ? (
              <div className="flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand-soft/50 px-5 py-6 text-sm text-ink" role="status">
                <span className="size-6 animate-spin rounded-full border-[3px] border-brand/25 border-t-brand" aria-hidden />
                <div>
                  <p className="font-semibold">Đang chấm bài của bạn… ({elapsed}s)</p>
                  <p className="text-ink-soft">Bài được đối chiếu từng mục trong thang chấm của Vấn đề {problem.number}.</p>
                </div>
              </div>
            ) : sel.stored ? (
              <EssayResult
                result={sel.stored.result}
                rubricNames={rubricNames}
                gradedAt={sel.stored.gradedAt}
                words={sel.stored.words}
                promptNote={
                  sel.stored.promptIndex !== sel.promptIndex
                    ? `Kết quả này là của lần chấm với Luận điểm ${sel.stored.promptIndex + 1}.`
                    : undefined
                }
              />
            ) : null}
          </div>

          {/* Dàn ý & bài mẫu */}
          <section aria-label="Tài liệu tham khảo sau khi chấm" className="space-y-2">
            {!graded && !peek && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-line bg-paper px-4 py-3 text-sm text-ink-soft">
                <span className="flex items-center gap-2">
                  <Icon name="lock" className="size-4 text-brand" />
                  Dàn ý chuẩn và bài luận mẫu mở khóa sau khi bạn nộp bài chấm — tự viết trước sẽ nhớ lâu hơn.
                </span>
                <button type="button" onClick={() => setPeek(true)} className="text-xs font-semibold text-brand hover:underline">
                  Vẫn xem trước
                </button>
              </div>
            )}
            <Reveal title="Xem dàn ý chuẩn" locked={!graded && !peek}>
              <div className="space-y-1.5 text-sm leading-relaxed text-ink">
                {problem.model_outline.split("\n").filter(Boolean).map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </Reveal>
            <Reveal title="Xem bài luận mẫu" locked={!graded && !peek}>
              <div className="space-y-3 font-serif text-[15px] leading-7 text-ink">
                {problem.sample_essay.split(/\n{2,}/).filter(Boolean).map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
              </div>
            </Reveal>
          </section>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-line bg-paper px-5 py-8 text-center text-sm text-ink-soft">
          Chọn một vấn đề ở trên hoặc bấm <span className="font-semibold text-ink">Bốc ngẫu nhiên 1 đề</span> để bắt đầu luyện viết.
        </div>
      )}

      {/* Lịch sử chấm */}
      {history.length > 0 && (
        <section aria-labelledby="essay-history-heading">
          <h3 id="essay-history-heading" className="mb-3 text-xs font-bold tracking-wide text-ink-soft uppercase">
            Các lần chấm gần nhất
          </h3>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
            {history.map((a) => {
              const p = problemById.get(a.problemId);
              const tone = scoreTone(a.percent);
              return (
                <li key={`${a.problemId}-${a.at}`}>
                  <button
                    type="button"
                    onClick={() => p && selectProblem(p.id, a.prompt_index)}
                    disabled={!p || grading}
                    className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-left text-sm hover:bg-paper disabled:cursor-not-allowed"
                  >
                    <span className={`w-20 shrink-0 font-semibold tabular-nums ${tone.text}`}>
                      {formatScore8(a.score)}/8
                    </span>
                    <span className="min-w-0 flex-1 truncate text-ink">
                      {p ? `Vấn đề ${p.number}: ${p.title}` : a.problemId}
                      <span className="text-ink-soft"> · Luận điểm {a.prompt_index + 1}</span>
                    </span>
                    {a.anti_cheat_flag !== "none" && <Badge tone="danger">{ANTI_CHEAT_REASON[a.anti_cheat_flag].title}</Badge>}
                    <span className="shrink-0 text-xs text-ink-soft tabular-nums">
                      {formatPercent(a.percent)} · {formatDateTime(a.at)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function ReadinessCard({ passed, attempted, total }: { passed: number; attempted: number; total: number }) {
  const ratio = total > 0 ? passed / total : 0;
  return (
    <div className="rounded-2xl border border-line bg-paper px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-ink">
          Sẵn sàng đi thi Phần 2:{" "}
          <span className="font-serif text-xl text-brand-strong tabular-nums">
            {passed}/{total}
          </span>{" "}
          vấn đề đạt ≥ {TRIET_ESSAY_PASS_PERCENT}%
        </p>
        <p className="text-xs text-ink-soft">
          Đã viết {attempted}/{total} vấn đề
        </p>
      </div>
      <div
        role="progressbar"
        aria-label="Số vấn đề đã hoàn thành"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={passed}
        className="mt-2 h-2.5 overflow-hidden rounded-full bg-paper-deep"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${passed === total ? "bg-emerald-500" : "bg-brand"}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}

function WordCounter({ words, level }: { words: number; level: ReturnType<typeof essayLengthLevel> }) {
  const { min, recommendedMin, recommendedMax } = ESSAY_WORDS;
  const message: Record<typeof level, { text: string; className: string }> = {
    too_short: {
      text: `Dưới ${min} từ sẽ bị gắn cờ "quá ngắn". Khuyến nghị ${recommendedMin}–${recommendedMax} từ.`,
      className: "border-amber-300 bg-amber-50 text-amber-800",
    },
    short: {
      text: `Còn ngắn — khuyến nghị ${recommendedMin}–${recommendedMax} từ để trình bày đủ các ý.`,
      className: "border-line bg-paper text-ink-soft",
    },
    good: {
      text: `Đạt độ dài khuyến nghị (${recommendedMin}–${recommendedMax} từ).`,
      className: "border-emerald-300 bg-emerald-50 text-emerald-800",
    },
    long: {
      text: `Dài hơn khuyến nghị ${recommendedMax} từ — cân nhắc thời gian làm bài.`,
      className: "border-sky-300 bg-sky-50 text-sky-800",
    },
  };
  const m = message[level];
  const ratio = Math.min(1, words / recommendedMax);
  return (
    <div className={`mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-xs ${m.className}`}>
      <span className="font-bold tabular-nums" aria-live="polite">
        {words.toLocaleString("vi-VN")} từ
      </span>
      <span className="min-w-0 flex-1">{m.text}</span>
      <span className="relative h-1.5 w-28 overflow-hidden rounded-full bg-black/10" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-current opacity-60" style={{ width: `${ratio * 100}%` }} />
        <span
          className="absolute inset-y-0 w-px bg-black/30"
          style={{ left: `${(recommendedMin / recommendedMax) * 100}%` }}
        />
      </span>
    </div>
  );
}

function Reveal({ title, locked, children }: { title: string; locked: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const expanded = open && !locked;
  return (
    <div className="rounded-xl border border-line bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={locked}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:text-ink-soft"
      >
        <span className="flex items-center gap-2">
          <Icon name={locked ? "lock" : "book"} className="size-4 text-brand" />
          {title}
        </span>
        <Icon name="chevronRight" className={`size-4 text-ink-soft transition-transform ${expanded ? "rotate-90" : ""}`} />
      </button>
      {expanded && <div className="border-t border-line px-4 py-4">{children}</div>}
    </div>
  );
}
