/**
 * Lắp đề theo blueprint của môn từ một trong ba nguồn (`EngineType`):
 *
 *  - "bank":      bốc ngẫu nhiên từ ngân hàng câu hỏi (giữ nguyên hành vi cũ);
 *  - "generator": sinh MỚI HOÀN TOÀN mọi câu bằng ma trận generator của môn —
 *                 thiếu câu cho một Phần là lỗi cấu hình (ném GeneratorError);
 *  - "hybrid":    sinh theo ma trận generator trước, phần còn thiếu bù từ ngân hàng.
 *
 * Mỗi câu sinh ra được kiểm tra bằng `assertValidQuestion` (UUID, không NaN /
 * undefined, 4 phương án khác nhau, qua schema zod); generator lỗi ngẫu nhiên
 * sẽ được thử lại vài lần với tham số mới trước khi bỏ cuộc.
 *
 * Chống lặp câu: cả đề dùng chung một `Set` các stem đã chuẩn hóa; câu sinh ra
 * trùng stem được sinh lại (tối đa 20 lần, mỗi lần một seed con mới).
 *
 * Thứ tự câu: trong TỪNG Phần, câu được xếp "Dễ → Khó, trộn ngẫu nhiên mọi
 * chương" (xem order.ts) thay vì theo thứ tự chương của ma trận đề.
 *
 * Code thuần, không I/O — chỉ được gọi ở server vì kết quả chứa đáp án.
 */
import { buildSections } from "../exam/blueprint";
import type { GeneratedMetadata } from "../schemas";
import type { EngineType, ExamBlueprint, ExamSection } from "../types/exam";
import type { QuestionType, UnifiedQuestion } from "../types/question";
import { orderByDifficulty } from "./order";
import { createRng, type Rng } from "./random";
import { GeneratorError, type GeneratorSuite, type QuestionGenerator } from "./types";
import { assertValidQuestion, normalizeStem } from "./validate";

export interface GeneratedQuestion {
  /** Mã generator đã sinh câu này (ví dụ "gt-1.3"), lưu kèm snapshot. */
  generatorId: string;
  question: UnifiedQuestion;
  /**
   * Thông tin để dựng lại đúng câu này khi xử lý báo lỗi. Biết seed là suy ra được
   * đáp án → chỉ lưu trong answer_snapshot, không gửi xuống client.
   */
  metadata?: GeneratedMetadata;
}

export interface AssembleOptions {
  subjectSlug: string;
  blueprint: ExamBlueprint;
  engine: EngineType;
  /** Ma trận generator của môn; null khi môn chưa có generator. */
  suite: GeneratorSuite | null;
  /** Ngân hàng câu hỏi đã xuất bản (chỉ cần id và loại). */
  bankPool: { id: string; type: QuestionType }[];
  /** Nguồn ngẫu nhiên cho generator. */
  rng: Rng;
  /** Sinh UUID cho từng câu được tạo. */
  newId: () => string;
  /** Xáo ngân hàng; null = giữ thứ tự ngân hàng (chế độ xem trước). */
  bankRandom?: (() => number) | null;
  /** Số lần thử lại tối đa cho mỗi câu khi generator lỗi. */
  maxAttempts?: number;
  /**
   * Số lần sinh lại tối đa khi câu vừa sinh trùng stem (mặc định 20). Hết lượt thì
   * chấp nhận câu cuối cùng — lắp đề không bao giờ treo kể cả khi ma trận rất hẹp.
   */
  maxDuplicateRetries?: number;
  /**
   * Thứ tự câu trong từng Phần: "difficulty" (mặc định) = Dễ → Khó, trộn mọi chương;
   * "plan" = đúng thứ tự ma trận đề (chỉ dùng cho kiểm thử / gỡ lỗi).
   */
  ordering?: "difficulty" | "plan";
}

export interface AssembledExam {
  sections: ExamSection[];
  /** Các câu do generator sinh ra (kèm đáp án) — cần lưu snapshot. */
  generated: GeneratedQuestion[];
}

const DEFAULT_MAX_ATTEMPTS = 8;
/** Số lần sinh lại tối đa khi câu vừa sinh trùng stem với câu đã có. */
export const MAX_DUPLICATE_RETRIES = 20;

export interface GenerateOptions extends Pick<AssembleOptions, "rng" | "newId" | "subjectSlug" | "maxAttempts"> {
  /** Stem (đã chuẩn hóa bằng `normalizeStem`) không được trùng. */
  avoidStems?: ReadonlySet<string>;
  /** Số lần sinh lại tối đa khi trùng stem (mặc định 20). */
  maxDuplicateRetries?: number;
}

