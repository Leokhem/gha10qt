"use client";

import { useState, useTransition } from "react";
import { Icon, buttonClass } from "@/components/ui";
import type { ReportStatus } from "@/lib/schemas";
import { updateReportStatusAction } from "./actions";

/** Nút chuyển trạng thái: đang mở → resolved, đã đóng → mở lại (pending). */
export function StatusButton({ reportId, status }: { reportId: string; status: ReportStatus }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const open = status === "pending" || status === "reviewing";
  const next: ReportStatus = open ? "resolved" : "pending";

  function onClick() {
    setError(null);
    startTransition(async () => {
      const res = await updateReportStatusAction({ reportId, status: next });
      if (!res.ok) setError(res.message);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={buttonClass(open ? "primary" : "secondary", "sm")}
      >
        {open && <Icon name="check" />}
        {pending ? "Đang lưu…" : open ? "Đánh dấu đã xử lý" : "Mở lại"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  );
}
