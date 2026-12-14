"use server";
/**
 * Server Actions của Chat nội bộ lớp — endpoint công khai: kiểm tra đầu vào bằng
 * zod ở đây; xác thực, kiểm tra danh sách lớp và chống spam nằm trong
 * src/lib/data/chat.ts (+ RLS / trigger trong database).
 */
import { chatContentSchema, chatCursorSchema, chatRoomSchema, type ChatMessage } from "@/lib/chat/rooms";
import { ChatError, listChatMessages, sendChatMessage, type ChatPage } from "@/lib/data/chat";

export type ChatActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(task: () => Promise<T>): Promise<ChatActionResult<T>> {
  try {
    return { ok: true, data: await task() };
  } catch (error) {
    if (error instanceof ChatError) return { ok: false, error: error.message };
    throw error;
  }
}

export async function loadChatMessagesAction(room: unknown, before: unknown): Promise<ChatActionResult<ChatPage>> {
  const r = chatRoomSchema.safeParse(room);
  const b = chatCursorSchema.safeParse(before ?? null);
  if (!r.success || !b.success) return { ok: false, error: "Yêu cầu không hợp lệ." };
  return run(() => listChatMessages(r.data, b.data));
}

export async function sendChatMessageAction(room: unknown, content: unknown): Promise<ChatActionResult<ChatMessage>> {
  const r = chatRoomSchema.safeParse(room);
  if (!r.success) return { ok: false, error: "Phòng chat không hợp lệ." };
  const c = chatContentSchema.safeParse(content);
  if (!c.success) return { ok: false, error: c.error.issues[0]?.message ?? "Tin nhắn không hợp lệ." };
  return run(() => sendChatMessage(r.data, c.data));
}
