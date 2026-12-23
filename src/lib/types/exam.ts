import type {
  AnswerSheet,
  PublicQuestion,
  QuestionType,
  StatementKey,
  UnifiedQuestion,
} from "./question";

/** Cách tính điểm của một Phần. */
export type SectionScoring =
  | { kind: "per_question"; points: number }
  /** Thang điểm theo số mệnh đề đúng (0..4), ví dụ [0, 0.1, 0.25, 0.5, 1]. */
  | { kind: "true_false_scale"; scale: [number, number, number, number, number] };

export interface BlueprintPart {
  /** "I" | "II" | "III" ... */
  key: string;
  title: string;
  type: QuestionType;
  count: number;
  scoring: SectionScoring;
}

/** Cấu trúc đề của một môn (lưu trong subjects.exam_config). */
export interface ExamBlueprint {
  durationMinutes: number;
  parts: BlueprintPart[];
  /** Ghi chú nhỏ về barem hiển thị cạnh điểm, ví dụ "Barem tạm tính". */
  scoringNote?: string;
}

/**
 * Nguồn câu hỏi khi tạo đề (cột subjects.engine_type):
 *  - "bank": bốc ngẫu nhiên từ ngân hàng `questions`;
 *  - "generator": server tự sinh toàn bộ đề mới bằng bộ generator của môn;
 *  - "hybrid": sinh theo ma trận generator, thiếu đâu bù từ ngân hàng.
 */
export const ENGINE_TYPES = ["bank", "generator", "hybrid"] as const;
export type EngineType = (typeof ENGINE_TYPES)[number];

/** Một Phần của bài thi cụ thể — chụp lại từ blueprint lúc bắt đầu làm bài. */
export interface ExamSection {
  key: string;
  title: string;
  type: QuestionType;
  scoring: SectionScoring;
  questionIds: string[];
}

export type SubjectStatus = "active" | "coming_soon";

/** Ngôn ngữ giảng dạy của học phần (badge VI / EN). */
export const SUBJECT_LANGUAGES = ["vi", "en"] as const;
export type SubjectLanguage = (typeof SUBJECT_LANGUAGES)[number];

/** Tính năng nội dung của môn (cột subjects.features). */
export interface SubjectFeatures {
  hasLatex: boolean;
  hasCodeBlock: boolean;
  hasFlashcards: boolean;
}

export interface Subject {
  id: string;
  slug: string;
  name: string;
  semester: number;
  description: string;
  credits: number | null;
  status: SubjectStatus;
  engineType: EngineType;
  examConfig: ExamBlueprint | null;
  /** Mã học phần theo CTĐT, ví dụ "BS0.003.2". */
  code: string | null;
  nameEn: string | null;
  /** Khối kiến thức: DC (đại cương), CS (cơ sở ngành), CMN (chuyên môn ngành), CN (chuyên ngành). */
  block: string | null;
  language: SubjectLanguage;
  isElective: boolean;
  /** Các môn tự chọn cùng nhóm (ví dụ "HK3_OPT1") — sinh viên chọn 1 trong nhóm. */
  electiveGroup: string | null;
  /** Mã học phần học trước (nếu có). */
  prerequisiteCode: string | null;
  features: SubjectFeatures;
}

export type AttemptStatus = "in_progress" | "submitted";

export type QuestionResultStatus = "correct" | "partial" | "incorrect" | "unanswered";

export interface QuestionResult {
  questionId: string;
  status: QuestionResultStatus;
  points: number;
  maxPoints: number;
  /** Phần II: kết quả từng mệnh đề (true = đúng, false = sai, null = bỏ trống). */
  statements?: Partial<Record<StatementKey, boolean | null>>;
}

export interface SectionResult {
  key: string;
  score: number;
  maxScore: number;
}

export interface AttemptResult {
  score: number;
  maxScore: number;
  sections: SectionResult[];
  questions: Record<string, QuestionResult>;
}

export interface AttemptSummary {
  id: string;
  subjectSlug: string;
  subjectName: string;
  /** Null với đề thi thử chuẩn; "Đề luyện theo chương: Chương 1, Chương 3" với đề theo chương. */
  examLabel: string | null;
  status: AttemptStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  score: number | null;
  maxScore: number | null;
  /** Đang làm và còn hạn (tính ở server lúc tải trang). */
  isLive: boolean;
  remainingMs: number;
}

/** Dữ liệu cho Phòng thi — KHÔNG chứa đáp án. */
export interface ExamSession {
  attemptId: string;
  subject: { slug: string; name: string };
  /** Nhãn của đề, ví dụ ["Đề Khó"]; rỗng nếu môn không có lựa chọn đề. */
  labels: string[];
  /** Nhãn đề theo chương (null với đề chuẩn). */
  examLabel: string | null;
  startedAt: string;
  expiresAt: string;
  /** Giờ server lúc render, để client bù lệch đồng hồ. */
  serverNow: string;
  sections: ExamSection[];
  questions: PublicQuestion[];
  answers: AnswerSheet;
  isPreview: boolean;
}

/** Dữ liệu cho trang Xem lại — chỉ tạo ra sau khi đã nộp bài. */
export interface ReviewData {
  attemptId: string;
  subject: { slug: string; name: string };
  /** Nhãn đề theo chương (null với đề chuẩn). */
  examLabel: string | null;
  /** Ghi chú barem của môn (nếu có), hiển thị cạnh tổng điểm. */
  scoringNote: string | null;
  /** Nhãn của đề, ví dụ ["Đề Khó"]; rỗng nếu môn không có lựa chọn đề. */
  labels: string[];
  startedAt: string;
  submittedAt: string;
  sections: ExamSection[];
  questions: UnifiedQuestion[];
  answers: AnswerSheet;
  result: AttemptResult;
  isPreview: boolean;
}
