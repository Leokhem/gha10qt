import { connection } from "next/server";
import { getCurrentStudent } from "@/lib/data/auth";
import { ChatWidget } from "./chat-widget";

/**
 * Gắn khung Chat lớp vào layout Dashboard / trang môn học (KHÔNG có trong Phòng thi).
 * Chỉ truyền id + tên hiển thị của chính người dùng xuống client; tên người gửi
 * thật sự do server / trigger DB gán từ danh sách lớp.
 */
export async function ChatLauncher() {
  await connection();
  const student = await getCurrentStudent();
  return <ChatWidget isPreview={student.isPreview} currentUserId={student.userId} currentName={student.fullName} />;
}
