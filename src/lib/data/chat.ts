import "server-only";
/**
 * Data Access Layer cho Chat nội bộ lớp.
 *
 *  - Đọc / gửi bằng client theo phiên (RLS: chỉ thành viên lớp trong class_whitelist).
 *  - `sender_name` KHÔNG nhận từ client: trigger DB gán từ class_whitelist.full_name
 *    (cột này cũng không được GRANT INSERT cho authenticated).
 *  - Chống spam 2 lớp: cooldown trong bộ nhớ server (phản hồi nhanh) + trigger DB
 *    (chặn cả khi gọi thẳng REST API).
 *
 * Chế độ xem trước (chưa có Supabase) không đi qua đây: client lưu tạm localStorage.
 */
import { CHAT_COOLDOWN_MS, CHAT_PAGE_SIZE, toChatMessage, type ChatMessage, type ChatRoomId } from "@/lib/chat/rooms";
import { isPreviewMode } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentStudent } from "./auth";

export class ChatError extends Error {}

const COLUMNS = "id, room, user_id, sender_name, content, created_at" as const;

export interface ChatPage {
  messages: ChatMessage[];
  hasMore: boolean;
}

/** Tin của một phòng, mới nhất trước `before` (hoặc mới nhất nếu null), trả về theo thứ tự cũ → mới. */
export async function listChatMessages(room: ChatRoomId, before: string | null): Promise<ChatPage> {
  await getCurrentStudent();
  if (isPreviewMode()) return { messages: [], hasMore: false };

  const supabase = await createSupabaseServerClient();
  let query = supabase
    .from("chat_messages")
    .select(COLUMNS)
    .eq("room", room)
    .order("created_at", { ascending: false })
    .limit(CHAT_PAGE_SIZE + 1);
  if (before) query = query.lt("created_at", before);
  const { data, error } = await query;
  if (error) {
    console.error("[chat] list:", error.message);
    throw new ChatError("Không tải được tin nhắn. Vui lòng thử lại.");
  }
  const hasMore = data.length > CHAT_PAGE_SIZE;
  const messages = data
    .slice(0, CHAT_PAGE_SIZE)
    .flatMap((row) => toChatMessage(row) ?? [])
    .reverse();
  return { messages, hasMore };
}

const globalCooldown = globalThis as typeof globalThis & { __chatLastSent?: Map<string, number> };
const lastSent = (globalCooldown.__chatLastSent ??= new Map<string, number>());

export async function sendChatMessage(room: ChatRoomId, content: string): Promise<ChatMessage> {
  const student = await getCurrentStudent();
  if (isPreviewMode()) throw new ChatError("Chế độ xem trước không gửi tin lên máy chủ.");

  const now = Date.now();
  const previous = lastSent.get(student.userId) ?? 0;
  if (now - previous < CHAT_COOLDOWN_MS) throw new ChatError("Bạn gửi hơi nhanh, đợi một chút nhé.");
  lastSent.set(student.userId, now);
  if (lastSent.size > 500) {
    for (const [userId, at] of lastSent) if (now - at > 60_000) lastSent.delete(userId);
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("chat_messages")
    .insert({ room, user_id: student.userId, content })
    .select(COLUMNS)
    .single();
  if (error) {
    if (error.message.includes("chat_cooldown")) throw new ChatError("Bạn gửi hơi nhanh, đợi một chút nhé.");
    console.error("[chat] send:", error.code, error.message);
    throw new ChatError("Không gửi được tin nhắn. Vui lòng thử lại.");
  }
  const message = toChatMessage(data);
  if (!message) throw new ChatError("Không gửi được tin nhắn. Vui lòng thử lại.");
  return message;
}
