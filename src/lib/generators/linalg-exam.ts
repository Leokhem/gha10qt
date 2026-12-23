/**
 * Ráp đề Đại số tuyến tính từ bộ sinh vô hạn (`src/lib/math/linear-algebra`) thành
 * định dạng chung của phòng thi: ExamSection + UnifiedQuestion.
 *
 * Chỉ gọi ở server: câu sinh ra chứa đáp án và lời giải.
 */
import type { LinalgExamOptions } from "../exam/linalg-options";
import { parseNumber } from "../grading/number";
import { generateLinearAlgebraExam } from "../math/linear-algebra/exam-generator";
import type { Chapter, GeneratedItem } from "../math/linear-algebra/types";
import type { ExamBlueprint, ExamSection } from "../types/exam";
import { STATEMENT_KEYS, type QuestionType, type StatementKey, type UnifiedQuestion } from "../types/question";
import type { AssembledExam, GeneratedQuestion } from "./engine";
import { GeneratorError } from "./types";
import { assertValidQuestion } from "./validate";

export const LINALG_CHAPTER_TITLE: Record<Chapter, string> = {
  matrix_determinant: "Ma trận và định thức",
  linear_system: "Hệ phương trình tuyến tính",
  vector_space: "Không gian vectơ",
  linear_map_eigen: "Ánh xạ tuyến tính và trị riêng",
  euclid: "Không gian Euclid",
};

/** Đổi một câu của bộ sinh sang UnifiedQuestion hợp lệ; ném GeneratorError nếu không đổi được. */
export function linalgQuestion(item: GeneratedItem, id: string, subjectSlug: string): UnifiedQuestion {
  const question = toQuestion(item, id, subjectSlug);
  assertValidQuestion(question);
  return question;
}

function toQuestion(item: GeneratedItem, id: string, subjectSlug: string): UnifiedQuestion {
  const { chapter, difficulty } = item.metadata;
  const base = {
    id,
    subjectSlug,
    stem: item.stem,
    solution: item.solution,
    topic: LINALG_CHAPTER_TITLE[chapter],
    difficulty: difficulty === "hard" ? (3 as const) : (2 as const),
    tags: [difficulty, chapter],
  };
  switch (item.part) {
    case "part1_mcq":
      return { ...base, type: "mcq", options: item.options, answerKey: { correct: item.correct } };
    case "part2_tf": {
      const correct = Object.fromEntries(STATEMENT_KEYS.map((k, i) => [k, item.answers[i]])) as Record<StatementKey, boolean>;
      return { ...base, type: "true_false", statements: item.statements, answerKey: { correct } };
    }
    case "part3_short": {
      const value = item.answerType === "SCALAR" ? parseNumber(item.answer) : null;
      if (value === null) throw new GeneratorError(`${item.metadata.templateId}: đáp án "${item.answer}" không phải một số.`);
      return {
        ...base,
        type: "short_answer",
        spec: { subtype: "scalar" },
        answerKey: { subtype: "scalar", value },
      };
    }
  }
}

export async function assembleLinalgExam({
  subjectSlug,
  blueprint,
  options,
  seed,
  newId,
}: {
  subjectSlug: string;
  blueprint: ExamBlueprint;
  options: LinalgExamOptions;
  seed: number;
  newId: () => string;
}): Promise<AssembledExam> {
  const exam = await generateLinearAlgebraExam({
    difficulty: options.difficulty,
    includeEuclid: options.euclid !== "off",
    euclidOnly: options.euclid === "only",
    seed,
  });
  const items: Record<QuestionType, readonly GeneratedItem[]> = {
    mcq: exam.part1_mcq,
    true_false: exam.part2_tf,
    short_answer: exam.part3_short,
  };

  const generated: GeneratedQuestion[] = [];
  const sections = blueprint.parts.map((part): ExamSection => {
    const picked = items[part.type];
    if (picked.length !== part.count) {
      throw new GeneratorError(`Phần ${part.key} cần ${part.count} câu nhưng bộ sinh đề tạo ${picked.length} câu.`);
    }
    const questionIds = picked.map((item) => {
      const question = linalgQuestion(item, newId(), subjectSlug);
      const { templateId, seed: questionSeed, difficulty, part: examPart, isEuclid } = item.metadata;
      generated.push({
        generatorId: templateId,
        question,
        metadata: { templateId, seed: questionSeed, difficulty, part: examPart, isEuclid },
      });
      return question.id;
    });
    return { key: part.key, title: part.title, type: part.type, scoring: part.scoring, questionIds };
  });
  return { sections, generated };
}
