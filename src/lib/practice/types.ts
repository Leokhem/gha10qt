/**
 * Kiểu dữ liệu của chế độ Luyện tập theo chương / dạng bài — an toàn để import
 * từ Client Component (chỉ là kiểu, không kéo generator vào bundle trình duyệt).
 */
import type { QuestionResult } from "../types/exam";
import type { PublicQuestion, QuestionType, UnifiedQuestion } from "../types/question";

/** Một dạng bài = một generator của môn. */
export interface PracticeTopic {
  /** Mã generator, ví dụ "gt-3.2" hoặc "dstt-III.2". */
  id: string;
  /** Mã dạng trong đặc tả, ví dụ "3.2" hoặc "III.2". */
  code: string;
  title: string;
  type: QuestionType;
}

/** Một chương (Giải tích) hoặc một Phần (Đại số tuyến tính). */
export interface PracticeChapter {
  /** "1".."4" hoặc "I".."III". */
  key: string;
  /** "Chương 3", "Phần III". */
  label: string;
  title: string;
  topics: PracticeTopic[];
}

/**
 * Vé của một câu luyện tập: đủ để server sinh lại ĐÚNG câu đó khi chấm, nên
 * đáp án không bao giờ phải gửi xuống trình duyệt trước khi bấm "Kiểm tra".
 */
export interface PracticeTicket {
  generatorId: string;
  seed: number;
  /** Slot (0..5) đã dùng khi sinh — quyết định nhánh biến thể của generator. */
  slot: number;
  /** Băm nội dung câu hỏi — phát hiện câu sinh lại khác câu đã hiển thị (sau khi cập nhật generator). */
  fingerprint: string;
}

export interface PracticeQuestionPayload {
  question: PublicQuestion;
  ticket: PracticeTicket;
  /** Khóa stem đã chuẩn hóa — client gửi lại khóa của 5 câu gần nhất để tránh lặp câu. */
  stemKey: string;
  topic: PracticeTopic & { chapterLabel: string; chapterTitle: string };
}

export interface PracticeCheckPayload {
  result: QuestionResult;
  /** Câu hỏi đầy đủ kèm đáp án và lời giải — chỉ gửi sau khi đã chấm. */
  question: UnifiedQuestion;
}
