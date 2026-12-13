/**
 * Cấu hình Supabase từ biến môi trường.
 * Hỗ trợ cả tên khóa mới (publishable/secret) lẫn tên cũ (anon/service_role).
 *
 * Nếu chưa cấu hình URL + publishable key, ứng dụng chạy ở CHẾ ĐỘ XEM TRƯỚC:
 * dùng danh mục môn và câu hỏi mẫu cục bộ, không cần đăng nhập.
 */
export interface SupabasePublicEnv {
  url: string;
  publishableKey: string;
}

export function getSupabaseEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && publishableKey ? { url, publishableKey } : null;
}

export function requireSupabaseEnv(): SupabasePublicEnv {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error(
      "Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (xem .env.example).",
    );
  }
  return env;
}

export function isPreviewMode(): boolean {
  return getSupabaseEnv() === null;
}
