/**
 * Môn có trang ôn tập riêng (không dùng luồng đề trắc nghiệm `/subjects/[slug]`).
 *
 * Trong danh mục (database / `subjects_seed.json`) các môn này vẫn là
 * `coming_soon` vì chưa có blueprint đề trắc nghiệm, nhưng đã có công cụ ôn tập
 * riêng nên Dashboard hiển thị như môn đang mở và dẫn tới trang của nó.
 */

export const TRIET_SLUG = "triet-hoc-mac-lenin";
export const TRIET_HREF = "/triet";

export interface DedicatedSubjectRoute {
  href: string;
  /** Dòng tóm tắt ở chân thẻ môn, ví dụ "75 phút · Tự luận đề đóng". */
  summary: string;
  /** Mô tả ngắn hiển thị khi danh mục chưa có mô tả. */
  description: string;
}

/** Đường dẫn trang riêng theo slug môn. */
export const DEDICATED_SUBJECT_HREFS: Readonly<Record<string, string>> = {
  [TRIET_SLUG]: TRIET_HREF,
};
