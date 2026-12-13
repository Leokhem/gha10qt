/**
 * Bộ chấm điểm thuần (không I/O) — chạy ở server khi nộp bài.
 */
import type {
  AttemptResult,
  ExamSection,
  QuestionResult,
  QuestionResultStatus,
  SectionScoring,
} from "../types/exam";
import {
  STATEMENT_KEYS,
  type AnswerSheet,
  type ConditionClause,
  type MatrixKey,
  type QuestionResponse,
  type ShortAnswerKey,
  type ShortAnswerResponse,
  type StatementKey,
  type UnifiedQuestion,
} from "../types/question";
import { clausesToSet, setsEqual } from "./intervals";
import { isParallel, sameAffineSet } from "./linalg";
import { DEFAULT_TOLERANCE, approxEqual, isBlank, parseNumber, roundScore } from "./number";

type Verdict = "correct" | "incorrect" | "unanswered";

export function maxPointsFor(scoring: SectionScoring): number {
  return scoring.kind === "per_question" ? scoring.points : scoring.scale[4];
}

// ---------------------------------------------------------------------------
// Short answer
// ---------------------------------------------------------------------------

/** Parse một dãy ô; null nếu có ô không đọc được, "blank" nếu tất cả trống. */
function parseCells(cells: string[], blankAsZero = false): number[] | null | "blank" {
  if (cells.every(isBlank)) return "blank";
  const values: number[] = [];
  for (const c of cells) {
    if (isBlank(c)) {
      if (!blankAsZero) return null;
      values.push(0);
      continue;
    }
    const v = parseNumber(c);
    if (v === null) return null;
    values.push(v);
  }
  return values;
}

function allClose(a: number[], b: number[], tol: ShortAnswerKey["tolerance"]): boolean {
  return a.length === b.length && a.every((x, i) => approxEqual(x, b[i], tol));
}

/**
 * Ma trận đường chéo không phân biệt thứ tự (ví dụ diag(1, 1, 7) ≡ diag(7, 1, 1)):
 *  - mọi phần tử ngoài đường chéo chính phải bằng 0 (ô bỏ trống được hiểu là 0),
 *  - mọi ô trên đường chéo phải được điền,
 *  - multiset các phần tử trên đường chéo khớp đáp án (so sau khi sắp xếp tăng dần,
 *    đây cũng là cách ghép cặp tối ưu cho sai số trên một trục số).
 * Kích thước đã được kiểm tra trước khi gọi.
 */
function matchesUnorderedDiagonal(key: MatrixKey, cells: string[][]): boolean {
  const diagonal: number[] = [];
  for (let i = 0; i < cells.length; i++) {
    for (let j = 0; j < cells[i].length; j++) {
      const raw = cells[i][j];
      if (i !== j) {
        if (isBlank(raw)) continue;
        const v = parseNumber(raw);
        if (v === null || !approxEqual(v, 0, key.tolerance)) return false;
        continue;
      }
      const v = parseNumber(raw);
      if (v === null) return false;
      diagonal.push(v);
    }
  }
  const expected = key.value.map((row, i) => row[i]).filter((v) => v !== undefined);
  if (expected.length !== diagonal.length) return false;
  const byValue = (a: number, b: number) => a - b;
  return allClose(diagonal.sort(byValue), expected.sort(byValue), key.tolerance);
}

