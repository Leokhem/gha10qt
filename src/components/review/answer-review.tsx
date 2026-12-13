"use client";

/**
 * So sánh bài làm với đáp án cho từng loại câu — dùng ở trang Xem lại lời giải
 * và chế độ Luyện tập theo dạng bài.
 */
import { MathText, Tex } from "@/components/math-text";
import { Icon } from "@/components/ui";
import { texForKey, texForResponse } from "@/lib/exam/format";
import type { QuestionResult, QuestionResultStatus } from "@/lib/types/exam";
import { OPTION_KEYS, STATEMENT_KEYS, type QuestionResponse, type UnifiedQuestion } from "@/lib/types/question";

// ---------------------------------------------------------------------------
// So sánh bài làm với đáp án
// ---------------------------------------------------------------------------

export function McqReview({ question, response }: { question: Extract<UnifiedQuestion, { type: "mcq" }>; response?: QuestionResponse }) {
  const chosen = response?.type === "mcq" ? response.choice : null;
  const correct = question.answerKey.correct;
  return (
    <ul className="space-y-2">
      {OPTION_KEYS.map((key) => {
        const isCorrect = key === correct;
        const isChosen = key === chosen;
        const cls = isCorrect
          ? "border-emerald-500 bg-emerald-50"
          : isChosen
            ? "border-rose-400 bg-rose-50"
            : "border-line bg-white";
        return (
          <li key={key} className={`flex items-start gap-3 rounded-xl border px-4 py-2.5 ${cls}`}>
            <span
              className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                isCorrect
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : isChosen
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-ink/20 text-ink-soft"
              }`}
            >
              {key}
            </span>
            <MathText text={question.options[key]} className="flex-1 pt-0.5 font-serif" />
            {isChosen && (
              <span className={`shrink-0 text-xs font-semibold ${isCorrect ? "text-emerald-700" : "text-rose-700"}`}>
                Bạn chọn
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function TrueFalseReview({
  question,
  response,
  result,
}: {
  question: Extract<UnifiedQuestion, { type: "true_false" }>;
  response?: QuestionResponse;
  result?: QuestionResult;
}) {
  const values = response?.type === "true_false" ? response.values : {};
  const label = (v: boolean | undefined) => (v === undefined ? "—" : v ? "Đúng" : "Sai");
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[480px] text-sm">
        <thead className="bg-paper text-left text-xs text-ink-soft uppercase">
          <tr>
            <th className="px-4 py-2 font-semibold">Mệnh đề</th>
            <th className="w-24 px-3 py-2 text-center font-semibold">Bạn chọn</th>
            <th className="w-24 px-3 py-2 text-center font-semibold">Đáp án</th>
            <th className="w-12 px-3 py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-white">
          {STATEMENT_KEYS.map((key) => {
            const verdict = result?.statements?.[key];
            return (
              <tr key={key}>
                <td className="px-4 py-3">
                  <span className="mr-2 font-serif font-semibold text-brand">{key})</span>
                  <MathText text={question.statements[key]} className="font-serif" />
                </td>
                <td className="px-3 py-3 text-center font-semibold">{label(values[key])}</td>
                <td className="px-3 py-3 text-center font-semibold text-emerald-700">
                  {label(question.answerKey.correct[key])}
                </td>
                <td className="px-3 py-3 text-center">
                  {verdict === true && <Icon name="check" className="mx-auto size-5 text-emerald-600" />}
                  {verdict === false && <Icon name="x" className="mx-auto size-5 text-rose-600" />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function ShortAnswerReview({
  question,
  response,
  status,
}: {
  question: Extract<UnifiedQuestion, { type: "short_answer" }>;
  response?: QuestionResponse;
  status: QuestionResultStatus;
}) {
  const mine = texForResponse(question.spec, response?.type === "short_answer" ? response : undefined);
  const key = texForKey(question.spec, question.answerKey);
  const note =
    question.answerKey.subtype === "matrix" && question.answerKey.unorderedDiagonal
      ? "Chấp nhận mọi hoán vị thứ tự các phần tử trên đường chéo chính."
      : question.answerKey.subtype === "vector" && question.answerKey.acceptScalarMultiple
        ? "Chấp nhận mọi vectơ khác 0 cùng phương."
        : question.answerKey.subtype === "parametric" && question.answerKey.mode !== "exact"
          ? "Chấp nhận mọi cách tham số hóa cho cùng tập nghiệm."
          : question.answerKey.subtype === "condition"
            ? "Chấm theo tập giá trị thỏa mãn, không phụ thuộc cách viết."
            : null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div
        className={`rounded-xl border p-4 ${
          status === "correct" ? "border-emerald-300 bg-emerald-50/60" : status === "unanswered" ? "border-line bg-paper" : "border-rose-300 bg-rose-50/60"
        }`}
      >
        <p className="text-xs font-semibold tracking-wide text-ink-soft uppercase">Bài làm của bạn</p>
        <div className="mt-2 overflow-x-auto overflow-y-hidden py-1 text-lg">
          {mine ? <Tex tex={mine} /> : <span className="text-sm text-ink-soft italic">Bỏ trống</span>}
        </div>
      </div>
      <div className="rounded-xl border border-emerald-300 bg-white p-4">
        <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">Đáp án</p>
        <div className="mt-2 overflow-x-auto overflow-y-hidden py-1 text-lg">
          <Tex tex={key} />
        </div>
        {note && <p className="mt-2 text-xs text-ink-soft">{note}</p>}
      </div>
    </div>
  );
}
