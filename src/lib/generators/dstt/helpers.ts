/**
 * Hạ tầng dùng chung cho bộ sinh đề Đại số tuyến tính (dstt):
 *  - định nghĩa generator theo DẠNG có nhiều BIẾN THỂ (variant) và trả kèm các
 *    "dữ kiện kiểm chứng" (Fact) để kiểm thử đối chiếu chéo bằng matrix.ts;
 *  - dựng câu mcq / true_false / short_answer từ bản nháp;
 *  - "câu" của ma trận đề (Câu 13–16) bốc từ một hoặc nhiều dạng;
 *  - tiện ích LaTeX (ma trận, hệ phương trình, tập hợp) và sinh ma trận ngẫu nhiên đẹp.
 *
 * Mọi tính toán dùng `Rational` (không float); số thực chỉ xuất hiện ở answer_key.
 */
import { formatTerms } from "../../math/latexFormat";
import * as M from "../../math/matrix";
import type { Matrix, Vector } from "../../math/matrix";
import { fromSamples, type Poly } from "../../math/polynomial";
import { Rational, type RationalLike } from "../../math/rational";
import {
  OPTION_KEYS,
  STATEMENT_KEYS,
  type McqQuestion,
  type OptionKey,
  type ShortAnswerKey,
  type ShortAnswerQuestion,
  type ShortAnswerSpec,
  type StatementKey,
  type TrueFalseQuestion,
  type UnifiedQuestion,
} from "../../types/question";
import { pickDistractors } from "../mcq";
import type { Rng } from "../random";
import { GeneratorError, type GeneratorContext, type QuestionGenerator } from "../types";

export const SUBJECT_SLUG = "dai-so-tuyen-tinh";
export const tex = String.raw;

/** Công thức inline. */
export const m = (s: string) => `$${s}$`;
/** Công thức display (đứng riêng một dòng). */
export const dm = (s: string) => `$$${s}$$`;

// =============================================================================
// Dữ kiện kiểm chứng (chỉ dùng cho kiểm thử, không lưu vào câu hỏi)
// =============================================================================

export type Fact =
  /** A·inverse = I. */
  | { kind: "inverse"; A: Matrix; inverse: Matrix }
  /** left·right = result. */
  | { kind: "product"; left: Matrix; right: Matrix; result: Matrix }
  /** A·x = b với nghiệm duy nhất x. */
  | { kind: "unique-solution"; A: Matrix; b: Vector; x: Vector }
  /** Tập nghiệm của Ax = b là point + span(directions). */
  | { kind: "affine"; A: Matrix; b: Vector; point: Vector; directions: Vector[] }
  /** A·P = P·D (D đường chéo hoặc khối Jordan), P khả nghịch. */
  | { kind: "similar"; A: Matrix; P: Matrix; D: Matrix }
  | { kind: "det"; A: Matrix; value: Rational }
  | { kind: "rank"; A: Matrix; value: number }
  /** Các giá trị riêng của A (kể cả bội). */
  | { kind: "eigenvalues"; A: Matrix; values: Rational[] }
  /** det(λI − A) có các hệ số `monic` (bậc cao → thấp). */
  | { kind: "charpoly"; A: Matrix; monic: Rational[] };

export interface Built<Q extends UnifiedQuestion = UnifiedQuestion> {
  question: Q;
  variant: string;
  facts: Fact[];
}

/** Generator theo dạng: có danh sách biến thể và trả kèm dữ kiện kiểm chứng. */
export interface DsttGenerator<Q extends UnifiedQuestion = UnifiedQuestion> extends QuestionGenerator<Q> {
  readonly variants: readonly string[];
  build(ctx: GeneratorContext, variant?: string): Built<Q>;
}

interface GeneratorInfo {
  /** "dstt-I.1" ... "dstt-III.5". */
  id: string;
  /** "I.1" ... "III.5". */
  code: string;
  title: string;
  topic: string;
  /** Độ khó mặc định của dạng. */
  difficulty: 1 | 2 | 3;
  /** Độ khó riêng của từng biến thể (ghi đè `difficulty`; bản nháp vẫn có thể ghi đè tiếp). */
  levels?: Readonly<Record<string, 1 | 2 | 3>>;
}

