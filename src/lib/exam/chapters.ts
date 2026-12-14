/**
 * Danh mục chương dùng cho "Đề luyện theo chương" — chỉ là dữ liệu thuần, an toàn
 * để import từ Client Component (không kéo generator / đáp án vào bundle trình duyệt).
 *
 *  - Giải tích: 4 chương, khớp tiền tố mã dạng của generator ("1.3" → Chương 1).
 *  - Đại số tuyến tính: 6 chương theo docs/specs/cau_truc_sinh_de_dai_so_tuyen_tinh.md
 *    (Ma trận đề chuẩn: cột "Chương" của 16 câu).
 */

export interface ExamChapter {
  /** "1".."6" — khóa lưu trong exam_attempts.chapter_keys. */
  key: string;
  /** "Chương 1". */
  label: string;
  title: string;
}

export const EXAM_MODES = ["standard", "chapters"] as const;
export type ExamMode = (typeof EXAM_MODES)[number];

/** Số chương tối đa có thể chọn trong một đề (giới hạn cứng, khớp CHECK của migration). */
export const MAX_CHAPTER_KEYS = 10;

const chapter = (key: string, title: string): ExamChapter => ({ key, label: `Chương ${key}`, title });

export const EXAM_CHAPTERS: Readonly<Record<string, readonly ExamChapter[]>> = {
  "giai-tich": [
    chapter("1", "Hàm số một biến"),
    chapter("2", "Hàm nhiều biến"),
    chapter("3", "Phương trình vi phân"),
    chapter("4", "Phương trình sai phân"),
  ],
  "dai-so-tuyen-tinh": [
    chapter("1", "Ma trận và Định thức"),
    chapter("2", "Ma trận nghịch đảo – Hạng ma trận"),
    chapter("3", "Hệ phương trình tuyến tính"),
    chapter("4", "Cơ sở, số chiều của không gian tuyến tính"),
    chapter("5", "Biểu diễn tuyến tính – Ánh xạ tuyến tính"),
    chapter("6", "Giá trị riêng – Vectơ riêng và Chéo hóa"),
  ],
};

/** Các chương của môn; null nếu môn chưa hỗ trợ đề theo chương. */
export function examChaptersOf(subjectSlug: string): readonly ExamChapter[] | null {
  return EXAM_CHAPTERS[subjectSlug] ?? null;
}

/**
 * Chuẩn hóa danh sách chương người dùng chọn: bỏ trùng, xếp theo thứ tự trong
 * danh mục. Trả về null nếu rỗng, quá nhiều hoặc có khóa không thuộc môn.
 */
export function normalizeChapterKeys(subjectSlug: string, keys: readonly string[]): string[] | null {
  const chapters = examChaptersOf(subjectSlug);
  if (!chapters || keys.length === 0 || keys.length > MAX_CHAPTER_KEYS) return null;
  const wanted = new Set(keys);
  if ([...wanted].some((k) => !chapters.some((c) => c.key === k))) return null;
  return chapters.filter((c) => wanted.has(c.key)).map((c) => c.key);
}

/** "Chương 1, Chương 3" — tên ngắn các chương đã chọn (theo thứ tự danh mục). */
export function chapterListLabel(subjectSlug: string, keys: readonly string[]): string {
  const chapters = examChaptersOf(subjectSlug) ?? [];
  const known = chapters.filter((c) => keys.includes(c.key));
  const unknown = keys.filter((k) => !chapters.some((c) => c.key === k));
  return [...known.map((c) => c.label), ...unknown.map((k) => `Chương ${k}`)].join(", ");
}

/**
 * Nhãn của một lượt thi để ghi lên tiêu đề phòng thi / lịch sử làm bài:
 * null với đề thi thử chuẩn, "Đề luyện theo chương: Chương 1, Chương 3" với đề theo chương.
 */
export function examLabelOf(subjectSlug: string, mode: string | null | undefined, keys: readonly string[] | null | undefined): string | null {
  if (mode !== "chapters" || !keys || keys.length === 0) return null;
  return `Đề luyện theo chương: ${chapterListLabel(subjectSlug, keys)}`;
}
