import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/**
 * Client Supabase theo phiên đăng nhập của người dùng (chịu RLS).
 * Tạo mới cho mỗi request — không dùng chung giữa các request.
 *
 * `connection()` trước `cookies()`: auth-js đọc `Date.now()` (kiểm tra hạn phiên)
 * nên client này không bao giờ được chạy trong prerender.
 */
export async function createSupabaseServerClient() {
  await connection();
  const { url, publishableKey } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Gọi từ Server Component: không ghi được cookie. Proxy đã làm mới phiên.
        }
      },
    },
  });
}
