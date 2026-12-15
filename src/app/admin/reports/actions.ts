"use server";
import { refresh } from "next/cache";
import { AdminError, setQuestionReportStatus } from "@/lib/data/admin";
import { reportStatusUpdateSchema } from "@/lib/schemas";

export type StatusUpdateResult = { ok: true } | { ok: false; message: string };

/** Đổi trạng thái báo lỗi (pending ↔ resolved...). Quyền admin kiểm tra trong DAL. */
export async function updateReportStatusAction(input: unknown): Promise<StatusUpdateResult> {
  const parsed = reportStatusUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Dữ liệu không hợp lệ." };
  try {
    await setQuestionReportStatus(parsed.data.reportId, parsed.data.status);
  } catch (error) {
    if (error instanceof AdminError) return { ok: false, message: error.message };
    throw error;
  }
  refresh();
  return { ok: true };
}
