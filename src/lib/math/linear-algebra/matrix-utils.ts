/**
 * Tiện ích ma trận cho bộ sinh đề Đại số tuyến tính:
 *  - đại số ma trận chính xác trên Q (dùng lại lõi `../matrix`);
 *  - "sinh ngược từ đáp án": ma trận unimodular (det = ±1), ma trận hạng cho trước,
 *    A = P·D·P⁻¹ nguyên — nên nghịch đảo, nghiệm hệ và chéo hóa luôn ra số đẹp;
 *  - ma trận chứa tham số (phần tử là đa thức một biến) và định thức của chúng;
 *  - định dạng LaTeX: pmatrix, vmatrix, cases, bộ tọa độ, tập hợp.
 */
import type { Rng } from "../../generators/random";
import { formatTerms, poly as polyTex } from "../latexFormat";
import * as M from "../matrix";
import type { Matrix, Vector, VectorLike } from "../matrix";
import * as P from "../polynomial";
import type { Poly } from "../polynomial";
import { Rational, type RationalLike } from "./rational";

export * from "../matrix";
export type { Poly } from "../polynomial";

// =============================================================================
// Sinh ngẫu nhiên
// =============================================================================

/** Lặp tới khi `make` trả về khác null (tất định theo rng); quá số lần thử thì ném lỗi. */
export function retry<T>(label: string, make: () => T | null, attempts = 5000): T {
  for (let i = 0; i < attempts; i++) {
    const value = make();
    if (value !== null) return value;
  }
  throw new Error(`Không sinh được ${label} sau ${attempts} lần thử`);
}

export function randomVector(rng: Rng, n: number, lo: number, hi: number): Vector {
  return Array.from({ length: n }, () => Rational.of(rng.int(lo, hi)));
}

export function randomMatrix(rng: Rng, rows: number, cols: number, lo: number, hi: number): Matrix {
  return Array.from({ length: rows }, () => randomVector(rng, cols, lo, hi));
}

/** k số nguyên đôi một khác nhau trong [lo, hi], bỏ các số trong `exclude`. */
export function distinctInts(rng: Rng, k: number, lo: number, hi: number, exclude: readonly number[] = []): number[] {
  const pool: number[] = [];
  for (let v = lo; v <= hi; v++) if (!exclude.includes(v)) pool.push(v);
  if (pool.length < k) throw new RangeError("Không đủ số nguyên khác nhau để chọn.");
  return rng.shuffle(pool).slice(0, k);
}

export const countNonZero = (A: Matrix): number => A.flat().filter((x) => !x.isZero()).length;

export interface UnimodularOptions {
  /** Trị tuyệt đối lớn nhất của phần tử A. */
  maxEntry?: number;
  /** Trị tuyệt đối lớn nhất của phần tử A⁻¹. */
  maxInverseEntry?: number;
}

/**
 * Ma trận nguyên n×n (n = 2, 3, 4) có det = ±1, nên A⁻¹ cũng nguyên.
 *
 * Sinh ngược: A = (hoán vị hàng)·L·U với L, U tam giác nguyên có đường chéo ±1.
 * Loại các mẫu quá thưa (lộ cấu trúc tam giác) hoặc có hệ số quá lớn.
 */
export function randomUnimodular(rng: Rng, n: number, options: UnimodularOptions = {}): Matrix {
  const { maxEntry = 4, maxInverseEntry = 10 } = options;
  return retry(`ma trận unimodular cấp ${n}`, () => {
    const L = M.identity(n).map((r, i) => r.map((x, j) => (j < i ? Rational.of(rng.int(-2, 2)) : x)));
    const U = M.identity(n).map((r, i) =>
      r.map((x, j) => (j > i ? Rational.of(rng.int(-2, 2)) : i === j ? Rational.of(rng.sign()) : x)),
    );
    const A = rng.shuffle(M.multiply(L, U));
    if (M.maxAbs(A) > maxEntry || countNonZero(A) < n * n - n + 1) return null;
    return M.maxAbs(M.inverse(A)) <= maxInverseEntry ? A : null;
  });
}

/** Ma trận nguyên rows×cols có hạng đúng `rank`, không có hàng 0. */
export function randomMatrixOfRank(rng: Rng, rows: number, cols: number, rank: number, maxEntry = 9): Matrix {
  return retry(`ma trận ${rows}×${cols} hạng ${rank}`, () => {
    const base = randomMatrix(rng, rank, cols, -3, 3);
    if (countNonZero(base) < rank * cols - rank) return null;
    const extra = Array.from({ length: rows - rank }, () =>
      M.linearCombination(
        Array.from({ length: rank }, () => rng.nonZero(-2, 2)),
        base,
      ),
    );
    const A = rng.shuffle([...base, ...extra]);
    if (M.maxAbs(A) > maxEntry || A.some(M.isZeroVector)) return null;
    return M.rank(A) === rank ? A : null;
  });
}

