import { NextResponse, type NextRequest } from "next/server";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function signOut(request: NextRequest, reason?: string | null) {
  if (!isPreviewMode()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const url = new URL("/login", request.url);
  if (reason === "not_member") url.searchParams.set("error", "not_member");
  return NextResponse.redirect(url, { status: 303 });
}

/** Đăng xuất từ form trong header. */
export async function POST(request: NextRequest) {
  return signOut(request);
}

/** Dùng khi Data Access Layer phát hiện tài khoản không còn trong danh sách lớp. */
export async function GET(request: NextRequest) {
  return signOut(request, request.nextUrl.searchParams.get("reason"));
}