function chooseVariant(names: readonly string[], ctx: GeneratorContext, variant?: string): string {
  if (variant === undefined) return ctx.rng.pick(names);
  if (!names.includes(variant)) throw new GeneratorError(`Biến thể không tồn tại: ${variant}`);
  return variant;
}

function baseQuestion(info: GeneratorInfo, ctx: GeneratorContext, variant: string, difficulty?: 1 | 2 | 3) {
  return {
    id: ctx.id,
    subjectSlug: ctx.subjectSlug,
    topic: info.topic,
    difficulty: difficulty ?? info.levels?.[variant] ?? info.difficulty,
    tags: [info.id, `${info.id}:${variant}`],
  };
}

// ---------------------------------------------------------------------------
// Phần I — trắc nghiệm 4 lựa chọn
// ---------------------------------------------------------------------------

export interface McqDraft {
  stem: string;
  correct: string;
  /** Phương án nhiễu theo thứ tự ưu tiên (lỗi sai phổ biến trước). */
  distractors: string[];
  solution: string;
  difficulty?: 1 | 2 | 3;
  facts?: Fact[];
}

export function defineMcq(
  info: GeneratorInfo & { variants: Record<string, (rng: Rng) => McqDraft> },
): DsttGenerator<McqQuestion> {
  const names = Object.keys(info.variants);
  const build = (ctx: GeneratorContext, variant?: string): Built<McqQuestion> => {
    const v = chooseVariant(names, ctx, variant);
    const draft = info.variants[v](ctx.rng);
    const distractors = pickDistractors(draft.correct, draft.distractors);
    const ordered = ctx.rng.shuffle([draft.correct, ...distractors]);
    const options = Object.fromEntries(OPTION_KEYS.map((key, i) => [key, ordered[i]])) as Record<OptionKey, string>;
    const question: McqQuestion = {
      ...baseQuestion(info, ctx, v, draft.difficulty),
      type: "mcq",
      stem: draft.stem,
      options,
      answerKey: { correct: OPTION_KEYS[ordered.indexOf(draft.correct)] },
      solution: draft.solution,
    };
    return { question, variant: v, facts: draft.facts ?? [] };
  };
  return {
    id: info.id,
    code: info.code,
    title: info.title,
    type: "mcq",
    topic: info.topic,
    variants: names,
    build,
    generate: (ctx) => build(ctx).question,
  };
}

// ---------------------------------------------------------------------------
// Phần II — đúng/sai: mỗi mệnh đề có một phiên bản ĐÚNG và một phiên bản SAI
// ---------------------------------------------------------------------------

export interface StatementVersion {
  text: string;
  /** Giải thích (vì sao Đúng / Sai), có LaTeX. */
  explain: string;
}

export interface StatementPair {
  T: StatementVersion;
  F: StatementVersion;
}

export interface TrueFalseDraft {
  stem: string;
  /** Phần lời giải chung (tính toán từ dữ kiện gốc) trước khi xét từng ý. */
  intro: string;
  statements: [StatementPair, StatementPair, StatementPair, StatementPair];
  difficulty?: 1 | 2 | 3;
  facts?: Fact[];
}

/** 14 mẫu Đúng/Sai có ít nhất một ý Đúng và một ý Sai. */
const TRUTH_PATTERNS: boolean[][] = Array.from({ length: 16 }, (_, mask) =>
  STATEMENT_KEYS.map((_, i) => ((mask >> i) & 1) === 1),
).filter((p) => p.some(Boolean) && !p.every(Boolean));

