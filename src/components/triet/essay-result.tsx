"use client";

import { Badge, Icon } from "@/components/ui";
import { formatDateTime } from "@/lib/exam/format";
import {
  TRIET_ESSAY_PASS_PERCENT,
  TRIET_GRADING,
  type TrietAntiCheatFlag,
  type TrietGradeResult,
} from "@/types/triet";

export const ANTI_CHEAT_REASON: Readonly<Record<Exclude<TrietAntiCheatFlag, "none">, { title: string; detail: string }>> = {
  copied_prompt: {
    title: "Bài làm chủ yếu chép lại đề",
    detail: "Phần lớn nội dung trùng với luận điểm / câu hỏi trong đề, chưa thể hiện hiểu biết của bạn.",
  },
  off_topic: {
    title: "Bài làm lạc đề",
    detail: "Nội dung không bàn về vấn đề hoặc luận điểm được hỏi trong đề.",
  },
  too_short: {
    title: "Bài làm quá ngắn",
    detail: `Bài dưới ${TRIET_GRADING.minWords} từ nên chưa đủ cơ sở để chấm.`,
  },
};

/** "6,25" — luôn có ít nhất 1 chữ số thập phân như điểm thi ("6,0"). */
export const formatScore8 = (n: number) =>
  n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 2 });

export const formatPercent = (n: number) => `${n.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`;

/** Màu theo mức điểm: đạt mục tiêu / gần đạt / còn yếu. */
export function scoreTone(percent: number) {
  if (percent >= TRIET_ESSAY_PASS_PERCENT) {
    return { text: "text-emerald-700", bar: "bg-emerald-500", soft: "bg-emerald-50 ring-emerald-600/20" };
  }
  if (percent >= 50) return { text: "text-amber-700", bar: "bg-amber-500", soft: "bg-amber-50 ring-amber-600/25" };
  return { text: "text-rose-700", bar: "bg-rose-500", soft: "bg-rose-50 ring-rose-600/20" };
}

export function EssayResult({
  result,
  rubricNames,
  gradedAt,
  words,
  promptNote,
}: {
  result: TrietGradeResult;
  /** `rubric_id` → tên mục để hiển thị. */
  rubricNames: Readonly<Record<string, string>>;
  gradedAt: string;
  words: number;
  /** Ghi chú khi kết quả thuộc luận điểm khác luận điểm đang chọn. */
  promptNote?: string;
}) {
  const tone = scoreTone(result.total_percent);
  const passed = result.total_percent >= TRIET_ESSAY_PASS_PERCENT;
  const flag = result.anti_cheat_flag !== "none" ? ANTI_CHEAT_REASON[result.anti_cheat_flag] : null;

  return (
    <section aria-labelledby="essay-result-heading" className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="essay-result-heading" className="text-base font-bold text-ink">
          Kết quả chấm
        </h3>
        <p className="text-xs text-ink-soft">
          {words} từ{gradedAt && <> · chấm lúc {formatDateTime(gradedAt)}</>}
        </p>
      </div>
      {promptNote && <p className="rounded-lg bg-paper px-3 py-2 text-xs text-ink-soft">{promptNote}</p>}

      {/* Thẻ điểm tổng */}
      <div className={`flex flex-col gap-4 rounded-2xl p-5 ring-1 ring-inset sm:flex-row sm:items-center ${tone.soft}`}>
        <div className="flex items-baseline gap-2">
          <span className={`font-serif text-6xl leading-none font-semibold tabular-nums ${tone.text}`}>
            {formatScore8(result.score_scale_8)}
          </span>
          <span className="font-serif text-2xl text-ink-soft tabular-nums">/ {formatScore8(TRIET_GRADING.maxScore)}</span>
        </div>
        <div className="min-w-0 flex-1 sm:border-l sm:border-black/10 sm:pl-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-2xl font-bold tabular-nums ${tone.text}`}>{formatPercent(result.total_percent)}</span>
            {passed ? (
              <Badge tone="success">
                <Icon name="check" className="size-3.5" /> Đạt mục tiêu {TRIET_ESSAY_PASS_PERCENT}%
              </Badge>
            ) : (
              <Badge tone="neutral">Mục tiêu hoàn thành: ≥ {TRIET_ESSAY_PASS_PERCENT}%</Badge>
            )}
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/70" aria-hidden>
            <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${Math.min(100, result.total_percent)}%` }} />
          </div>
          <p className="mt-1 text-xs text-ink-soft">Điểm Phần 2 quy đổi thang 8, làm tròn tới 0,25.</p>
        </div>
      </div>

      {flag && (
        <div role="alert" className="flex gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <Icon name="alert" className="mt-0.5 size-5 text-rose-600" />
          <div>
            <p className="font-bold">Cảnh báo: {flag.title}</p>
            <p className="mt-0.5">{flag.detail}</p>
            <p className="mt-1 text-xs">
              Khi bị gắn cờ, điểm bị giới hạn tối đa {TRIET_GRADING.flaggedMaxPercent}% (
              {formatScore8(TRIET_GRADING.flaggedMaxScore)}/{TRIET_GRADING.maxScore}).
            </p>
          </div>
        </div>
      )}

      {/* Phân tích từng mục */}
      <div>
        <h4 className="mb-2 text-xs font-bold tracking-wide text-ink-soft uppercase">Phân tích theo thang chấm</h4>
        <ol className="space-y-3">
          {result.breakdown.map((b) => {
            const ratio = b.max_weight > 0 ? b.earned_weight / b.max_weight : 0;
            const itemTone = scoreTone(ratio * 100);
            return (
              <li key={b.rubric_id} className="rounded-xl border border-line bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">{rubricNames[b.rubric_id] ?? b.rubric_id}</p>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${itemTone.text}`}>
                    {b.earned_weight.toLocaleString("vi-VN")}/{b.max_weight}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`${rubricNames[b.rubric_id] ?? b.rubric_id}: ${b.earned_weight}/${b.max_weight}`}
                  aria-valuemin={0}
                  aria-valuemax={b.max_weight}
                  aria-valuenow={b.earned_weight}
                  className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep"
                >
                  <div className={`h-full rounded-full ${itemTone.bar}`} style={{ width: `${Math.min(1, ratio) * 100}%` }} />
                </div>

                {b.matched_keywords.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1.5 text-xs font-semibold text-ink-soft">Từ khóa đã dùng</p>
                    <ul className="flex flex-wrap gap-1.5">
                      {b.matched_keywords.map((k) => (
                        <li key={k}>
                          <Badge tone="success">
                            <Icon name="check" className="size-3" /> {k}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {b.missing_points.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1 text-xs font-semibold text-ink-soft">Ý còn thiếu / chưa đúng</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-rose-700 marker:text-rose-500">
                      {b.missing_points.map((m) => (
                        <li key={m}>{m}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {b.comment && <p className="mt-3 border-t border-line pt-2 text-sm text-ink-soft italic">{b.comment}</p>}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-paper p-4">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-ink-soft uppercase">
            <Icon name="pen" className="size-4 text-brand" /> Nhận xét chung
          </p>
          <p className="text-sm text-ink">{result.overall_feedback}</p>
        </div>
        <div className="rounded-xl border border-brand/25 bg-brand-soft/60 p-4">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-brand uppercase">
            <Icon name="bulb" className="size-4" /> Lần viết sau
          </p>
          <p className="text-sm text-ink">{result.next_step_tip}</p>
        </div>
      </div>
    </section>
  );
}
