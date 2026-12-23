"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { saveAnswersAction, submitExamAction } from "@/app/exam/actions";
import { MathText } from "@/components/math-text";
import { Badge, Icon, buttonClass } from "@/components/ui";
import { answerState, responseFor } from "@/lib/exam/answer-state";
import { formatScore, scoringLabel } from "@/lib/exam/format";
import { maxPointsFor } from "@/lib/grading/grade";
import type { ExamSession } from "@/lib/types/exam";
import type { AnswerSheet, PublicQuestion, QuestionResponse } from "@/lib/types/question";
import { AnswerInput } from "./answer-inputs";
import { Countdown, useRemainingMs } from "./countdown";
import { QuestionNavigator, type NavSection } from "./question-navigator";
import { ReportButton } from "./report-button";

type SaveState = "saved" | "pending" | "saving" | "error" | "closed";

const SAVE_DEBOUNCE_MS = 1200;

const TYPE_LABEL: Record<PublicQuestion["type"], string> = {
  mcq: "Trắc nghiệm",
  true_false: "Đúng / Sai",
  short_answer: "Trả lời ngắn",
};

interface Slot {
  question: PublicQuestion;
  sectionKey: string;
  sectionTitle: string;
  number: number;
  index: number;
}

function storageKey(attemptId: string) {
  return `exam:${attemptId}`;
}

