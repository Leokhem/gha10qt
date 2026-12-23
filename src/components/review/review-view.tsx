"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { QuestionNavigator, type NavSection } from "@/components/exam/question-navigator";
import { ReportButton } from "@/components/exam/report-button";
import { MathText } from "@/components/math-text";
import { Badge, Card, Icon, buttonClass } from "@/components/ui";
import { formatDateTime, formatDuration, formatScore } from "@/lib/exam/format";
import { tallyLabel, tallySections } from "@/lib/grading/tally";
import type { QuestionResult, QuestionResultStatus, ReviewData } from "@/lib/types/exam";
import { McqReview, ShortAnswerReview, TrueFalseReview } from "./answer-review";

type Filter = "all" | QuestionResultStatus;

const STATUS_BADGE: Record<QuestionResultStatus, { tone: "success" | "danger" | "warning" | "neutral"; label: string }> = {
  correct: { tone: "success", label: "Đúng" },
  partial: { tone: "warning", label: "Đúng một phần" },
  incorrect: { tone: "danger", label: "Sai" },
  unanswered: { tone: "neutral", label: "Bỏ trống" },
};

/** Lưới thẻ điểm từng Phần — tên class viết đủ để Tailwind quét được. */
const SECTION_GRID: Record<number, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "incorrect", label: "Sai" },
  { id: "partial", label: "Đúng một phần" },
  { id: "unanswered", label: "Bỏ trống" },
  { id: "correct", label: "Đúng" },
];

// ---------------------------------------------------------------------------
// Trang Xem lại
// ---------------------------------------------------------------------------

