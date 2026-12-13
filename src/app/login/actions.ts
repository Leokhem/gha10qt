"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SignInState = { error: string; email?: string } | null;

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Email không hợp lệ")),
  password: z.string().min(1, "Vui lòng nhập mật khẩu").max(72),
  next: z.string().optional(),
});

/** Chỉ cho phép chuyển hướng nội bộ, tránh open redirect. */
function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/dashboard";
}

export async function signInAction(_prev: SignInState, formData: FormData): Promise<SignInState> {
  if (isPreviewMode()) redirect("/dashboard");

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ.", email: String(formData.get("email") ?? "") };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    return { error: "Email hoặc mật khẩu không đúng.", email: parsed.data.email };
  }
  redirect(safeNext(parsed.data.next));
}
