/**
 * Chuyển đổi giữa hàng `questions` trong database và UnifiedQuestion.
 *   content    ↔ phần public (stem + options | statements | spec)
 *   answer_key ↔ answerKey (server-only)
 */
import {
  mcqContentSchema,
  mcqKeySchema,
  shortAnswerContentSchema,
  shortAnswerKeySchema,
  trueFalseContentSchema,
  trueFalseKeySchema,
} from "../schemas";
import type { Json } from "../supabase/database.types";
import type {
  PublicQuestion,
  QuestionMeta,
  QuestionType,
  ShortAnswerQuestion,
  UnifiedQuestion,
} from "../types/question";

export interface QuestionRowPublic {
  id: string;
  type: string;
  content: Json;
  topic: string | null;
  difficulty: number | null;
  tags: string[] | null;
}

export interface QuestionRowFull extends QuestionRowPublic {
  answer_key: Json;
  solution: string | null;
}

function meta(row: QuestionRowPublic, subjectSlug: string): Omit<QuestionMeta, "stem"> {
  const difficulty = row.difficulty === 1 || row.difficulty === 2 || row.difficulty === 3 ? row.difficulty : null;
  return { id: row.id, subjectSlug, topic: row.topic, difficulty, tags: row.tags ?? [] };
}

export function toPublicQuestion(row: QuestionRowPublic, subjectSlug: string): PublicQuestion {
  const base = meta(row, subjectSlug);
  switch (row.type as QuestionType) {
    case "mcq":
      return { ...base, type: "mcq", ...mcqContentSchema.parse(row.content) };
    case "true_false":
      return { ...base, type: "true_false", ...trueFalseContentSchema.parse(row.content) };
    case "short_answer": {
      const content = shortAnswerContentSchema.parse(row.content);
      return { ...base, type: "short_answer", stem: content.stem, spec: content.spec } as PublicQuestion;
    }
    default:
      throw new Error(`Loại câu hỏi không hợp lệ: ${row.type}`);
  }
}

export function toUnifiedQuestion(row: QuestionRowFull, subjectSlug: string): UnifiedQuestion {
  const pub = toPublicQuestion(row, subjectSlug);
  const solution = row.solution ?? "";
  switch (pub.type) {
    case "mcq":
      return { ...pub, solution, answerKey: mcqKeySchema.parse(row.answer_key) };
    case "true_false":
      return { ...pub, solution, answerKey: trueFalseKeySchema.parse(row.answer_key) };
    case "short_answer": {
      const answerKey = shortAnswerKeySchema.parse(row.answer_key);
      if (answerKey.subtype !== pub.spec.subtype) {
        throw new Error(`answer_key.subtype không khớp spec.subtype ở câu ${row.id}`);
      }
      // Ô ngoài đường chéo bỏ trống = 0 phải nhất quán giữa giao diện (spec) và bộ chấm (answer_key).
      if (
        answerKey.subtype === "matrix" &&
        pub.spec.subtype === "matrix" &&
        Boolean(answerKey.unorderedDiagonal) !== Boolean(pub.spec.diagonal)
      ) {
        throw new Error(`spec.diagonal và answer_key.unorderedDiagonal phải đi cùng nhau ở câu ${row.id}`);
      }
      return { ...pub, solution, answerKey } as ShortAnswerQuestion;
    }
  }
}

/** UnifiedQuestion → giá trị các cột để INSERT (dùng cho seed / công cụ nhập đề). */
export function toQuestionColumns(q: UnifiedQuestion) {
  const common = {
    id: q.id,
    type: q.type,
    solution: q.solution ?? "",
    topic: q.topic ?? null,
    difficulty: q.difficulty ?? null,
    tags: q.tags ?? [],
  };
  switch (q.type) {
    case "mcq":
      return { ...common, content: { stem: q.stem, options: q.options }, answer_key: q.answerKey };
    case "true_false":
      return { ...common, content: { stem: q.stem, statements: q.statements }, answer_key: q.answerKey };
    case "short_answer":
      return { ...common, content: { stem: q.stem, spec: q.spec }, answer_key: q.answerKey };
  }
}

/** Bỏ đáp án và lời giải — dùng khi cần gửi câu hỏi xuống client. */
export function stripAnswer(q: UnifiedQuestion): PublicQuestion {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { answerKey, solution, ...rest } = q;
  return rest as PublicQuestion;
}