export interface SimilarMatrix {
  A: Matrix;
  /** Cột thứ j của P ứng với cột thứ j của D. */
  P: Matrix;
  D: Matrix;
}

/** A = P·D·P⁻¹ nguyên với P unimodular (D đường chéo hoặc khối Jordan). */
export function randomSimilar(rng: Rng, D: Matrix, maxEntry = 12): SimilarMatrix {
  const n = D.length;
  return retry("ma trận đồng dạng", () => {
    const basis = randomUnimodular(rng, n, { maxEntry: 2, maxInverseEntry: 5 });
    const A = M.product(basis, D, M.inverse(basis));
    return M.maxAbs(A) <= maxEntry && countNonZero(A) >= n * n - n ? { A, P: basis, D } : null;
  });
}

/** Ma trận tam giác trên với đường chéo cho trước, phần tử phía trên ngẫu nhiên nhỏ. */
export function randomUpper(rng: Rng, diagonal: readonly RationalLike[], bound = 2): Matrix {
  return diagonal.map((d, i) =>
    diagonal.map((_, j) => (i === j ? Rational.from(d) : j > i ? Rational.of(rng.int(-bound, bound)) : Rational.ZERO)),
  );
}

// =============================================================================
// Ma trận chứa tham số (phần tử là đa thức một biến)
// =============================================================================

export type PolyMatrix = Poly[][];

export const constant = (value: RationalLike): Poly => [Rational.from(value)];
/** a·t + b. */
export const affine1 = (a: RationalLike, b: RationalLike): Poly => P.poly([a, b]);
export const fromRoots = P.fromRoots;
export const poly = P.poly;
export const evalPoly = P.evaluate;
export const polyDegree = P.degree;

export const toPolyMatrix = (A: Matrix): PolyMatrix => A.map((r) => r.map(constant));

export function evalPolyMatrix(A: PolyMatrix, t: RationalLike): Matrix {
  return A.map((r) => r.map((p) => P.evaluate(p, t)));
}

export function multiplyPolyMatrix(A: PolyMatrix, B: PolyMatrix): PolyMatrix {
  if (A[0].length !== B.length) throw new RangeError("Kích thước ma trận đa thức không khớp.");
  return A.map((r) =>
    B[0].map((_, j) => r.reduce<Poly>((acc, p, k) => P.add(acc, P.multiply(p, B[k][j])), [Rational.ZERO])),
  );
}

/** det A(t) dưới dạng đa thức, khai triển Laplace theo hàng đầu. */
export function polyDet(A: PolyMatrix): Poly {
  if (A.length === 1) return A[0][0];
  return A[0].reduce<Poly>((acc, p, j) => {
    const minor = polyDet(A.slice(1).map((r) => r.filter((_, c) => c !== j)));
    return P.add(acc, P.scale(P.multiply(p, minor), j % 2 === 0 ? 1 : -1));
  }, [Rational.ZERO]);
}

/** Trị tuyệt đối lớn nhất của các hệ số trong mọi phần tử. */
export const maxPolyCoefficient = (A: PolyMatrix): number => Math.max(...A.flat(2).map((c) => Math.abs(c.toNumber())));

/** Số phần tử thực sự chứa tham số. */
export const countParametric = (A: PolyMatrix): number => A.flat().filter((p) => P.degree(p) >= 1).length;

// =============================================================================
// LaTeX
// =============================================================================

export const num = (value: RationalLike): string => Rational.from(value).toLatex();

/** Số đứng trong tích / sau dấu phép toán: số âm được đặt trong ngoặc. */
export const signed = (value: RationalLike): string => {
  const r = Rational.from(value);
  return r.sign < 0 ? `\\left(${r.toLatex()}\\right)` : r.toLatex();
};

/** Cơ số của lũy thừa: số âm hoặc phân số được đặt trong ngoặc. */
export const powerBase = (value: RationalLike): string => {
  const r = Rational.from(value);
  return r.sign < 0 || !r.isInteger() ? `\\left(${r.toLatex()}\\right)` : r.toLatex();
};

const environment = (name: string, rows: readonly (readonly string[])[]): string =>
  `\\begin{${name}} ${rows.map((r) => r.join(" & ")).join(" \\\\ ")} \\end{${name}}`;

export const pmatrix = (A: Matrix): string => environment("pmatrix", A.map((r) => r.map(num)));
export const vmatrix = (A: Matrix): string => environment("vmatrix", A.map((r) => r.map(num)));
export const columnVector = (v: VectorLike): string => environment("pmatrix", v.map((x) => [num(x)]));
export const pmatrixText = (rows: readonly (readonly string[])[]): string => environment("pmatrix", rows);
export const casesText = (rows: readonly string[]): string => environment("cases", rows.map((r) => [r]));