export function defineTrueFalse(
  info: GeneratorInfo & { variants: Record<string, (rng: Rng) => TrueFalseDraft> },
): DsttGenerator<TrueFalseQuestion> {
  const names = Object.keys(info.variants);
  const build = (ctx: GeneratorContext, variant?: string): Built<TrueFalseQuestion> => {
    const v = chooseVariant(names, ctx, variant);
    const draft = info.variants[v](ctx.rng);
    const pattern = ctx.rng.pick(TRUTH_PATTERNS);
    const statements = {} as Record<StatementKey, string>;
    const correct = {} as Record<StatementKey, boolean>;
    const lines: string[] = [draft.intro];
    STATEMENT_KEYS.forEach((key, i) => {
      const truth = pattern[i];
      const version = truth ? draft.statements[i].T : draft.statements[i].F;
      if (normalizeText(draft.statements[i].T.text) === normalizeText(draft.statements[i].F.text)) {
        throw new GeneratorError(`Mệnh đề ${key}: hai phiên bản Đúng/Sai trùng nhau`);
      }
      statements[key] = version.text;
      correct[key] = truth;
      lines.push(`**${key}) ${truth ? "Đúng" : "Sai"}.** ${version.explain}`);
    });
    const question: TrueFalseQuestion = {
      ...baseQuestion(info, ctx, v, draft.difficulty),
      type: "true_false",
      stem: draft.stem,
      statements,
      answerKey: { correct },
      solution: lines.join("\n\n"),
    };
    return { question, variant: v, facts: draft.facts ?? [] };
  };
  return {
    id: info.id,
    code: info.code,
    title: info.title,
    type: "true_false",
    topic: info.topic,
    variants: names,
    build,
    generate: (ctx) => build(ctx).question,
  };
}

function normalizeText(s: string): string {
  return s.replace(/\s+/g, "");
}

// ---------------------------------------------------------------------------
// Phần III — trả lời ngắn
// ---------------------------------------------------------------------------

export interface ShortAnswerDraft {
  stem: string;
  spec: ShortAnswerSpec;
  answerKey: ShortAnswerKey;
  solution: string;
  difficulty?: 1 | 2 | 3;
  facts?: Fact[];
}

export function defineShortAnswer(
  info: GeneratorInfo & { variants: Record<string, (rng: Rng) => ShortAnswerDraft> },
): DsttGenerator<ShortAnswerQuestion> {
  const names = Object.keys(info.variants);
  const build = (ctx: GeneratorContext, variant?: string): Built<ShortAnswerQuestion> => {
    const v = chooseVariant(names, ctx, variant);
    const draft = info.variants[v](ctx.rng);
    if (draft.spec.subtype !== draft.answerKey.subtype) {
      throw new GeneratorError(`spec.subtype ${draft.spec.subtype} khác answerKey.subtype ${draft.answerKey.subtype}`);
    }
    const question = {
      ...baseQuestion(info, ctx, v, draft.difficulty),
      type: "short_answer",
      stem: draft.stem,
      spec: draft.spec,
      answerKey: draft.answerKey,
      solution: draft.solution,
    } as ShortAnswerQuestion;
    return { question, variant: v, facts: draft.facts ?? [] };
  };
  return {
    id: info.id,
    code: info.code,
    title: info.title,
    type: "short_answer",
    topic: info.topic,
    variants: names,
    build,
    generate: (ctx) => build(ctx).question,
  };
}

// ---------------------------------------------------------------------------
// "Câu" của ma trận đề: bốc ngẫu nhiên một (dạng, biến thể) trong danh sách cho phép
// ---------------------------------------------------------------------------

export interface SlotChoice {
  generator: DsttGenerator;
  variants: readonly string[];
}

export function defineSlot(spec: {
  id: string;
  code: string;
  title: string;
  type: UnifiedQuestion["type"];
  choices: SlotChoice[];
}): DsttGenerator {
  for (const choice of spec.choices) {
    if (choice.generator.type !== spec.type) {
      throw new GeneratorError(`${spec.id}: dạng ${choice.generator.id} không phải loại ${spec.type}`);
    }
    for (const v of choice.variants) {
      if (!choice.generator.variants.includes(v)) {
        throw new GeneratorError(`${spec.id}: ${choice.generator.id} không có biến thể ${v}`);
      }
    }
  }
  const names = spec.choices.flatMap((c) => c.variants.map((v) => `${c.generator.code}:${v}`));
  const build = (ctx: GeneratorContext, variant?: string): Built => {
    let choice: SlotChoice;
    let inner: string;
    if (variant === undefined) {
      // Chọn dạng trước (đồng đều giữa các dạng), rồi chọn biến thể của dạng đó.
      choice = ctx.rng.pick(spec.choices);
      inner = ctx.rng.pick(choice.variants);
    } else {
      const [code, v] = variant.split(":");
      const found = spec.choices.find((c) => c.generator.code === code && c.variants.includes(v));
      if (!found) throw new GeneratorError(`${spec.id}: không có biến thể ${variant}`);
      choice = found;
      inner = v;
    }
    const built = choice.generator.build(ctx, inner);
    const question = { ...built.question, tags: [...(built.question.tags ?? []), spec.id] } as UnifiedQuestion;
    return { question, variant: `${choice.generator.code}:${inner}`, facts: built.facts };
  };
  return {
    id: spec.id,
    code: spec.code,
    title: spec.title,
    type: spec.type,
    topic: spec.title,
    variants: names,
    build,
    generate: (ctx) => build(ctx).question,
  };
}

