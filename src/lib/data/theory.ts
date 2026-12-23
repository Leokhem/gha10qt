import "server-only";
import { cache } from "react";
import { loadTheoryChapters, visibleChapters } from "@/lib/theory-data";
import type { TheoryChapter } from "@/lib/theory/types";
import { canUseEuclid, getCurrentStudent } from "./auth";

/**
 * Lý thuyết của môn theo quyền của người đang đăng nhập; null nếu không có gì để xem.
 *
 * Chương Euclid bị lọc ngay ở server nên không có trong mục lục, kết quả tìm kiếm
 * hay dữ liệu gửi xuống trình duyệt của tài khoản không có quyền.
 */
export const getTheory = cache(async (slug: string): Promise<TheoryChapter[] | null> => {
  await getCurrentStudent();
  const all = await loadTheoryChapters(slug);
  const euclidAllowed = all.some((c) => c.isEuclid) && (await canUseEuclid());
  const chapters = visibleChapters(all, euclidAllowed);
  return chapters.length > 0 ? chapters : null;
});
