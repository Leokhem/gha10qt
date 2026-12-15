import "server-only";
/**
 * Data Access Layer cho trang quản trị. Quyền admin = email trong JWT (đã kiểm chữ
 * ký bằng getClaims) nằm trong biến môi trường ADMIN_EMAIL (nhiều email: phân tách
 * bằng dấu phẩy). Sau khi xác thực mới dùng service_role để đọc/sửa báo lỗi.
 */
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { z } from "zod";
import { DSTT_SUITE } from "@/lib/generators/dstt";
import { generateQuestion } from "@/lib/generators/engine";
import { GIAI_TICH_SUITE } from "@/lib/generators/giai-tich";
import { createRng, uuidFromRng } from "@/lib/generators/random";
import { buildReportSnapshot, type ReportSnapshot } from "@/lib/questions/report-snapshot";
import type { ReportReason, ReportStatus } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAIL ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Email admin đang đăng nhập, hoặc null nếu không phải admin / chưa cấu hình / chế độ xem trước. */
export const getAdminEmail = cache(async (): Promise<string | null> => {
  await connection();
  if (isPreviewMode()) return null;
  const allowed = adminEmails();
  if (allowed.length === 0) return null;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const email = typeof data?.claims?.email === "string" ? data.claims.email.toLowerCase() : null;
  if (error || !email || !allowed.includes(email)) return null;
  return email;
});

/** Không phải admin → 404 (không để lộ sự tồn tại của trang quản trị). */
export async function requireAdmin(): Promise<string> {
  const email = await getAdminEmail();
  if (!email) notFound();
  return email;
}

// ---------------------------------------------------------------------------
// Báo lỗi câu hỏi
// ---------------------------------------------------------------------------

export type ReportFilter = "pending" | "resolved" | "all";

export interface AdminReport {
  id: string;
  createdAt: string;
  resolvedAt: string | null;
  status: ReportStatus;
  reason: ReportReason | string;
  message: string;
  questionUuid: string | null;
  generatorId: string | null;
  attemptId: string | null;
  reporter: { name: string; studentId: string | null; email: string | null };
  /** null: báo lỗi cũ (trước migration snapshot) hoặc snapshot hỏng. */
  snapshot: ReportSnapshot | null;
}

/** Kiểm tra lỏng các trường trang admin cần; snapshot sai dạng → null (vẫn hiện báo lỗi). */
const snapshotSchema = z.object({
  v: z.number(),
  subject: z.object({ slug: z.string(), name: z.string() }),
  stem: z.string(),
  type: z.string(),
  options: z.array(z.object({ key: z.string(), text: z.string() })),
  correctAnswer: z.object({ text: z.string() }),
});

function parseSnapshot(raw: unknown): ReportSnapshot | null {
  return snapshotSchema.safeParse(raw).success ? (raw as ReportSnapshot) : null;
}

export interface ReportCounts {
  pending: number;
  resolved: number;
  all: number;
}

