"use client";

import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { reportQuestionAction } from "@/app/exam/actions";
import { Icon, buttonClass } from "@/components/ui";
import { REPORT_REASONS, type ReportReason } from "@/lib/schemas";

const REASON_LABEL: Record<ReportReason, string> = {
  wrong_answer: "Đáp án / đáp số có vẻ sai",
  wrong_statement: "Đề bài sai hoặc thiếu dữ kiện",
  typo: "Lỗi chính tả, câu chữ",
  latex: "Công thức hiển thị lỗi",
  unclear: "Đề mơ hồ, khó hiểu",
  other: "Lý do khác",
};

/** Nút "Báo lỗi" + hộp thoại gửi báo lỗi câu hỏi (dùng <dialog> gốc: có sẵn focus trap & Esc). */
export function ReportButton({
  questionId,
  attemptId,
  label,
  compact = false,
}: {
  questionId: string;
  attemptId: string;
  label: string;
  compact?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [reason, setReason] = useState<ReportReason>("wrong_answer");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const open = () => {
    setStatus(null);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();

  function submit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const res = await reportQuestionAction({ questionId, attemptId, reason, message });
      if (res.ok) {
        setStatus({
          ok: true,
          text: res.preview
            ? "Chế độ xem trước: báo lỗi không được lưu, nhưng luồng đã hoạt động."
            : "Đã gửi báo lỗi. Cảm ơn bạn!",
        });
        setMessage("");
      } else {
        setStatus({ ok: false, text: res.message });
      }
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className={buttonClass("ghost", "sm", compact ? "px-2" : "")}
        title="Báo lỗi câu hỏi"
      >
        <Icon name="alert" className="size-4" />
        {!compact && "Báo lỗi câu hỏi"}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-line bg-white p-0 text-ink shadow-2xl"
      >
        <form onSubmit={submit} className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 id={titleId} className="text-lg font-bold">
                Báo lỗi câu hỏi
              </h2>
              <p className="text-sm text-ink-soft">{label}</p>
            </div>
            <button
              type="button"
              onClick={close}
              className="flex size-8 items-center justify-center rounded-lg text-ink-soft hover:bg-paper"
              aria-label="Đóng"
            >
              <Icon name="x" />
            </button>
          </div>

          {status?.ok ? (
            <div className="mt-6 space-y-5">
              <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                {status.text}
              </p>
              <button type="button" onClick={close} className={buttonClass("primary", "md", "w-full")}>
                Quay lại làm bài
              </button>
            </div>
          ) : (
            <>
              <fieldset className="mt-5 space-y-2">
                <legend className="mb-2 text-sm font-semibold">Vấn đề gặp phải</legend>
                {REPORT_REASONS.map((r) => (
                  <label
                    key={r}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition-colors ${
                      reason === r ? "border-brand bg-brand-soft/50" : "border-line hover:bg-paper"
                    }`}
                  >
                    <input
                      type="radio"
                      name="reason"
                      value={r}
                      checked={reason === r}
                      onChange={() => setReason(r)}
                      className="accent-brand"
                    />
                    {REASON_LABEL[r]}
                  </label>
                ))}
              </fieldset>
              <label className="mt-4 block text-sm font-semibold">
                Mô tả thêm <span className="font-normal text-ink-soft">(không bắt buộc)</span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={2000}
                  rows={3}
                  placeholder="VD: Mệnh đề c) thiếu điều kiện x > 0…"
                  className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm font-normal focus:border-brand focus:ring-4 focus:ring-brand/10 focus:outline-none"
                />
              </label>
              {status && !status.ok && (
                <p role="alert" className="mt-3 text-sm text-rose-700">
                  {status.text}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={close} className={buttonClass("secondary")}>
                  Hủy
                </button>
                <button type="submit" disabled={pending} className={buttonClass("primary")}>
                  {pending ? "Đang gửi…" : "Gửi báo lỗi"}
                </button>
              </div>
            </>
          )}
        </form>
      </dialog>
    </>
  );
}
