/**
 * Chat nội bộ lớp — hằng số dùng chung server / client (không chứa bí mật).
 * Danh sách phòng khớp CHECK của bảng public.chat_messages.
 */
import { z } from "zod";

export const CHAT_ROOMS = [
  { id: "general", label: "Chung cả lớp", short: "Chung" },
  { id: "giai-tich", label: "Giải tích", short: "Giải tích" },
  { id: "dai-so-tuyen-tinh", label: "Đại số tuyến tính", short: "ĐSTT" },
] as const;

export type ChatRoomId = (typeof CHAT_ROOMS)[number]["id"];

export const CHAT_ROOM_IDS = CHAT_ROOMS.map((r) => r.id) as [ChatRoomId, ...ChatRoomId[]];

/** Số tin mỗi lần tải (40 tin mới nhất, rồi "Tải thêm tin cũ"). */
export const CHAT_PAGE_SIZE = 40;
/** Độ dài tối đa một tin (khớp CHECK char_length(trim(content)) between 1 and 500). */
export const CHAT_MAX_LENGTH = 500;
/** Khoảng cách tối thiểu giữa hai tin của cùng một người (chống spam). */
export const CHAT_COOLDOWN_MS = 1500;

export interface ChatMessage {
  id: string;
  room: ChatRoomId;
  userId: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export const chatRoomSchema = z.enum(CHAT_ROOM_IDS);
export const chatContentSchema = z
  .string()
  .transform((s) => s.trim())
  .pipe(z.string().min(1, "Tin nhắn trống.").max(CHAT_MAX_LENGTH, `Tối đa ${CHAT_MAX_LENGTH} ký tự.`));
/** Mốc phân trang: created_at (ISO) của tin cũ nhất đang hiển thị. */
export const chatCursorSchema = z.iso.datetime({ offset: true }).nullable();

/** Chuyển một dòng chat_messages (snake_case) sang ChatMessage; null nếu dữ liệu lạ. */
export function toChatMessage(row: {
  id: unknown;
  room: unknown;
  user_id: unknown;
  sender_name: unknown;
  content: unknown;
  created_at: unknown;
}): ChatMessage | null {
  const room = chatRoomSchema.safeParse(row.room);
  if (
    !room.success ||
    typeof row.id !== "string" ||
    typeof row.user_id !== "string" ||
    typeof row.sender_name !== "string" ||
    typeof row.content !== "string" ||
    typeof row.created_at !== "string"
  ) {
    return null;
  }
  return {
    id: row.id,
    room: room.data,
    userId: row.user_id,
    senderName: row.sender_name,
    content: row.content.slice(0, CHAT_MAX_LENGTH),
    createdAt: row.created_at,
  };
}
