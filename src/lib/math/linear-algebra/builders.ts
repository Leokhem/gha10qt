/**
 * Khối dựng dữ kiện dùng chung cho nhiều template: ma trận / hệ phương trình chứa tham
 * số được sinh ngược từ dạng tam giác có nghiệm định trước, và các đoạn lời giải
 * (khai triển định thức, đưa về bậc thang) tính từ chính dữ kiện của đề.
 */
import {
  constant,
  augment,
  augmentedText,
  countParametric,
  evalPolyMatrix,
  factored,
  integerEchelon,
  isZeroVector,
  linear,
  maxPolyCoefficient,
  multiplyPolyMatrix,
  num,
  paramText,
  pmatrix,
  polyDet,
  randomUpper,
  rank,
  signed,
  sortedUnique,
  toPolyMatrix,
  transpose,
  type Matrix,
  type Poly,
  type PolyMatrix,
  type Vector,
  affine1,
  fromRoots,
} from "./matrix-utils";
import { rationalRoots } from "../polynomial";
import { Rational, type RationalLike } from "./rational";
import { dm, m, type Rng } from "./template-kit";

export const XYZ = ["x", "y", "z"] as const;
export const indexed = (letter: string, n: number): string[] =>
  Array.from({ length: n }, (_, i) => `${letter}_${i + 1}`);

export const sum = (values: readonly RationalLike[]): Rational =>
  values.reduce<Rational>((acc, x) => acc.add(x), Rational.ZERO);
export const productOf = (values: readonly RationalLike[]): Rational =>
  values.reduce<Rational>((acc, x) => acc.mul(x), Rational.ONE);
export const sumEntries = (A: Matrix): Rational => sum(A.flat());

/** "a + b + (-c)" — tổng viết tường minh, số âm trong ngoặc. */
export const sumText = (values: readonly RationalLike[]): string =>
  values.map((v, i) => (i === 0 ? num(v) : signed(v))).join(" + ");
export const productText = (values: readonly RationalLike[]): string =>
  values.map((v, i) => (i === 0 ? num(v) : signed(v))).join(" \\cdot ");

// =============================================================================
// Ma trận chứa tham số
// =============================================================================

export interface ParamMatrix {
  A: PolyMatrix;
  det: Poly;
  /** Các nghiệm phân biệt của det A = 0, tăng dần. */
  roots: Rational[];
}

/**
 * Ma trận vuông có định thức ±∏ diagonal(m), dựng ngược A = L·T·U rồi đổi hàng:
 * T tam giác trên có đường chéo cho trước, L và U tam giác đơn vị.
 * Trả về null nếu tham số xuất hiện quá ít hoặc hệ số quá lớn.
 */
export function paramMatrixFromDiagonal(rng: Rng, diagonal: readonly Poly[], minParametric = 3): ParamMatrix | null {
  const n = diagonal.length;
  const ones = Array<number>(n).fill(1);
  const T: PolyMatrix = toPolyMatrix(randomUpper(rng, ones, 2)).map((r, i) => r.map((p, j) => (i === j ? diagonal[i] : p)));
  const L = toPolyMatrix(transpose(randomUpper(rng, ones, 1)));
  const U = toPolyMatrix(randomUpper(rng, ones, 1));
  const A = rng.shuffle(multiplyPolyMatrix(multiplyPolyMatrix(L, T), U));
  if (maxPolyCoefficient(A) > 7 || countParametric(A) < minParametric) return null;
  if (A.flat().filter((p) => p.every((c) => c.isZero())).length > 2) return null;
  const det = polyDet(A);
  return { A, det, roots: sortedUnique(rationalRoots(det)) };
}

/** Lời giải: khai triển det A(t) theo hàng 1 rồi phân tích thành nhân tử. */
export function expandDeterminant(A: PolyMatrix, variable: string, name = "\\det A"): string {
  const wrap = (p: Poly) => {
    const text = paramText(p, variable);
    return /^-|\s/.test(text) ? `(${text})` : text;
  };
  const terms = A[0].flatMap((p, j) => {
    if (p.every((c) => c.isZero())) return [];
    const minor = polyDet(A.slice(1).map((r) => r.filter((_, c) => c !== j)));
    return [{ sign: j % 2 === 0 ? "+" : "-", text: `${wrap(p)} \\cdot ${wrap(minor)}` }];
  });
  const expanded = terms.map((t, i) => (i === 0 ? `${t.sign === "-" ? "-" : ""}${t.text}` : `${t.sign} ${t.text}`)).join(" ");
  const det = polyDet(A);
  return `Khai triển theo hàng thứ nhất: ${dm(`${name} = ${expanded} = ${factoredDet(det, variable)}`)}`;
}

/** `m^2 - 4m + 3 = (m - 1)(m - 3)` khi đa thức tách hoàn toàn trên Q. */
export function factoredDet(det: Poly, variable: string): string {
  const text = paramText(det, variable);
  const roots = rationalRoots(det);
  const product = factored(roots, variable, det[0]);
  // Bậc nhất hệ số ±1 thì không cần viết lại thành "(m - 1)".
  const trivial = product.replace(/[()]/g, "") === text;
  return roots.length === det.length - 1 && !trivial ? `${text} = ${product}` : text;
}

// =============================================================================
// Hệ phương trình
// =============================================================================

export type SystemKind = "unique" | "infinite" | "none";