// =============================================================================
// LaTeX
// =============================================================================

export const num = (r: RationalLike) => Rational.from(r).toLatex();

/** Số trong phép nhân/cộng: số âm đặt trong ngoặc. */
export const pn = (r: RationalLike) => {
  const v = Rational.from(r);
  return v.sign < 0 ? `\\left(${v.toLatex()}\\right)` : v.toLatex();
};

export function pmatTex(rows: readonly (readonly string[])[]): string {
  return tex`\begin{pmatrix} ${rows.map((r) => r.join(" & ")).join(tex` \\ `)} \end{pmatrix}`;
}

export function vmatTex(rows: readonly (readonly string[])[]): string {
  return tex`\begin{vmatrix} ${rows.map((r) => r.join(" & ")).join(tex` \\ `)} \end{vmatrix}`;
}

export const pmat = (A: Matrix) => pmatTex(A.map((r) => r.map(num)));
export const vmat = (A: Matrix) => vmatTex(A.map((r) => r.map(num)));
/** Ma trận bổ sung [A | b] (đường kẻ dọc trước cột cuối). */
export function augTex(A: Matrix, extra = 1): string {
  const n = A[0].length - extra;
  const spec = `${"c".repeat(n)}|${"c".repeat(extra)}`;
  return tex`\left(\begin{array}{${spec}} ${A.map((r) => r.map(num).join(" & ")).join(tex` \\ `)} \end{array}\right)`;
}

/** Bộ tọa độ (1, -2, 3); có phân số thì dùng ngoặc co giãn. */
export function tup(v: readonly RationalLike[]): string {
  const body = v.map(num).join(", ");
  return /frac/.test(body) ? tex`\left(${body}\right)` : `(${body})`;
}

/** Vectơ cột. */
export const colv = (v: readonly RationalLike[]) => pmatTex(v.map((x) => [num(x)]));
/** Vectơ hàng dạng ma trận 1×n. */
export const rowv = (v: readonly RationalLike[]) => pmatTex([v.map(num)]);

/** Tập hợp sắp tăng dần, bỏ trùng: \{-1; 2\}. */
export function setTex(values: readonly RationalLike[]): string {
  return tex`\{${uniqueSorted(values).map(num).join("; ")}\}`;
}

export function uniqueSorted(values: readonly RationalLike[]): Rational[] {
  const out: Rational[] = [];
  for (const v of values.map((x) => Rational.from(x)).sort((a, b) => a.compare(b))) {
    if (!out.some((o) => o.equals(v))) out.push(v);
  }
  return out;
}

/** Tổ hợp tuyến tính gọn: lin([2, -1, 0], ["x", "y", "z"]) = "2x - y". */
export function lin(coefs: readonly RationalLike[], vars: readonly string[]): string {
  return formatTerms(coefs.map((c, i) => ({ coef: c, body: vars[i] })));
}

/** Biểu thức bậc nhất c·t + k theo tham số t (dùng cho phần tử ma trận chứa tham số). */
export function affineTex(c: RationalLike, k: RationalLike, variable: string): string {
  return formatTerms([
    { coef: c, body: variable },
    { coef: k, body: "" },
  ]);
}

export const vars = (n: number, letter = "x") => Array.from({ length: n }, (_, i) => `${letter}_${i + 1}`);
export const XYZ = ["x", "y", "z", "t"];

