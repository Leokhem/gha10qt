import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { requireSupabaseEnv } from "./env";

/**
 * Client service_role — BỎ QUA RLS. Chỉ dùng trong server code đã tự kiểm tra
 * quyền: kích hoạt tài khoản (class_whitelist), bốc đề, chấm điểm, xem lời giải.
 */
export function createSupabaseAdminClient() {
  const { url } = requireSupabaseEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secretKey) {
    throw new Error("Chưa cấu hình SUPABASE_SECRET_KEY (xem .env.example).");
  }
  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