export function gradeShortAnswer(key: ShortAnswerKey, response: ShortAnswerResponse | undefined): Verdict {
  if (!response) return "unanswered";
  if (response.subtype !== key.subtype) return "incorrect";

  switch (key.subtype) {
    case "scalar": {
      const r = response as Extract<ShortAnswerResponse, { subtype: "scalar" }>;
      if (isBlank(r.value)) return "unanswered";
      const v = parseNumber(r.value);
      return v !== null && approxEqual(v, key.value, key.tolerance) ? "correct" : "incorrect";
    }

    case "matrix": {
      const r = response as Extract<ShortAnswerResponse, { subtype: "matrix" }>;
      if (r.cells.flat().every(isBlank)) return "unanswered";
      const rows = key.value.length;
      const cols = key.value[0]?.length ?? 0;
      if (r.cells.length !== rows || r.cells.some((row) => row.length !== cols)) return "incorrect";
      if (key.unorderedDiagonal) return matchesUnorderedDiagonal(key, r.cells) ? "correct" : "incorrect";
      const flat = parseCells(r.cells.flat());
      if (flat === null || flat === "blank") return "incorrect";
      return allClose(flat, key.value.flat(), key.tolerance) ? "correct" : "incorrect";
    }

    case "vector": {
      const r = response as Extract<ShortAnswerResponse, { subtype: "vector" }>;
      const v = parseCells(r.components);
      if (v === "blank") return "unanswered";
      if (v === null || v.length !== key.value.length) return "incorrect";
      if (key.acceptScalarMultiple) {
        const eps = key.tolerance?.abs ?? DEFAULT_TOLERANCE.abs;
        return isParallel(v, key.value, eps) ? "correct" : "incorrect";
      }
      return allClose(v, key.value, key.tolerance) ? "correct" : "incorrect";
    }

    case "condition": {
      const r = response as Extract<ShortAnswerResponse, { subtype: "condition" }>;
      const filled = r.clauses.filter((c) => !isBlank(c.value));
      if (filled.length === 0) return "unanswered";
      const clauses: ConditionClause[] = [];
      for (const c of filled) {
        const value = parseNumber(c.value);
        if (value === null) return "incorrect";
        clauses.push({ op: c.op, value });
      }
      const expected = clausesToSet(key.clauses, key.combinator);
      const actual = clausesToSet(clauses, r.combinator);
      return setsEqual(actual, expected, key.tolerance) ? "correct" : "incorrect";
    }

    case "parametric": {
      const r = response as Extract<ShortAnswerResponse, { subtype: "parametric" }>;
      const nVars = key.point.length;
      const nParams = key.directions.length;
      if (r.rows.flat().every(isBlank)) return "unanswered";
      if (r.rows.length !== nVars) return "incorrect";

      // Ô trống trong bảng tham số được hiểu là 0 (x = t → hằng số bỏ trống).
      const parsed: number[][] = [];
      for (const row of r.rows) {
        const values = parseCells(row, true);
        if (values === null) return "incorrect";
        parsed.push(values === "blank" ? new Array(row.length).fill(0) : values);
      }
      const point = parsed.map((row) => row[0] ?? 0);
      const width = Math.max(nParams, ...parsed.map((row) => row.length - 1));
      const directions = Array.from({ length: width }, (_, j) => parsed.map((row) => row[j + 1] ?? 0));

      if (key.mode === "exact") {
        return allClose(point, key.point, key.tolerance) &&
          directions.length === nParams &&
          directions.every((d, j) => allClose(d, key.directions[j], key.tolerance))
          ? "correct"
          : "incorrect";
      }
      const eps = key.tolerance?.abs ?? DEFAULT_TOLERANCE.abs;
      return sameAffineSet(key.point, key.directions, point, directions, eps) ? "correct" : "incorrect";
    }
  }
}

// ---------------------------------------------------------------------------
// Một câu hỏi
// ---------------------------------------------------------------------------

export function gradeQuestion(
  question: UnifiedQuestion,
  response: QuestionResponse | undefined,
  scoring: SectionScoring,
): QuestionResult {
  const maxPoints = maxPointsFor(scoring);
  const base = { questionId: question.id, maxPoints };
  const matching = response && response.type === question.type ? response : undefined;

  const fromVerdict = (verdict: Verdict): QuestionResult => ({
    ...base,
    status: verdict,
    points: verdict === "correct" ? maxPoints : 0,
  });

  switch (question.type) {
    case "mcq": {
      const r = matching as Extract<QuestionResponse, { type: "mcq" }> | undefined;
      if (!r?.choice) return fromVerdict("unanswered");
      return fromVerdict(r.choice === question.answerKey.correct ? "correct" : "incorrect");
    }

    case "true_false": {
      const r = matching as Extract<QuestionResponse, { type: "true_false" }> | undefined;
      const statements: Partial<Record<StatementKey, boolean | null>> = {};
      let answered = 0;
      let correct = 0;
      for (const k of STATEMENT_KEYS) {
        const v = r?.values[k];
        if (v === undefined) {
          statements[k] = null;
          continue;
        }
        answered++;
        const ok = v === question.answerKey.correct[k];
        statements[k] = ok;
        if (ok) correct++;
      }
      const points =
        scoring.kind === "true_false_scale"
          ? scoring.scale[correct]
          : correct === STATEMENT_KEYS.length
            ? scoring.points
            : 0;
      let status: QuestionResultStatus;
      if (answered === 0) status = "unanswered";
      else if (correct === STATEMENT_KEYS.length) status = "correct";
      else if (points > 0) status = "partial";
      else status = "incorrect";
      return { ...base, status, points, statements };
    }

    case "short_answer": {
      const r = matching as ShortAnswerResponse | undefined;
      return fromVerdict(gradeShortAnswer(question.answerKey, r));
    }
  }
}

// ---------------------------------------------------------------------------
// Cả bài thi
// ---------------------------------------------------------------------------

export function gradeAttempt(
  sections: ExamSection[],
  questions: Map<string, UnifiedQuestion>,
  answers: AnswerSheet,
): AttemptResult {
  const results: Record<string, QuestionResult> = {};
  const sectionResults = sections.map((section) => {
    let score = 0;
    let maxScore = 0;
    for (const id of section.questionIds) {
      const question = questions.get(id);
      const maxPoints = maxPointsFor(section.scoring);
      maxScore += maxPoints;
      if (!question) {
        // Câu hỏi đã bị xóa khỏi ngân hàng: không tính điểm, không trừ tổng.
        maxScore -= maxPoints;
        continue;
      }
      const result = gradeQuestion(question, answers[id], section.scoring);
      results[id] = result;
      score += result.points;
    }
    return { key: section.key, score: roundScore(score), maxScore: roundScore(maxScore) };
  });

  return {
    score: roundScore(sectionResults.reduce((s, r) => s + r.score, 0)),
    maxScore: roundScore(sectionResults.reduce((s, r) => s + r.maxScore, 0)),
    sections: sectionResults,
    questions: results,
  };
}