/** Hệ phương trình dạng cases từ ma trận hệ số và vế phải. */
export function systemTex(A: Matrix, b: readonly (Rational | string)[], names: readonly string[]): string {
  const lines = A.map((r, i) => {
    const left = lin(r, names);
    const right = typeof b[i] === "string" ? (b[i] as string) : num(b[i] as Rational);
    return `${left} = ${right}`;
  });
  return tex`\begin{cases} ${lines.join(tex` \\ `)} \end{cases}`;
}

/** Hệ chứa tham số: hệ số dạng {c, k} = c·t + k. */
export function paramSystemTex(PM: ParamMatrix, b: readonly string[], names: readonly string[], variable: string): string {
  const lines = PM.map((r, i) => {
    const terms: string[] = [];
    r.forEach((e, j) => {
      const c = Rational.from(e.c);
      const k = Rational.from(e.k);
      if (c.isZero() && k.isZero()) return;
      let term: string;
      let negative = false;
      if (c.isZero()) {
        negative = k.sign < 0;
        term = formatTerms([{ coef: k.abs(), body: names[j] }]);
      } else if (k.isZero()) {
        negative = c.sign < 0;
        term = formatTerms([{ coef: c.abs(), body: `${variable} ${names[j]}` }]);
      } else {
        term = tex`\left(${affineTex(c, k, variable)}\right)${names[j]}`;
      }
      terms.push(terms.length === 0 ? `${negative ? "-" : ""}${term}` : `${negative ? "-" : "+"} ${term}`);
    });
    return `${terms.length ? terms.join(" ") : "0"} = ${b[i]}`;
  });
  return tex`\begin{cases} ${lines.join(tex` \\ `)} \end{cases}`;
}

/** Dạng tích k(t − r₁)^{m₁}(t − r₂)^{m₂}… từ danh sách nghiệm (kể cả bội). */
export function factoredTex(roots: readonly Rational[], variable: string, leading: RationalLike = 1): string {
  const groups: { root: Rational; mult: number }[] = [];
  for (const r of [...roots].sort((a, b) => a.compare(b))) {
    const last = groups.at(-1);
    if (last && last.root.equals(r)) last.mult++;
    else groups.push({ root: r, mult: 1 });
  }
  const body = groups
    .map(({ root, mult }) => {
      const factor = root.isZero() ? variable : `\\left(${affineTex(1, root.neg(), variable)}\\right)`;
      return mult === 1 ? factor : `${factor}^${mult}`;
    })
    .join("");
  const k = Rational.from(leading);
  if (k.equals(1)) return body || "1";
  if (k.equals(-1)) return `-${body}`;
  return `${k.toLatex()}${body}`;
}

/** Tên ma trận nhân hệ số: k = 1 → "B", k = −1 → "-B", k = 3 → "3B". */
export function scaledName(k: RationalLike, name: string): string {
  return formatTerms([{ coef: k, body: name }]);
}

// =============================================================================
// Ma trận chứa tham số (phần tử dạng c·t + k)
// =============================================================================

export interface LinEntry {
  c: number;
  k: number;
}
export type ParamMatrix = LinEntry[][];

export function paramMatrix(base: Matrix, positions: readonly [number, number][], coef = 1): ParamMatrix {
  return base.map((r, i) =>
    r.map((x, j) => ({ c: positions.some(([a, b]) => a === i && b === j) ? coef : 0, k: x.toNumber() })),
  );
}

export function evalParam(PM: ParamMatrix, t: RationalLike): Matrix {
  const v = Rational.from(t);
  return PM.map((r) => r.map((e) => v.mul(e.c).add(e.k)));
}

export function paramTex(PM: ParamMatrix, variable: string): string[][] {
  return PM.map((r) => r.map((e) => affineTex(e.c, e.k, variable)));
}

/** det(PM(t)) dưới dạng đa thức theo t (nội suy chính xác). */
export function paramDet(PM: ParamMatrix): Poly {
  return fromSamples((t) => M.det(evalParam(PM, t)), PM.length);
}

// =============================================================================
// Sinh ngẫu nhiên
// =============================================================================

export function intVector(rng: Rng, n: number, lo: number, hi: number): Vector {
  return Array.from({ length: n }, () => Rational.of(rng.int(lo, hi)));
}

