/** Đại số tuyến tính tối thiểu phục vụ chấm vector / tham số hóa. */

/** Hạng của ma trận (mỗi phần tử của `rows` là một hàng) bằng khử Gauss có chọn trụ. */
export function rank(rows: number[][], eps = 1e-9): number {
  if (rows.length === 0) return 0;
  const m = rows.map((r) => r.slice());
  const nRows = m.length;
  const nCols = Math.max(...m.map((r) => r.length));
  for (const r of m) while (r.length < nCols) r.push(0);

  const scale = Math.max(1, ...m.flat().map(Math.abs));
  const tol = eps * scale;

  let r = 0;
  for (let c = 0; c < nCols && r < nRows; c++) {
    let pivot = r;
    for (let i = r + 1; i < nRows; i++) {
      if (Math.abs(m[i][c]) > Math.abs(m[pivot][c])) pivot = i;
    }
    if (Math.abs(m[pivot][c]) <= tol) continue;
    [m[r], m[pivot]] = [m[pivot], m[r]];
    for (let i = r + 1; i < nRows; i++) {
      const f = m[i][c] / m[r][c];
      if (f === 0) continue;
      for (let k = c; k < nCols; k++) m[i][k] -= f * m[r][k];
    }
    r++;
  }
  return r;
}

export function isZeroVector(v: number[], eps = 1e-9): boolean {
  return v.every((x) => Math.abs(x) <= eps);
}

/** u và v (khác 0) cùng phương? */
export function isParallel(u: number[], v: number[], eps = 1e-9): boolean {
  if (u.length !== v.length || isZeroVector(u, eps) || isZeroVector(v, eps)) return false;
  return rank([u, v], eps) === 1;
}

/**
 * Hai tập affine { p + span(D) } và { q + span(E) } có trùng nhau không?
 * Đúng khi span(D) = span(E) và q − p ∈ span(D).
 */
export function sameAffineSet(
  p: number[],
  D: number[][],
  q: number[],
  E: number[][],
  eps = 1e-9,
): boolean {
  if (p.length !== q.length) return false;
  const rD = rank(D, eps);
  if (rank(E, eps) !== rD) return false;
  if (rank([...D, ...E], eps) !== rD) return false;
  const diff = q.map((x, i) => x - p[i]);
  return rank([...D, diff], eps) === rD;
}