export function ExamRoom({ session, initialRemainingMs }: { session: ExamSession; initialRemainingMs: number }) {
  const { attemptId } = session;
  const router = useRouter();
  const totalMs = new Date(session.expiresAt).getTime() - new Date(session.startedAt).getTime();
  const remainingMs = useRemainingMs(session.expiresAt, session.serverNow, initialRemainingMs);

  // ---- Bố cục: danh sách câu theo Phần ------------------------------------
  const slots = useMemo<Slot[]>(() => {
    const byId = new Map(session.questions.map((q) => [q.id, q]));
    const out: Slot[] = [];
    for (const section of session.sections) {
      section.questionIds.forEach((id, i) => {
        const question = byId.get(id);
        if (question) {
          out.push({ question, sectionKey: section.key, sectionTitle: section.title, number: i + 1, index: out.length });
        }
      });
    }
    return out;
  }, [session.questions, session.sections]);

  // ---- Trạng thái bài làm ---------------------------------------------------
  const [answers, setAnswers] = useState<AnswerSheet>(session.answers);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [current, setCurrent] = useState(0);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();

  const answersRef = useRef(answers);
  const saveTimer = useRef<number | undefined>(undefined);
  const submittedRef = useRef(false);
  const submitDialog = useRef<HTMLDialogElement>(null);
  const navDialog = useRef<HTMLDialogElement>(null);

  // Khôi phục bản lưu tạm trên máy (phòng khi mất mạng lúc tự lưu).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey(attemptId));
      if (!raw) return;
      const backup = JSON.parse(raw) as { answers?: AnswerSheet; flagged?: string[] };
      // eslint-disable-next-line react-hooks/set-state-in-effect -- đồng bộ một lần từ localStorage sau khi mount
      if (backup.flagged) setFlagged(backup.flagged);
      if (backup.answers && Object.keys(backup.answers).length > Object.keys(session.answers).length) {
        answersRef.current = { ...session.answers, ...backup.answers };
        setAnswers(answersRef.current);
        setSaveState("pending");
      }
    } catch {
      // bản lưu hỏng: bỏ qua
    }
  }, [attemptId, session.answers]);

  const persistLocal = useCallback(
    (nextAnswers: AnswerSheet, nextFlagged: string[]) => {
      try {
        window.localStorage.setItem(storageKey(attemptId), JSON.stringify({ answers: nextAnswers, flagged: nextFlagged }));
      } catch {
        // hết dung lượng / chế độ ẩn danh
      }
    },
    [attemptId],
  );

  const flushSave = useCallback(async () => {
    window.clearTimeout(saveTimer.current);
    if (submittedRef.current) return;
    setSaveState("saving");
    try {
      const res = await saveAnswersAction(attemptId, answersRef.current);
      if (res.ok) setSaveState("saved");
      else setSaveState(res.reason === "closed" ? "closed" : "error");
    } catch {
      setSaveState("error");
    }
  }, [attemptId]);

  const updateAnswer = (questionId: string, response: QuestionResponse) => {
    const next = { ...answersRef.current, [questionId]: response };
    answersRef.current = next;
    setAnswers(next);
    persistLocal(next, flagged);
    setSaveState("pending");
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(flushSave, SAVE_DEBOUNCE_MS);
  };

  const toggleFlag = (questionId: string) => {
    const next = flagged.includes(questionId) ? flagged.filter((id) => id !== questionId) : [...flagged, questionId];
    setFlagged(next);
    persistLocal(answersRef.current, next);
  };

  // Thử lưu lại định kỳ nếu lần trước lỗi.
  useEffect(() => {
    if (saveState !== "error") return;
    const id = window.setTimeout(flushSave, 8000);
    return () => window.clearTimeout(id);
  }, [saveState, flushSave]);

  // Bài đã bị khóa ở server (hết giờ / nộp ở tab khác) → sang trang kết quả.
  useEffect(() => {
    if (saveState !== "closed") return;
    const id = window.setTimeout(() => router.replace(`/exam/${attemptId}/review`), 2500);
    return () => window.clearTimeout(id);
  }, [saveState, router, attemptId]);

  // Cảnh báo khi rời trang lúc còn thay đổi chưa lưu.
  useEffect(() => {
    if (saveState === "saved" || saveState === "closed") return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [saveState]);

  // ---- Nộp bài ----------------------------------------------------------------
  const submit = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    window.clearTimeout(saveTimer.current);
    setSubmitError(null);
    startSubmit(async () => {
      try {
        const res = await submitExamAction(attemptId, answersRef.current);
        if (res.ok) {
          window.localStorage.removeItem(storageKey(attemptId));
          router.replace(res.redirectTo);
          return;
        }
        submittedRef.current = false;
        setSubmitError(res.error);
      } catch {
        submittedRef.current = false;
        setSubmitError("Không nộp được bài. Kiểm tra kết nối rồi thử lại.");
      }
    });
  }, [attemptId, router]);

  // Hết giờ → tự nộp.
  useEffect(() => {
    if (remainingMs <= 0) submit();
  }, [remainingMs, submit]);

  // ---- Điều hướng ---------------------------------------------------------
  const goTo = useCallback(
    (index: number) => {
      setCurrent(Math.max(0, Math.min(slots.length - 1, index)));
      navDialog.current?.close();
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [slots.length],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, dialog[open]") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") goTo(current + 1);
      if (e.key === "ArrowLeft") goTo(current - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [current, goTo]);

  const navSections = useMemo<NavSection[]>(
    () =>
      session.sections
        .map((section) => ({
          key: section.key,
          title: section.title,
          items: slots
            .filter((s) => s.sectionKey === section.key)
            .map((s) => ({
              id: s.question.id,
              number: s.number,
              state: answerState(s.question, answers[s.question.id]),
              flagged: flagged.includes(s.question.id),
            })),
        }))
        .filter((s) => s.items.length > 0),
    [session.sections, slots, answers, flagged],
  );

  const stats = useMemo(() => {
    const items = navSections.flatMap((s) => s.items);
    return {
      total: items.length,
      done: items.filter((i) => i.state === "complete").length,
      partial: items.filter((i) => i.state === "partial").length,
      flagged: items.filter((i) => i.flagged).length,
      bySection: navSections.map((s) => ({
        key: s.key,
        title: s.title,
        total: s.items.length,
        missing: s.items.filter((i) => i.state !== "complete").map((i) => i.number),
      })),
    };
  }, [navSections]);

  if (slots.length === 0) {
    return <p className="p-10 text-center text-ink-soft">Bài thi không có câu hỏi.</p>;
  }

  const slot = slots[Math.min(current, slots.length - 1)];
  const section = session.sections.find((s) => s.key === slot.sectionKey);
  const question = slot.question;
  const response = responseFor(question, answers[question.id]);
  const isFlagged = flagged.includes(question.id);
  const locked = submitting || saveState === "closed" || remainingMs <= 0;
  const questionLabel = `Phần ${slot.sectionKey} · Câu ${slot.number}`;
  const selectById = (id: string) => goTo(slots.findIndex((s) => s.question.id === id));

  const saveLabel: Record<SaveState, { text: string; cls: string }> = {
    saved: { text: "Đã lưu", cls: "text-emerald-700" },
    pending: { text: "Chưa lưu…", cls: "text-ink-soft" },
    saving: { text: "Đang lưu…", cls: "text-ink-soft" },
    error: { text: "Lưu thất bại — đã giữ tạm trên máy", cls: "text-rose-700" },
    closed: { text: "Bài đã khóa", cls: "text-rose-700" },
  };

  const navigator = (
    <QuestionNavigator sections={navSections} currentId={question.id} onSelect={selectById} mode="exam" />
  );

  return (
    <div className="flex min-h-screen flex-col">
      {/* ---- Thanh trên cùng ---- */}
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold tracking-wide text-ink-soft" title={session.examLabel ?? undefined}>
              <span className="uppercase">Phòng thi</span>
              {session.examLabel && <span className="text-brand normal-case"> · {session.examLabel}</span>}
            </p>
            <p className="truncate font-semibold">
              {session.subject.name}
              {session.labels.map((label) => (
                <Badge key={label} tone="brand" className="ml-2 align-middle">
                  {label}
                </Badge>
              ))}
              {session.isPreview && (
                <Badge tone="warning" className="ml-2 align-middle">
                  Xem trước
                </Badge>
              )}
            </p>
          </div>
          <Countdown remainingMs={remainingMs} totalMs={totalMs} />
          <div className="flex flex-1 items-center justify-end gap-3">
            <span className={`hidden text-xs font-medium md:inline ${saveLabel[saveState].cls}`} aria-live="polite">
              {saveLabel[saveState].text}
            </span>
            <button
              type="button"
              disabled={submitting}
              onClick={() => submitDialog.current?.showModal()}
              className={buttonClass("primary", "md")}
            >
              {submitting ? "Đang nộp…" : "Nộp bài"}
            </button>
          </div>
        </div>
      </header>

      {saveState === "closed" && (
        <div role="alert" className="bg-rose-600 px-4 py-2 text-center text-sm font-medium text-white">
          Bài thi đã hết giờ hoặc đã được nộp. Đang chuyển sang trang kết quả…{" "}
          <Link href={`/exam/${attemptId}/review`} className="underline">
            Xem kết quả
          </Link>
        </div>
      )}
      {submitError && (
        <div role="alert" className="bg-rose-50 px-4 py-2 text-center text-sm text-rose-800">
          {submitError}
        </div>
      )}

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-6 px-4 pt-6 pb-28 lg:grid-cols-[minmax(0,1fr)_300px] lg:pb-12">
        {/* ---- Câu hỏi hiện tại ---- */}
        <main>
          {navSections.length > 1 && (
            <div role="group" aria-label="Các phần của đề" className="mb-4 grid grid-cols-3 gap-2">
              {navSections.map((s) => {
                const scoring = session.sections.find((x) => x.key === s.key)?.scoring;
                const active = s.key === slot.sectionKey;
                return (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => selectById(s.items[0].id)}
                    aria-current={active ? "true" : undefined}
                    className={`rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                      active ? "border-brand bg-brand-soft" : "border-line bg-white hover:border-brand/40"
                    }`}
                  >
                    <span className="block text-sm font-bold text-ink">
                      Phần {s.key}
                      {scoring && (
                        <span className="font-normal text-ink-soft"> · {formatScore(s.items.length * maxPointsFor(scoring))} đ</span>
                      )}
                    </span>
                    <span className="block text-xs text-ink-soft tabular-nums">
                      Xong {s.items.filter((i) => i.state === "complete").length}/{s.items.length} câu
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <p className="mb-3 text-sm text-ink-soft">
            <span className="font-semibold text-ink">Phần {slot.sectionKey}.</span> {slot.sectionTitle}
            {section && ` (${scoringLabel(section.scoring)})`}
          </p>

          <article
            key={question.id}
            aria-labelledby={`q-${question.id}`}
            className="paper-margin rounded-2xl border border-line bg-white py-6 pr-5 pl-12 shadow-[0_1px_0_rgb(0_0_0/0.03)] sm:pr-7"
          >
            <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h2 id={`q-${question.id}`} className="text-sm font-bold tracking-wide text-margin uppercase">
                {questionLabel}
              </h2>
              <Badge>{TYPE_LABEL[question.type]}</Badge>
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleFlag(question.id)}
                  aria-pressed={isFlagged}
                  className={buttonClass("ghost", "sm", isFlagged ? "bg-amber-50 text-amber-800 hover:bg-amber-100" : "")}
                >
                  <Icon name="flag" />
                  {isFlagged ? "Đã đánh dấu" : "Đánh dấu"}
                </button>
                <ReportButton questionId={question.id} attemptId={attemptId} label={questionLabel} response={response} />
              </div>
            </header>

            <MathText block text={question.stem} className="mt-4 font-serif text-[17px] leading-relaxed text-ink" />

            <div className="mt-6">
              <AnswerInput
                question={question}
                response={response}
                disabled={locked}
                onChange={(r) => updateAnswer(question.id, r)}
              />
            </div>
          </article>

          <div className="mt-5 hidden items-center justify-between lg:flex">
            <button
              type="button"
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              className={buttonClass("secondary")}
            >
              <Icon name="chevronLeft" /> Câu trước
            </button>
            <span className="text-xs text-ink-soft">Mẹo: dùng phím ← → để chuyển câu</span>
            <button
              type="button"
              onClick={() => goTo(current + 1)}
              disabled={current === slots.length - 1}
              className={buttonClass("secondary")}
            >
              Câu sau <Icon name="chevronRight" />
            </button>
          </div>
        </main>

        {/* ---- Thanh điều hướng (desktop) ---- */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 space-y-4 rounded-2xl border border-line bg-white p-5">
            <div>
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-bold">Tiến độ</p>
                <p className="text-sm tabular-nums text-ink-soft">
                  <span className="font-semibold text-ink">{stats.done}</span>/{stats.total} câu
                </p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep">
                <div
                  className="h-full rounded-full bg-brand transition-[width]"
                  style={{ width: `${(stats.done / stats.total) * 100}%` }}
                />
              </div>
            </div>
            {navigator}
          </div>
        </aside>
      </div>

      {/* ---- Thanh dưới (mobile) ---- */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            className={buttonClass("secondary", "md", "px-3")}
            aria-label="Câu trước"
          >
            <Icon name="chevronLeft" />
          </button>
          <button
            type="button"
            onClick={() => navDialog.current?.showModal()}
            className={buttonClass("secondary", "md", "flex-1")}
          >
            <Icon name="grid" /> {questionLabel}
            <span className="font-normal text-ink-soft">
              · {stats.done}/{stats.total}
            </span>
          </button>
          <button
            type="button"
            onClick={() => goTo(current + 1)}
            disabled={current === slots.length - 1}
            className={buttonClass("secondary", "md", "px-3")}
            aria-label="Câu sau"
          >
            <Icon name="chevronRight" />
          </button>
        </div>
      </div>

      <dialog
        ref={navDialog}
        aria-label="Danh sách câu hỏi"
        className="mx-auto mt-auto mb-0 w-full max-w-xl rounded-t-3xl border border-line bg-white p-5 text-ink shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <p className="font-bold">Danh sách câu hỏi</p>
          <button
            type="button"
            onClick={() => navDialog.current?.close()}
            className="flex size-8 items-center justify-center rounded-lg text-ink-soft hover:bg-paper"
            aria-label="Đóng"
          >
            <Icon name="x" />
          </button>
        </div>
        {navigator}
      </dialog>

      {/* ---- Xác nhận nộp bài ---- */}
      <dialog
        ref={submitDialog}
        aria-labelledby="submit-title"
        className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-6 text-ink shadow-2xl"
      >
        <h2 id="submit-title" className="text-lg font-bold">
          Nộp bài?
        </h2>
        <p className="mt-1 text-sm text-ink-soft">
          Bạn đã làm <strong className="text-ink">{stats.done}</strong>/{stats.total} câu
          {stats.partial > 0 && `, ${stats.partial} câu làm dở`}
          {stats.flagged > 0 && `, ${stats.flagged} câu đánh dấu xem lại`}. Sau khi nộp sẽ không sửa được nữa.
        </p>
        <ul className="mt-4 space-y-2 rounded-xl bg-paper p-4 text-sm">
          {stats.bySection.map((s) => (
            <li key={s.key} className="flex items-start justify-between gap-3">
              <span className="font-semibold">Phần {s.key}</span>
              <span className={`text-right ${s.missing.length ? "text-amber-800" : "text-emerald-700"}`}>
                {s.missing.length === 0
                  ? "Đã làm đủ"
                  : `Chưa xong câu ${s.missing.slice(0, 8).join(", ")}${s.missing.length > 8 ? "…" : ""}`}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => submitDialog.current?.close()} className={buttonClass("secondary")}>
            Làm tiếp
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              submitDialog.current?.close();
              submit();
            }}
            className={buttonClass("primary")}
          >
            {submitting ? "Đang nộp…" : "Nộp bài"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
