import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface Student {
  userId: string;
  email: string;
  fullName: string;
  studentId: string;
  isPreview: boolean;
}

const PREVIEW_STUDENT: Student = {
  userId: "00000000-0000-4000-8000-000000000000",
  email: "xem-truoc@example.edu.vn",
  fullName: "Nguyễn Minh An",
  studentId: "PREVIEW",
  isPreview: true,
};

/**
 * Data Access Layer: xác thực phiên (JWT đã kiểm chữ ký) và kiểm tra sinh viên
 * vẫn còn trong danh sách lớp. Gọi ở mọi Server Component / Action cần đăng nhập.
 * React `cache` gộp các lần gọi trong cùng một request.
 *
 * `await connection()` PHẢI đứng đầu: với `partialPrefetching`, `cookies()` có thể
 * resolve ngay trong lúc prerender (runtime prefetch), rồi `supabase.auth.getClaims()`
 * đọc `Date.now()` để kiểm tra hạn phiên → lỗi "Blocking Route: Date.now()".
 * `connection()` dừng prerender tại đây; với request thật nó resolve ngay.
 */
export const getCurrentStudent = cache(async (): Promise<Student> => {
  await connection();
  if (isPreviewMode()) return PREVIEW_STUDENT;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) redirect("/login");

  const admin = createSupabaseAdminClient();
  const { data: member } = await admin
    .from("class_whitelist")
    .select("email, full_name, student_id")
    .eq("auth_user_id", userId)
    .eq("is_activated", true)
    .maybeSingle();

  if (!member) redirect("/api/auth/signout?reason=not_member");

  return {
    userId,
    email: member.email,
    fullName: member.full_name || member.email,
    studentId: member.student_id,
    isPreview: false,
  };
});

/**
 * Người dùng có được luyện Không gian Euclid không (class_whitelist.include_euclid).
 *
 * Truy vấn riêng thay vì gộp vào `getCurrentStudent`: nếu đọc lỗi (ví dụ chưa chạy
 * migration) thì chỉ tắt Euclid, không làm cả lớp bị đăng xuất.
 */
export const canUseEuclid = cache(async (): Promise<boolean> => {
  const student = await getCurrentStudent();
  if (student.isPreview) return process.env.PREVIEW_INCLUDE_EUCLID === "true";

  const { data, error } = await createSupabaseAdminClient()
    .from("class_whitelist")
    .select("include_euclid")
    .eq("auth_user_id", student.userId)
    .maybeSingle();
  if (error) console.error("[canUseEuclid]", error.message);
  return data?.include_euclid === true;
});
