/**
 * Định dạng số và dựng chuỗi LaTeX cho đáp án / bài làm ở trang Xem lại.
 * Bài làm của sinh viên luôn được parse thành số trước khi đưa vào LaTeX,
 * nên không có chuỗi tùy ý nào của người dùng lọt vào KaTeX.
 */
import { isBlank, parseNumber } from "../grading/number";
import type { SectionScoring } from "../types/exam";
import type {
  ComparisonOp,
  ShortAnswerKey,
  ShortAnswerResponse,
  ShortAnswerSpec,
} from "../types/question";

/** 0.25 → "0,25" (kiểu Việt Nam). */
export function formatScore(value: number, digits = 2): string {
  return value.toLocaleString("vi-VN", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

/** "0,5 đ/câu" hoặc "1 ý: 0,1 đ · 2 ý: 0,25 đ · 3 ý: 0,5 đ · 4 ý: 1 đ". */
export function scoringLabel(scoring: SectionScoring): string {
  if (scoring.kind === "per_question") return `${formatScore(scoring.points)} đ/câu`;
  return scoring.scale
    .slice(1)
    .map((points, i) => `${i + 1} ý: ${formatScore(points)} đ`)
    .join(" · ");
}

/** Tìm phân số p/q (q ≤ maxDen) bằng đúng value (sai số dấu phẩy động), hoặc null. */
function asSimpleFraction(value: number, maxDen = 1000): { num: number; den: number } | null {
  for (let den = 1; den <= maxDen; den++) {
    const num = Math.round(value * den);
    if (Math.abs(value - num / den) <= 1e-9 * Math.max(1, Math.abs(value))) return { num, den };
  }
  return null;
}

/** Mẫu chỉ có ước nguyên tố 2 và 5 và tối đa 3 chữ số thập phân → viết thập phân gọn được. */
function isShortDecimal(den: number): boolean {
  let d = den;
  let twos = 0;
  let fives = 0;
  while (d % 2 === 0) {
    d /= 2;
    twos++;
  }
  while (d % 5 === 0) {
    d /= 5;
    fives++;
  }
  return d === 1 && Math.max(twos, fives) <= 3;
}

/**
 * Số → LaTeX, dùng dấu phẩy thập phân `{,}`. Phân số không viết gọn được dạng
 * thập phân (1/3, −2/3, 5/8 ...) hiển thị bằng `\frac` thay vì 0,333333.
 */
export function texNumber(value: number): string {
  if (!Number.isFinite(value)) return "\\text{?}";
  const fraction = Number.isInteger(value) ? null : asSimpleFraction(value);
  if (fraction && !isShortDecimal(fraction.den)) {
    return `${fraction.num < 0 ? "-" : ""}\\frac{${Math.abs(fraction.num)}}{${fraction.den}}`;
  }
  const rounded = Math.round(value * 1e6) / 1e6;
  return String(Object.is(rounded, -0) ? 0 : rounded).replace(".", "{,}");
}

function texCell(raw: string, blankAsZero = false): string {
  if (isBlank(raw)) return blankAsZero ? "0" : "\\square";
  const v = parseNumber(raw);
  return v === null ? "\\text{?}" : texNumber(v);
}

const OP_TEX: Record<ComparisonOp, string> = {
  "<": "<",
  "<=": "\\le",
  ">": ">",
  ">=": "\\ge",
  "=": "=",
  "!=": "\\ne",
};

export const OP_LABEL: Record<ComparisonOp, string> = {
  "<": "<",
  "<=": "≤",
  ">": ">",
  ">=": "≥",
  "=": "=",
  "!=": "≠",
};

function safeIdent(name: string): string {
  // Tên biến lấy từ đề (do giảng viên nhập), vẫn lọc cho chắc.
  return name.replace(/[^A-Za-z0-9_\\]/g, "") || "x";
}

function pmatrix(rows: string[][]): string {
  return `\\begin{pmatrix} ${rows.map((r) => r.join(" & ")).join(" \\\\ ")} \\end{pmatrix}`;
}

function texVector(values: string[], orientation: "row" | "column" = "row"): string {
  return orientation === "column"
    ? pmatrix(values.map((v) => [v]))
    : `\\left( ${values.join(",\\ ")} \\right)`;
}

/** Dựng biểu thức affine c + a₁t₁ + a₂t₂ ... gọn gàng. */
function texAffine(constant: number, coefficients: number[], parameters: string[]): string {
  const terms: string[] = [];
  coefficients.forEach((a, j) => {
    if (Math.abs(a) < 1e-12) return;
    const p = safeIdent(parameters[j] ?? `t_${j + 1}`);
    const abs = Math.abs(a);
    const coef = abs === 1 ? "" : texNumber(abs);
    terms.push(`${a < 0 ? "-" : "+"} ${coef}${p}`);
  });
  const hasConst = Math.abs(constant) > 1e-12;
  if (!hasConst && terms.length === 0) return "0";
  let out = hasConst ? texNumber(constant) : "";
  for (const t of terms) {
    if (out === "") out = t.startsWith("+ ") ? t.slice(2) : `-${t.slice(2)}`;
    else out += ` ${t}`;
  }
  return out;
}

function texParametric(variables: string[], parameters: string[], point: number[], directions: number[][]): string {
  const lines = variables.map((v, i) =>
    `${safeIdent(v)} = ${texAffine(point[i] ?? 0, directions.map((d) => d[i] ?? 0), parameters)}`,
  );
  const params = parameters.map(safeIdent).join(", ");
  return `\\begin{cases} ${lines.join(" \\\\ ")} \\end{cases} \\quad (${params} \\in \\mathbb{R})`;
}

function texClauses(variable: string, clauses: { op: ComparisonOp; value: string }[], combinator: "and" | "or"): string {
  const v = safeIdent(variable);
  const parts = clauses
    .filter((c) => !isBlank(c.value))
    .map((c) => `${v} ${OP_TEX[c.op]} ${texCell(c.value)}`);
  if (parts.length === 0) return "";
  return parts.join(combinator === "and" ? " \\ \\text{và}\\ " : " \\ \\text{hoặc}\\ ");
}

/** LaTeX cho đáp án đúng của câu trả lời ngắn. */
export function texForKey(spec: ShortAnswerSpec, key: ShortAnswerKey): string {
  switch (key.subtype) {
    case "scalar":
      return texNumber(key.value) + (spec.subtype === "scalar" && spec.unit ? `\\ \\text{${spec.unit.replace(/[{}\\$]/g, "")}}` : "");
    case "matrix":
      return pmatrix(key.value.map((r) => r.map(texNumber)));
    case "vector":
      return texVector(key.value.map(texNumber), spec.subtype === "vector" ? spec.orientation : "row");
    case "condition":
      return texClauses(
        spec.subtype === "condition" ? spec.variable : "m",
        key.clauses.map((c) => ({ op: c.op, value: String(c.value) })),
        key.combinator,
      );
    case "parametric":
      if (spec.subtype !== "parametric") return "";
      return texParametric(spec.variables, spec.parameters, key.point, key.directions);
  }
}

/** LaTeX cho bài làm của sinh viên (chuỗi rỗng nếu bỏ trống). */
export function texForResponse(spec: ShortAnswerSpec, response: ShortAnswerResponse | undefined): string {
  if (!response || response.subtype !== spec.subtype) return "";
  switch (response.subtype) {
    case "scalar":
      return isBlank(response.value) ? "" : texCell(response.value);
    case "matrix":
      if (response.cells.flat().every(isBlank)) return "";
      // Ma trận đường chéo: ô ngoài đường chéo bỏ trống hiển thị 0 (đúng như cách chấm).
      const diagonal = spec.subtype === "matrix" && spec.diagonal === true;
      return pmatrix(response.cells.map((r, i) => r.map((c, j) => texCell(c, diagonal && i !== j))));
    case "vector":
      if (response.components.every(isBlank)) return "";
      return texVector(
        response.components.map((c) => texCell(c)),
        spec.subtype === "vector" ? spec.orientation : "row",
      );
    case "condition":
      return texClauses(spec.subtype === "condition" ? spec.variable : "m", response.clauses, response.combinator);
    case "parametric": {
      if (spec.subtype !== "parametric" || response.rows.flat().every(isBlank)) return "";
      const num = (raw: string | undefined) => (raw === undefined || isBlank(raw) ? 0 : parseNumber(raw));
      const rows = response.rows.map((r) => r.map((c) => num(c)));
      if (rows.some((r) => r.some((v) => v === null))) return "\\text{(có ô không đọc được)}";
      const values = rows as number[][];
      const point = values.map((r) => r[0] ?? 0);
      const directions = spec.parameters.map((_, j) => values.map((r) => r[j + 1] ?? 0));
      return texParametric(spec.variables, spec.parameters, point, directions);
    }
  }
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Ho_Chi_Minh",
  });
}
