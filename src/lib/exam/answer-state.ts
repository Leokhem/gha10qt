/**
 * Helper an toàn cho client: tạo câu trả lời rỗng, xác định trạng thái
 * "chưa làm / làm một phần / đã làm" để tô màu thanh điều hướng.
 */
import {
  STATEMENT_KEYS,
  type PublicQuestion,
  type QuestionResponse,
  type ShortAnswerSpec,
} from "../types/question";

export type AnswerState = "empty" | "partial" | "complete";

const filled = (s: string) => s.trim() !== "";

function emptyShortAnswer(spec: ShortAnswerSpec): QuestionResponse {
  switch (spec.subtype) {
    case "scalar":
      return { type: "short_answer", subtype: "scalar", value: "" };
    case "matrix":
      return {
        type: "short_answer",
        subtype: "matrix",
        cells: Array.from({ length: spec.rows }, () => new Array<string>(spec.cols).fill("")),
      };
    case "vector":
      return {
        type: "short_answer",
        subtype: "vector",
        components: new Array<string>(spec.dimension).fill(""),
      };
    case "condition":
      return {
        type: "short_answer",
        subtype: "condition",
        clauses: [{ op: "=", value: "" }],
        combinator: "and",
      };
    case "parametric":
      return {
        type: "short_answer",
        subtype: "parametric",
        rows: spec.variables.map(() => new Array<string>(spec.parameters.length + 1).fill("")),
      };
  }
}

export function emptyResponse(question: PublicQuestion): QuestionResponse {
  switch (question.type) {
    case "mcq":
      return { type: "mcq", choice: null };
    case "true_false":
      return { type: "true_false", values: {} };
    case "short_answer":
      return emptyShortAnswer(question.spec);
  }
}

/** Trả về câu trả lời hiện có nếu khớp loại/kích thước, ngược lại tạo mới. */
export function responseFor(question: PublicQuestion, response?: QuestionResponse): QuestionResponse {
  if (!response || response.type !== question.type) return emptyResponse(question);
  if (response.type === "short_answer" && question.type === "short_answer") {
    if (response.subtype !== question.spec.subtype) return emptyResponse(question);
  }
  return response;
}

export function answerState(question: PublicQuestion, response?: QuestionResponse): AnswerState {
  if (!response || response.type !== question.type) return "empty";
  const ratio = (done: number, total: number): AnswerState =>
    done === 0 ? "empty" : done >= total ? "complete" : "partial";

  switch (response.type) {
    case "mcq":
      return response.choice ? "complete" : "empty";
    case "true_false":
      return ratio(
        STATEMENT_KEYS.filter((k) => response.values[k] !== undefined).length,
        STATEMENT_KEYS.length,
      );
    case "short_answer":
      switch (response.subtype) {
        case "scalar":
          return filled(response.value) ? "complete" : "empty";
        case "matrix": {
          const cells = response.cells.flat();
          if (question.type === "short_answer" && question.spec.subtype === "matrix" && question.spec.diagonal) {
            // Ma trận đường chéo: ô ngoài đường chéo bỏ trống = 0, chỉ cần điền đủ đường chéo.
            const size = Math.min(question.spec.rows, question.spec.cols);
            const diagonal = Array.from({ length: size }, (_, i) => response.cells[i]?.[i] ?? "");
            const done = diagonal.filter(filled).length;
            if (done === size) return "complete";
            return cells.some(filled) ? "partial" : "empty";
          }
          return ratio(cells.filter(filled).length, cells.length);
        }
        case "vector":
          return ratio(response.components.filter(filled).length, response.components.length);
        case "condition":
          return response.clauses.some((c) => filled(c.value)) ? "complete" : "empty";
        case "parametric":
          // Ô trống được hiểu là 0 nên chỉ cần có ít nhất một ô.
          return response.rows.flat().some(filled) ? "complete" : "empty";
      }
  }
}