export function nonZeroVector(rng: Rng, n: number, lo: number, hi: number): Vector {
  for (let i = 0; i < 100; i++) {
    const v = intVector(rng, n, lo, hi);
    if (!M.isZeroVector(v)) return v;
  }
  throw new GeneratorError("Không sinh được vectơ khác 0");
}

export function intMatrix(rng: Rng, rows: number, cols: number, lo: number, hi: number): Matrix {
  return Array.from({ length: rows }, () => intVector(rng, cols, lo, hi));
}

/** Lặp sinh cho tới khi thỏa điều kiện (rejection sampling tất định theo rng). */
export function retry<T>(make: () => T | null, label: string, attempts = 4000): T {
  for (let i = 0; i < attempts; i++) {
    const v = make();
    if (v !== null) return v;
  }
  throw new GeneratorError(`Không sinh được ${label} sau ${attempts} lần thử`);
}

/** Số phần tử khác 0. */
export function nonZeroCount(A: Matrix): number {
  return A.flat().filter((x) => !x.isZero()).length;
}

/**
 * Ma trận nguyên n×n có det = ±1 (nên nghịch đảo cũng nguyên), phần tử |aᵢⱼ| ≤ maxEntry,
 * không quá "thưa" (để không lộ cấu trúc tam giác/hoán vị).
 */
export function unimodular(rng: Rng, n: number, maxEntry = 4, maxInverseEntry = 12): Matrix {
  return retry(() => {
    const L = M.identity(n).map((r, i) => r.map((x, j) => (j < i ? Rational.of(rng.int(-2, 2)) : x)));
    const U = M.identity(n).map((r, i) =>
      r.map((x, j) => (j > i ? Rational.of(rng.int(-2, 2)) : i === j ? Rational.of(rng.sign()) : x)),
    );
    const LU = M.multiply(L, U);
    const A = rng.shuffle(LU);
    if (M.maxAbs(A) > maxEntry || nonZeroCount(A) < n * n - n + 1) return null;
    if (M.maxAbs(M.inverse(A)) > maxInverseEntry) return null;
    return A;
  }, `ma trận ${n}×${n} có det = ±1`);
}

/** Ma trận nguyên ngẫu nhiên có det thuộc tập cho trước. */
export function withDet(rng: Rng, n: number, dets: readonly number[], lo = -3, hi = 4, minNonZero?: number): Matrix {
  const need = minNonZero ?? n * n - n;
  return retry(() => {
    const A = intMatrix(rng, n, n, lo, hi);
    if (nonZeroCount(A) < need) return null;
    const d = M.det(A);
    return dets.includes(d.toNumber()) ? A : null;
  }, `ma trận ${n}×${n} có det ∈ {${dets.join(", ")}}`);
}

/** Ma trận nguyên khả nghịch có |det| ≤ maxDet. */
export function invertible(rng: Rng, n: number, lo: number, hi: number, maxDet = 60): Matrix {
  return retry(() => {
    const A = intMatrix(rng, n, n, lo, hi);
    if (nonZeroCount(A) < n * n - n) return null;
    const d = Math.abs(M.det(A).toNumber());
    return d !== 0 && d <= maxDet ? A : null;
  }, `ma trận ${n}×${n} khả nghịch`);
}

/**
 * Ma trận m×n hạng đúng r: r hàng độc lập + (m − r) hàng là tổ hợp tuyến tính
 * nguyên của chúng, rồi xáo thứ tự hàng.
 */
export function matrixWithRank(rng: Rng, rows: number, cols: number, r: number, maxEntry = 12): Matrix {
  return retry(() => {
    const base = intMatrix(rng, r, cols, -3, 4);
    if (M.rank(base) !== r || nonZeroCount(base) < r * cols - r) return null;
    const extra = Array.from({ length: rows - r }, () => {
      const coefs = Array.from({ length: r }, () => Rational.of(rng.int(-2, 2)));
      if (coefs.every((c) => c.isZero())) coefs[0] = Rational.ONE;
      return M.linearCombination(coefs, base);
    });
    const A = rng.shuffle([...base, ...extra]);
    if (M.maxAbs(A) > maxEntry || M.rank(A) !== r) return null;
    if (A.some((row) => M.isZeroVector(row))) return null;
    return A;
  }, `ma trận ${rows}×${cols} hạng ${r}`);
}

