"use client";
import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { getSupabaseEnv } from "./env";

/**
 * Client Supabase trong trình duyệt (phiên đọc từ cookie, chịu RLS). Hiện chỉ dùng
 * cho Realtime của khung chat — tạo lười khi mở chat; @supabase/ssr giữ một
 * instance dùng chung trong trình duyệt. Null ở chế độ xem trước.
 */
export function getSupabaseBrowserClient() {
  const env = getSupabaseEnv();
  if (!env) return null;
  return createBrowserClient<Database>(env.url, env.publishableKey);
}