export const paramText = (p: Poly, variable: string): string => polyTex(p, variable);
export const pmatrixParam = (A: PolyMatrix, variable: string): string =>
  environment("pmatrix", A.map((r) => r.map((p) => paramText(p, variable))));
export const vmatrixParam = (A: PolyMatrix, variable: string): string =>
  environment("vmatrix", A.map((r) => r.map((p) => paramText(p, variable))));

/** Ma trận bổ sung với vạch dọc trước cột cuối. */
export function augmentedText(rows: readonly (readonly string[])[]): string {
  const cols = rows[0].length - 1;
  return `\\left(\\begin{array}{${"c".repeat(cols)}|c} ${rows.map((r) => r.join(" & ")).join(" \\\\ ")} \\end{array}\\right)`;
}

/** Bộ tọa độ `(1, -2, 3)`; dùng ngoặc co giãn khi có phân số. */
export function tupleText(parts: readonly string[]): string {
  const body = parts.join(", ");
  return body.includes("\\frac") ? `\\left(${body}\\right)` : `(${body})`;
}
export const tuple = (v: VectorLike): string => tupleText(v.map(num));

export function sortedUnique(values: readonly RationalLike[]): Rational[] {
  const out: Rational[] = [];
  for (const v of values.map((x) => Rational.from(x)).sort((a, b) => a.compare(b))) {
    if (!out.at(-1)?.equals(v)) out.push(v);
  }
  return out;
}

/** Tập hợp sắp tăng dần, bỏ trùng: `\{-1; 2\}`. */
export const setText = (values: readonly RationalLike[]): string => `\\{${sortedUnique(values).map(num).join("; ")}\\}`;

/** Σ cᵢ·nameᵢ, bỏ hệ số 0 và 1: "2x - y". */
export const linear = (coefs: VectorLike, names: readonly string[]): string =>
  formatTerms(coefs.map((coef, i) => ({ coef, body: names[i] })));

/** Tích `k(t - r₁)(t - r₂)^2` từ danh sách nghiệm (kể cả bội). */
export function factored(roots: readonly RationalLike[], variable: string, leading: RationalLike = 1): string {
  // Nghiệm 0 viết trước: m(m + 3)^2 chứ không phải (m + 3)^2m.
  const distinct = sortedUnique(roots);
  const body = [...distinct.filter((r) => r.isZero()), ...distinct.filter((r) => !r.isZero())]
    .map((root) => {
      const multiplicity = roots.filter((r) => root.equals(r)).length;
      const factor = root.isZero() ? variable : `(${paramText(affine1(1, root.neg()), variable)})`;
      return multiplicity === 1 ? factor : `${factor}^${multiplicity}`;
    })
    .join("");
  return formatTerms([{ coef: leading, body }]);
}

/** Ghép hai mẩu LaTeX, chèn khoảng trắng khi mẩu trước kết thúc bằng lệnh (`\\lambda` + `x`). */
const glue = (left: string, right: string): string => (/\\[a-zA-Z]+$/.test(left) ? `${left} ${right}` : `${left}${right}`);

/** Vế trái của một phương trình có hệ số là đa thức theo tham số: `x + (m - 1)y - 2z`. */
export function paramLinear(coefs: readonly Poly[], names: readonly string[], variable: string): string {
  const out: string[] = [];
  coefs.forEach((p, j) => {
    const nonZero = p.filter((c) => !c.isZero());
    if (nonZero.length === 0) return;
    const single = nonZero.length === 1;
    const text = paramText(p, variable);
    const negative = single && text.startsWith("-");
    const magnitude = negative ? text.slice(1) : text;
    const term = !single ? `(${text})${names[j]}` : magnitude === "1" ? names[j] : glue(magnitude, names[j]);
    if (out.length === 0) out.push(negative ? `-${term}` : term);
    else out.push(`${negative ? "-" : "+"} ${term}`);
  });
  return out.join(" ") || "0";
}

/** Hệ phương trình `cases` từ ma trận bổ sung hệ số số. */
export const systemText = (A: Matrix, b: Vector, names: readonly string[]): string =>
  casesText(A.map((r, i) => `${linear(r, names)} = ${num(b[i])}`));

/** Hệ phương trình `cases` từ ma trận bổ sung hệ số đa thức (cột cuối là vế phải). */
export const paramSystemText = (rows: PolyMatrix, names: readonly string[], variable: string): string =>
  casesText(
    rows.map((r) => `${paramLinear(r.slice(0, -1), names, variable)} = ${paramText(r[r.length - 1], variable)}`),
  );