/** A = P·D·P⁻¹ nguyên (P có det = ±1) với phần tử không quá maxEntry. */
export function similarTo(rng: Rng, D: Matrix, maxEntry = 9): { A: Matrix; P: Matrix } {
  const n = D.length;
  // Khoảng cách giữa các giá trị riêng càng lớn thì phần tử của PDP⁻¹ càng lớn:
  // nới giới hạn theo độ chênh để luôn sinh được (vẫn giữ số nhỏ khi có thể).
  const diag = D.map((r, i) => r[i].toNumber());
  const spread = Math.max(...diag) - Math.min(...diag);
  const limit = Math.max(maxEntry, spread + 3);
  let attempt = 0;
  return retry(() => {
    attempt++;
    const P = unimodular(rng, n, 2, 5);
    const A = M.product(P, D, M.inverse(P));
    const relaxed = attempt > 300;
    const cap = relaxed ? limit : maxEntry;
    // Giá trị riêng 0 bội cao cho ma trận hạng thấp, thường có nhiều số 0: nới yêu cầu.
    const minNonZero = relaxed ? n * n - 2 * n + 1 : n * n - n;
    if (M.maxAbs(A) > cap || nonZeroCount(A) < minNonZero) return null;
    return { A, P };
  }, "ma trận đồng dạng");
}

/** Cặp giá trị riêng nguyên khác nhau trong [lo, hi] cách nhau không quá maxGap. */
export function eigenPair(rng: Rng, lo: number, hi: number, maxGap = 5): [number, number] {
  return retry(() => {
    const [a, b] = distinctInts(rng, 2, lo, hi);
    return Math.abs(a - b) <= maxGap ? [a, b] : null;
  }, "cặp giá trị riêng");
}

/** Khối Jordan 3×3 kiểu [[a,1,0],[0,a,0],[0,0,b]] (không chéo hóa được). */
export function jordanAAB(a: number, b: number): Matrix {
  return M.matrix([
    [a, 1, 0],
    [0, a, 0],
    [0, 0, b],
  ]);
}

/** Chọn k số nguyên đôi một khác nhau trong [lo, hi]. */
export function distinctInts(rng: Rng, k: number, lo: number, hi: number, exclude: readonly number[] = []): number[] {
  const pool: number[] = [];
  for (let v = lo; v <= hi; v++) if (!exclude.includes(v)) pool.push(v);
  if (pool.length < k) throw new GeneratorError("Không đủ số để chọn");
  return rng.shuffle(pool).slice(0, k);
}

// =============================================================================
// Trình bày lời giải
// =============================================================================

/** Chuỗi phép biến đổi sơ cấp: A ~ bậc thang. */
export function echelonLine(A: Matrix, augmentedCols = 0): string {
  const cols = A[0].length - augmentedCols;
  const E = M.integerEchelon(A, cols);
  const show = (X: Matrix) => (augmentedCols > 0 ? augTex(X, augmentedCols) : pmat(X));
  return dm(tex`${show(A)} \longrightarrow ${show(E)}`);
}

export function nonZeroRows(A: Matrix): number {
  return A.filter((r) => !M.isZeroVector(r)).length;
}

/** Đáp án số → chuỗi phương án `$...$`. */
export const opt = (s: string) => m(s);

/** Ghép các dòng lời giải thành đoạn văn. */
export const lines = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join("\n\n");

/** Đáp án short-answer từ Rational. */
export const toNum = (r: RationalLike) => Rational.from(r).toNumber();
export const toNums = (v: readonly RationalLike[]) => v.map(toNum);
export const toNumMatrix = (A: Matrix) => M.toNumbers(A);

/** Hai đa thức (Rational[]) bằng nhau. */
export function polyEquals(p: Poly, q: Poly): boolean {
  return p.length === q.length && p.every((x, i) => x.equals(q[i]));
}

/** Viết đa thức det(A − λI) = (−1)ⁿ det(λI − A) từ hệ số monic. */
export function signedCharPoly(monic: readonly Rational[]): Rational[] {
  const n = monic.length - 1;
  return n % 2 === 0 ? monic.slice() : monic.map((c) => c.neg());
}