/** Seed con 32-bit rút từ rng cha — mỗi lần sinh lại vì trùng dùng một luồng tham số mới. */
function childRng(parent: Rng): Rng {
  return createRng(Math.floor(parent.next() * 0x100000000) >>> 0);
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Sinh và kiểm tra MỘT câu (thử lại tối đa `maxAttempts` lần nếu generator lỗi). */
function generateValid(generator: QuestionGenerator, slot: number, rng: Rng, options: GenerateOptions): UnifiedQuestion {
  const max = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < max; attempt++) {
    try {
      const question = generator.generate({ rng, slot, id: options.newId(), subjectSlug: options.subjectSlug });
      if (question.type !== generator.type) {
        throw new GeneratorError(`Generator ${generator.id} trả về loại ${question.type}, cần ${generator.type}`);
      }
      assertValidQuestion(question);
      return question;
    } catch (error) {
      lastError = error;
    }
  }
  const reason = lastError instanceof Error ? lastError.message : String(lastError);
  throw new GeneratorError(`Generator ${generator.id} không sinh được câu hợp lệ sau ${max} lần thử: ${reason}`);
}

/**
 * Sinh MỘT câu bằng `generator` và kiểm tra hợp lệ. Nếu stem trùng một stem trong
 * `avoidStems`, sinh lại tối đa `maxDuplicateRetries` lần, mỗi lần với một seed con
 * mới. Dùng chung cho lắp đề và chế độ luyện tập theo dạng.
 */
export function generateQuestion(generator: QuestionGenerator, slot: number, options: GenerateOptions): UnifiedQuestion {
  let question = generateValid(generator, slot, options.rng, options);
  const avoid = options.avoidStems;
  if (!avoid || avoid.size === 0) return question;
  const retries = options.maxDuplicateRetries ?? MAX_DUPLICATE_RETRIES;
  for (let retry = 0; retry < retries && avoid.has(normalizeStem(question.stem)); retry++) {
    question = generateValid(generator, slot, childRng(options.rng), options);
  }
  return question;
}

export function assembleExam(options: AssembleOptions): AssembledExam {
  const { blueprint, engine, suite, bankPool } = options;
  const bankRandom = options.bankRandom === undefined ? Math.random : options.bankRandom;

  if (engine === "generator" && !suite) {
    throw new GeneratorError(`Môn "${options.subjectSlug}" chưa có bộ generator.`);
  }
  if (engine === "bank" || !suite) {
    // "hybrid" khi chưa có generator → dùng toàn bộ ngân hàng.
    return { sections: buildSections(blueprint, bankPool, bankRandom), generated: [] };
  }

  const generated: GeneratedQuestion[] = [];
  const sections: ExamSection[] = [];
  // Stem đã dùng trong đề (chuẩn hóa) — chống trùng câu trong cùng một đề.
  const usedStems = new Set<string>();
  const ordering = options.ordering ?? "difficulty";
  const usedBank = new Set<string>();
  // Con trỏ trên ma trận của từng loại câu — đi tiếp qua nhiều Phần cùng loại.
  const cursors = new Map<QuestionType, { index: number; used: number }>();
  // Thứ tự câu của từng generator trong đề (để luân phiên biến thể).
  const slots = new Map<string, number>();

  for (const part of blueprint.parts) {
    const partGenerated: GeneratedQuestion[] = [];
    const plan = suite.plans[part.type] ?? [];
    const cursor = cursors.get(part.type) ?? { index: 0, used: 0 };
    cursors.set(part.type, cursor);

    while (partGenerated.length < part.count && cursor.index < plan.length) {
      const item = plan[cursor.index];
      if (cursor.used >= item.count) {
        cursor.index++;
        cursor.used = 0;
        continue;
      }
      const slot = slots.get(item.generator.id) ?? 0;
      const question = generateQuestion(item.generator, slot, { ...options, avoidStems: usedStems });
      usedStems.add(normalizeStem(question.stem));
      slots.set(item.generator.id, slot + 1);
      cursor.used++;
      partGenerated.push({ generatorId: item.generator.id, question });
    }

    const ordered =
      ordering === "plan"
        ? partGenerated
        : orderByDifficulty(
            partGenerated,
            (g) => ({ key: g.generatorId, difficulty: g.question.difficulty }),
            options.rng.next,
          );
    generated.push(...ordered);
    const ids = ordered.map((g) => g.question.id);

    const missing = part.count - ids.length;
    if (missing > 0) {
      if (engine === "generator") {
        throw new GeneratorError(
          `Ma trận generator của môn "${options.subjectSlug}" thiếu ${missing} câu loại ${part.type} cho Phần ${part.key}.`,
        );
      }
      const candidates = bankPool.filter((q) => q.type === part.type && !usedBank.has(q.id));
      const ordered = bankRandom ? shuffle(candidates, bankRandom) : candidates;
      for (const q of ordered.slice(0, missing)) {
        usedBank.add(q.id);
        ids.push(q.id);
      }
    }

    if (ids.length === 0) continue;
    sections.push({ key: part.key, title: part.title, type: part.type, scoring: part.scoring, questionIds: ids });
  }

  return { sections, generated };
}

/** Tổng số câu mỗi loại mà ma trận generator cung cấp. */
export function suiteCapacity(suite: GeneratorSuite): Partial<Record<QuestionType, number>> {
  const out: Partial<Record<QuestionType, number>> = {};
  for (const [type, plan] of Object.entries(suite.plans) as [QuestionType, GeneratorSuite["plans"][QuestionType]][]) {
    out[type] = (plan ?? []).reduce((sum, item) => sum + item.count, 0);
  }
  return out;
}
