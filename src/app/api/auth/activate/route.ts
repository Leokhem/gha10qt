import { NextResponse } from "next/server";
import { activationSchema } from "@/lib/schemas";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const json = (body: Record<string, unknown>, status = 200) =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * POST /api/auth/activate — Kích hoạt tài khoản lần đầu (không cần mở email).
 *
 *  1. Kiểm tra (email, MSSV) có trong class_whitelist và is_activated = false,
 *     đồng thời KHÓA ngay bằng một câu UPDATE có điều kiện (chống kích hoạt 2 lần).
 *  2. Tạo tài khoản Supabase Auth bằng Admin API với email_confirm = true.
 *  3. Liên kết auth_user_id; nếu bước 2 lỗi thì hoàn tác bước 1.
 *  4. Đăng nhập luôn để đặt cookie phiên.
 */
export async function POST(request: Request) {
  if (isPreviewMode()) {
    return json({ error: "Chưa cấu hình Supabase — đang ở chế độ xem trước." }, 503);
  }

  const body = await request.json().catch(() => null);
  const parsed = activationSchema.safeParse(body);
  if (!parsed.success) {
    return json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." }, 400);
  }
  const { email, studentId, password } = parsed.data;
  const admin = createSupabaseAdminClient();

  // 1. Khóa bản ghi whitelist một cách nguyên tử.
  const { data: claimed, error: claimError } = await admin
    .from("class_whitelist")
    .update({ is_activated: true, activated_at: new Date().toISOString() })
    .eq("email", email)
    .eq("student_id", studentId)
    .eq("is_activated", false)
    .select("id, full_name")
    .maybeSingle();

  if (claimError) {
    console.error("[activate] claim failed", claimError.message);
    return json({ error: "Không thể kích hoạt lúc này. Vui lòng thử lại." }, 500);
  }

  if (!claimed) {
    const { data: existing } = await admin
      .from("class_whitelist")
      .select("is_activated")
      .eq("email", email)
      .eq("student_id", studentId)
      .maybeSingle();
    if (existing?.is_activated) {
      return json({ error: "Tài khoản này đã được kích hoạt. Hãy dùng tab Đăng nhập." }, 409);
    }
    return json({ error: "Email hoặc MSSV không khớp với danh sách lớp." }, 403);
  }

  // 2. Tạo tài khoản Auth đã xác nhận email (không gửi email).
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "student", student_id: studentId },
    user_metadata: { full_name: claimed.full_name },
  });

  if (createError || !created.user) {
    await admin
      .from("class_whitelist")
      .update({ is_activated: false, activated_at: null })
      .eq("id", claimed.id);
    console.error("[activate] createUser failed", createError?.code, createError?.message);
    if (createError?.code === "email_exists" || createError?.code === "user_already_exists") {
      return json({ error: "Email đã có tài khoản trong hệ thống. Liên hệ lớp trưởng/quản trị để được hỗ trợ." }, 409);
    }
    if (createError?.code === "weak_password") {
      return json({ error: "Mật khẩu quá yếu. Hãy chọn mật khẩu khác." }, 400);
    }
    return json({ error: "Không thể tạo tài khoản. Vui lòng thử lại." }, 500);
  }

  // 3. Liên kết tài khoản với whitelist.
  const { error: linkError } = await admin
    .from("class_whitelist")
    .update({ auth_user_id: created.user.id })
    .eq("id", claimed.id);
  if (linkError) {
    console.error("[activate] link failed", linkError.message);
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("class_whitelist").update({ is_activated: false, activated_at: null }).eq("id", claimed.id);
    return json({ error: "Không thể hoàn tất kích hoạt. Vui lòng thử lại." }, 500);
  }

  // 4. Đăng nhập luôn.
  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) {
    return json({ ok: true, redirectTo: "/login", message: "Kích hoạt thành công. Hãy đăng nhập." });
  }
  return json({ ok: true, redirectTo: "/dashboard" });
}