export async function listQuestionReports(
  filter: ReportFilter,
  limit = 100,
): Promise<{ reports: AdminReport[]; counts: ReportCounts }> {
  await requireAdmin();
  const admin = createSupabaseAdminClient();

  let query = admin
    .from("question_reports")
    .select(
      "id, created_at, resolved_at, status, reason, message, question_id, generated_question_id, generator_id, attempt_id, user_id, question_snapshot",
    )
    .order("created_at", { ascending: false })
    .limit(limit);
  // "pending" = mọi báo lỗi chưa đóng (pending + reviewing).
  if (filter === "pending") query = query.in("status", ["pending", "reviewing"]);
  if (filter === "resolved") query = query.in("status", ["resolved", "rejected"]);

  const count = (statuses: ReportStatus[] | null) => {
    let q = admin.from("question_reports").select("id", { count: "exact", head: true });
    if (statuses) q = q.in("status", statuses);
    return q;
  };

  const [{ data, error }, pending, resolved, all] = await Promise.all([
    query,
    count(["pending", "reviewing"]),
    count(["resolved", "rejected"]),
    count(null),
  ]);
  if (error) throw new Error(error.message);

  const userIds = [...new Set(data.map((r) => r.user_id))];
  const { data: members, error: memberError } = userIds.length
    ? await admin.from("class_whitelist").select("auth_user_id, email, full_name, student_id").in("auth_user_id", userIds)
    : { data: [], error: null };
  if (memberError) throw new Error(memberError.message);
  const byUser = new Map(members.map((m) => [m.auth_user_id, m]));

  const reports = data.map((r): AdminReport => {
    const m = byUser.get(r.user_id);
    return {
      id: r.id,
      createdAt: r.created_at,
      resolvedAt: r.resolved_at,
      status: r.status,
      reason: r.reason,
      message: r.message,
      questionUuid: r.question_id ?? r.generated_question_id,
      generatorId: r.generator_id,
      attemptId: r.attempt_id,
      reporter: m
        ? { name: m.full_name || m.email, studentId: m.student_id, email: m.email }
        : { name: "(không còn trong danh sách lớp)", studentId: null, email: null },
      snapshot: parseSnapshot(r.question_snapshot),
    };
  });

  return {
    reports,
    counts: { pending: pending.count ?? 0, resolved: resolved.count ?? 0, all: all.count ?? 0 },
  };
}

export async function setQuestionReportStatus(reportId: string, status: ReportStatus): Promise<void> {
  await requireAdmin();
  const closed = status === "resolved" || status === "rejected";
  const { error } = await createSupabaseAdminClient()
    .from("question_reports")
    .update({ status, resolved_at: closed ? new Date().toISOString() : null })
    .eq("id", reportId);
  if (error) {
    // Mở lại báo lỗi khi sinh viên đã gửi báo lỗi mới cho cùng câu → vướng unique index.
    if (error.code === "23505") throw new AdminError("Sinh viên này đã có báo lỗi khác đang mở cho câu này.");
    throw new Error(error.message);
  }
}

export class AdminError extends Error {}

/** Dữ liệu mẫu cho chế độ xem trước (chưa cấu hình Supabase): xem giao diện trang admin. */
export function previewReports(): AdminReport[] {
  const idRng = createRng(20261215);
  const newId = () => uuidFromRng(idRng);
  const samples = [
    { suite: GIAI_TICH_SUITE, name: "Giải tích", type: "mcq" as const, reason: "wrong_answer", message: "Em tính ra đáp án khác, nhờ thầy/cô kiểm tra lại.", status: "pending" as const },
    { suite: DSTT_SUITE, name: "Đại số tuyến tính", type: "true_false" as const, reason: "wrong_statement", message: "", status: "pending" as const },
    { suite: DSTT_SUITE, name: "Đại số tuyến tính", type: "short_answer" as const, reason: "latex", message: "Ma trận hiển thị bị lệch.", status: "resolved" as const },
  ];
  return samples.map((x, i) => {
    const generator = x.suite.plans[x.type]![0].generator;
    const question = generateQuestion(generator, 0, { rng: createRng(i + 1), newId, subjectSlug: x.suite.subjectSlug });
    const response = question.type === "mcq" ? { type: "mcq" as const, choice: "A" as const } : undefined;
    return {
      id: newId(),
      createdAt: new Date(Date.UTC(2026, 11, 15, 8 - i)).toISOString(),
      resolvedAt: x.status === "resolved" ? new Date(Date.UTC(2026, 11, 15, 9)).toISOString() : null,
      status: x.status,
      reason: x.reason,
      message: x.message,
      questionUuid: question.id,
      generatorId: generator.id,
      attemptId: null,
      reporter: { name: "Nguyễn Minh An", studentId: "PREVIEW", email: "xem-truoc@example.edu.vn" },
      snapshot: buildReportSnapshot({
        question,
        subject: { slug: x.suite.subjectSlug, name: x.name },
        generatorId: generator.id,
        response: { value: response, from: "saved" },
      }),
    };
  });
}