export function ReviewView({ data }: { data: ReviewData }) {
  const [filter, setFilter] = useState<Filter>("all");
  const { result } = data;

  const items = useMemo(() => {
    const byId = new Map(data.questions.map((q) => [q.id, q]));
    return data.sections.flatMap((section) =>
      section.questionIds.flatMap((id, i) => {
        const question = byId.get(id);
        if (!question) return [];
        const r: QuestionResult = result.questions[id] ?? {
          questionId: id,
          status: "unanswered",
          points: 0,
          maxPoints: 0,
        };
        return [{ question, section, number: i + 1, result: r }];
      }),
    );
  }, [data.questions, data.sections, result.questions]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: items.length, correct: 0, partial: 0, incorrect: 0, unanswered: 0 };
    for (const it of items) c[it.result.status]++;
    return c;
  }, [items]);

  const navSections: NavSection[] = data.sections.map((section) => ({
    key: section.key,
    title: section.title,
    items: items
      .filter((it) => it.section.key === section.key)
      .map((it) => ({ id: it.question.id, number: it.number, state: it.result.status })),
  }));

  const tallies = useMemo(() => tallySections(data.sections, result), [data.sections, result]);
  const scoreOn10 = result.maxScore > 0 ? (result.score / result.maxScore) * 10 : 0;
  const duration = new Date(data.submittedAt).getTime() - new Date(data.startedAt).getTime();
  const visible = filter === "all" ? items : items.filter((it) => it.result.status === filter);
  const ringDeg = result.maxScore > 0 ? (result.score / result.maxScore) * 360 : 0;

  const scrollTo = (id: string) => {
    setFilter("all");
    requestAnimationFrame(() =>
      document.getElementById(`review-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-8 pb-20">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft">
        <Link href="/dashboard" className="hover:text-ink">
          Dashboard
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <Link href={`/subjects/${data.subject.slug}`} className="hover:text-ink">
          {data.subject.name}
        </Link>
        <Icon name="chevronRight" className="size-3.5" />
        <span className="font-semibold text-ink">Kết quả & lời giải</span>
      </nav>

      {/* ---- Tổng kết ---- */}
      <Card className="mt-6 grid gap-6 p-6 md:grid-cols-[auto_1fr] md:items-center md:p-8">
        <div className="flex items-center gap-6">
          <div
            className="relative flex size-36 shrink-0 items-center justify-center rounded-full"
            style={{ background: `conic-gradient(var(--color-brand) ${ringDeg}deg, var(--color-paper-deep) 0deg)` }}
            role="img"
            aria-label={`Đạt ${formatScore(result.score)} trên ${formatScore(result.maxScore)} điểm`}
          >
            <div className="flex size-[7.75rem] flex-col items-center justify-center rounded-full bg-white">
              <span className="font-serif text-4xl leading-none font-semibold text-brand-strong">
                {formatScore(result.score)}
              </span>
              <span className="mt-1 text-sm text-ink-soft">/ {formatScore(result.maxScore)} điểm</span>
            </div>
          </div>
          <div className="md:hidden">
            <p className="text-sm text-ink-soft">Quy đổi thang 10</p>
            <p className="font-serif text-3xl font-semibold">{formatScore(scoreOn10, 1)}</p>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-semibold">{data.subject.name}</h1>
            {data.labels.map((label) => (
              <Badge key={label} tone="brand">
                {label}
              </Badge>
            ))}
            {data.examLabel && <Badge tone="brand">{data.examLabel}</Badge>}
            {data.isPreview && <Badge tone="warning">Xem trước</Badge>}
            {data.scoringNote && (
              <Badge tone="neutral" className="font-medium">
                {data.scoringNote}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            Nộp lúc {formatDateTime(data.submittedAt)} · Thời gian làm {formatDuration(duration)}
            <span className="hidden md:inline"> · Quy đổi thang 10: <strong className="text-ink">{formatScore(scoreOn10, 1)}</strong></span>
          </p>

          <div className={`mt-5 grid gap-3 ${SECTION_GRID[Math.min(tallies.length, 3)] ?? "sm:grid-cols-3"}`}>
            {tallies.map((t) => {
              const pct = t.maxScore > 0 ? (t.score / t.maxScore) * 100 : 0;
              return (
                <div key={t.key} className="rounded-xl bg-paper p-3.5">
                  <p className="text-xs font-semibold text-ink-soft">
                    Phần {t.key} · {t.title}
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="font-serif text-xl font-semibold">
                      {formatScore(t.score)}
                      <span className="text-sm font-normal text-ink-soft">/{formatScore(t.maxScore)} đ</span>
                    </p>
                    <p className="text-sm font-semibold tabular-nums text-ink" data-testid={`tally-${t.key}`}>
                      {tallyLabel(t)}
                    </p>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper-deep">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                  </div>
                  {t.unit === "statement" && (
                    <p className="mt-1.5 text-xs text-ink-soft">
                      {t.fullyCorrect}/{t.questionCount} câu đúng cả 4 ý
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/subjects/${data.subject.slug}`} className={buttonClass("primary")}>
              Làm đề mới
            </Link>
            <Link href="/dashboard" className={buttonClass("secondary")}>
              Về Dashboard
            </Link>
          </div>
        </div>
      </Card>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div>
          {/* ---- Bộ lọc ---- */}
          <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2" role="group" aria-label="Lọc câu hỏi">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                disabled={counts[f.id] === 0 && f.id !== "all"}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors disabled:opacity-40 ${
                  filter === f.id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink-soft hover:text-ink"
                }`}
              >
                {f.label}
                <span className={filter === f.id ? "text-white/70" : "text-ink-soft/70"}>{counts[f.id]}</span>
              </button>
            ))}
          </div>

          {/* ---- Từng câu ---- */}
          <div className="mt-4 space-y-5">
            {visible.map(({ question, section, number, result: r }, index) => {
              const badge = STATUS_BADGE[r.status];
              const label = `Phần ${section.key} · Câu ${number}`;
              const response = data.answers[question.id];
              const tally = tallies.find((t) => t.key === section.key);
              const startsSection = tallies.length > 1 && visible[index - 1]?.section.key !== section.key;
              return (
                <Fragment key={question.id}>
                  {startsSection && tally && (
                    <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 border-b border-line pt-3 pb-2 font-serif text-xl font-semibold">
                      <span>
                        Phần {section.key}. {section.title}
                      </span>
                      <span className="font-sans text-sm font-semibold tabular-nums text-ink-soft">
                        {formatScore(tally.score)}/{formatScore(tally.maxScore)} đ
                      </span>
                    </h2>
                  )}
                  <article
                    id={`review-${question.id}`}
                    className="paper-margin scroll-mt-24 rounded-2xl border border-line bg-white py-6 pr-5 pl-12 sm:pr-7"
                  >
                    <header className="flex flex-wrap items-center gap-x-3 gap-y-2">
                      <h3 className="text-sm font-bold tracking-wide text-margin uppercase">{label}</h3>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      <span className="text-sm font-semibold tabular-nums">
                        {formatScore(r.points)}
                        <span className="font-normal text-ink-soft">/{formatScore(r.maxPoints)} đ</span>
                      </span>
                      <div className="ml-auto">
                        <ReportButton questionId={question.id} attemptId={data.attemptId} label={label} response={response} />
                      </div>
                    </header>

                    <MathText block text={question.stem} className="mt-4 font-serif text-[17px] leading-relaxed" />

                    <div className="mt-5">
                      {question.type === "mcq" && <McqReview question={question} response={response} />}
                      {question.type === "true_false" && (
                        <TrueFalseReview question={question} response={response} result={r} />
                      )}
                      {question.type === "short_answer" && (
                        <ShortAnswerReview question={question} response={response} status={r.status} />
                      )}
                    </div>

                    {question.solution && (
                      <details className="group mt-5 rounded-xl border border-brand/20 bg-brand-soft/40" open={r.status !== "correct"}>
                        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-brand-strong">
                          <Icon name="book" />
                          Lời giải chi tiết
                          <Icon name="chevronRight" className="ml-auto size-4 transition-transform group-open:rotate-90" />
                        </summary>
                        <MathText
                          block
                          text={question.solution}
                          className="border-t border-brand/15 px-4 py-4 font-serif leading-relaxed text-ink"
                        />
                      </details>
                    )}
                  </article>
                </Fragment>
              );
            })}
            {visible.length === 0 && <p className="py-10 text-center text-ink-soft">Không có câu nào.</p>}
          </div>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-line bg-white p-5">
            <QuestionNavigator sections={navSections} onSelect={scrollTo} mode="review" />
          </div>
        </aside>
      </div>
    </div>
  );
}