export interface SystemRanks {
  kind: SystemKind;
  rankA: number;
  rankAugmented: number;
}

/** Phân loại hệ có ma trận bổ sung `augmented` (cột cuối là vế phải) theo Kronecker–Capelli. */
export function classifySystem(augmented: Matrix): SystemRanks {
  const unknowns = augmented[0].length - 1;
  const rankA = rank(augmented.map((r) => r.slice(0, -1)));
  const rankAugmented = rank(augmented);
  return { rankA, rankAugmented, kind: rankA < rankAugmented ? "none" : rankA < unknowns ? "infinite" : "unique" };
}

export interface ParamSystem {
  /** Ma trận bổ sung 3×4, phần tử là đa thức theo tham số. */
  rows: PolyMatrix;
  coefficients: PolyMatrix;
  det: Poly;
  /** Giá trị duy nhất của tham số để hệ có vô số nghiệm / vô nghiệm. */
  infinite: number;
  none: number;
}

const addMultiple = (target: Poly[], source: Poly[], k: number): Poly[] =>
  multiplyPolyMatrix([[constant(1), constant(k)]], [target, source])[0];

/**
 * Hệ 3 phương trình 3 ẩn chứa tham số có đúng hai giá trị đặc biệt: một làm hệ vô số
 * nghiệm, một làm hệ vô nghiệm. Mức khó: tham số nằm trên hai trụ và cả ở vế phải.
 */
export function randomParamSystem(rng: Rng, hard: boolean): ParamSystem | null {
  const r1 = rng.int(-4, 4);
  const r2 = rng.int(-4, 4);
  if (r1 === r2) return null;
  const c = (lo: number, hi: number) => constant(rng.int(lo, hi));
  const zero = constant(0);
  const first = [constant(1), c(-2, 2), c(-2, 2), c(-3, 4)];
  const second = hard
    ? [zero, affine1(1, -r1), constant(rng.nonZero(-2, 2)), affine1(rng.int(-1, 1), rng.int(-4, 4))]
    : [zero, constant(rng.sign()), c(-2, 2), c(-3, 4)];
  const third = hard
    ? [zero, zero, affine1(1, -r2), affine1(rng.int(-2, 2), rng.int(-4, 4))]
    : [zero, zero, fromRoots([r1, r2]), fromRoots([r1], rng.nonZero(-2, 2))];
  const mixedSecond = addMultiple(second, first, rng.nonZero(-2, 2));
  const mixedThird = addMultiple(addMultiple(third, first, rng.nonZero(-2, 2)), second, rng.nonZero(-2, 2));
  const rows = rng.shuffle([first, mixedSecond, mixedThird]);
  if (maxPolyCoefficient(rows) > 8) return null;
  const coefficients = rows.map((r) => r.slice(0, 3));
  // Mỗi phương trình có ít nhất 2 ẩn.
  if (coefficients.some((r) => r.filter((p) => !isZeroVector(p)).length < 2)) return null;
  const kinds = [r1, r2].map((t) => classifySystem(evalPolyMatrix(rows, t)).kind);
  if (!kinds.includes("infinite") || !kinds.includes("none")) return null;
  const infinite = kinds[0] === "infinite" ? r1 : r2;
  return { rows, coefficients, det: polyDet(coefficients), infinite, none: r1 + r2 - infinite };
}

// =============================================================================
// Lời giải
// =============================================================================

export const augmentedMatrix = (A: Matrix, b?: Vector): string =>
  augmentedText((b ? augment(A, b) : A).map((r) => r.map(num)));

/** `A → bậc thang` (phép biến đổi sơ cấp trên hàng, không sinh phân số). */
export const echelonStep = (A: Matrix): string => dm(`${pmatrix(A)} \\longrightarrow ${pmatrix(integerEchelon(A))}`);
export const echelonAugmentedStep = (augmented: Matrix): string =>
  dm(`${augmentedMatrix(augmented)} \\longrightarrow ${augmentedMatrix(integerEchelon(augmented))}`);

const CONCLUSION: Record<SystemKind, string> = {
  unique: "hệ có nghiệm duy nhất",
  infinite: "hệ có vô số nghiệm",
  none: "hệ vô nghiệm",
};

/** Lời giải cho một giá trị cụ thể của tham số: bậc thang → hạng → kết luận. */
export function explainSystemAt(rows: PolyMatrix, value: RationalLike, variable: string): string {
  const augmented = evalPolyMatrix(rows, value);
  const { rankA, rankAugmented, kind } = classifySystem(augmented);
  return (
    `Với ${m(`${variable} = ${num(value)}`)}: ${echelonAugmentedStep(augmented)} ` +
    `nên ${m(`r(A) = ${rankA}`)}, ${m(`r(\\bar{A}) = ${rankAugmented}`)}: ${CONCLUSION[kind]}.`
  );
}

/** `u = 2v_1 - v_2 + v_3`. */
export const combination = (target: string, coefs: readonly RationalLike[], letter: string): string =>
  `${target} = ${linear(coefs, indexed(letter, coefs.length))}`;

/** "v_1 = (1, 2, 3), v_2 = ..." (mỗi vectơ một công thức). */
export const listVectors = (letter: string, vectors: readonly (readonly RationalLike[])[]): string =>
  vectors.map((v, i) => m(`${letter}_${i + 1} = (${v.map(num).join(", ")})`)).join(", ");
