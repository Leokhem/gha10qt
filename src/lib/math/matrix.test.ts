import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  add,
  adjugate,
  characteristicPolynomial,
  cofactor,
  det,
  diagonal,
  fromColumns,
  identity,
  integerEchelon,
  inverse,
  isIdentity,
  matrix,
  multiply,
  multiplyVector,
  nullspace,
  power,
  rank,
  rref,
  scale,
  solveLinearSystem,
  toNumbers,
  trace,
  transpose,
  vector,
  vectorEquals,
} from "./matrix";
import { evaluate, fromRoots, fromSamples, groupRoots, interpolate, poly, rationalRoots, splitsOverQ } from "./polynomial";
import { rat, Rational } from "./rational";

const nums = (v: Rational[]) => v.map((x) => x.toString());

describe("matrix — phép toán cơ bản", () => {
  it("nhân, chuyển vị, cộng, nhân vô hướng", () => {
    const A = matrix([
      [1, 2, 3],
      [4, 5, 6],
    ]);
    const B = matrix([
      [1, 0],
      [0, 1],
      [2, -1],
    ]);
    assert.deepEqual(toNumbers(multiply(A, B)), [
      [7, -1],
      [16, -1],
    ]);
    assert.deepEqual(toNumbers(transpose(A)), [
      [1, 4],
      [2, 5],
      [3, 6],
    ]);
    assert.deepEqual(toNumbers(add(A, scale(A, -1))), [
      [0, 0, 0],
      [0, 0, 0],
    ]);
    assert.throws(() => multiply(A, A), RangeError);
    assert.deepEqual(nums(multiplyVector(A, [1, 1, 1])), ["6", "15"]);
  });

  it("lũy thừa ma trận hạng 1: Aⁿ = tⁿ⁻¹A (Bài 1.12)", () => {
    const A = matrix([
      [1, -1],
      [-2, 2],
    ]);
    assert.equal(trace(A).toNumber(), 3);
    for (let n = 1; n <= 6; n++) {
      assert.deepEqual(toNumbers(power(A, n)), toNumbers(scale(A, 3 ** (n - 1))));
    }
    assert.ok(isIdentity(power(A, 0)));
  });

  it("phân số được giữ chính xác", () => {
    const A = matrix([
      [rat(1, 3), rat(1, 2)],
      [rat(1, 4), rat(1, 5)],
    ]);
    assert.equal(det(A).toString(), "-7/120"); // 1/15 − 1/8
  });
});

describe("matrix — định thức, hạng, nghịch đảo", () => {
  it("định thức (Bài 1.19, 2.31)", () => {
    // |x−1 1 1; 1 x−1 1; 1 1 x−1| = 0 có nghiệm x = −1 và x = 2 (bội 2).
    const at = (x: number) =>
      det(
        matrix([
          [x - 1, 1, 1],
          [1, x - 1, 1],
          [1, 1, x - 1],
        ]),
      ).toNumber();
    assert.equal(at(-1), 0);
    assert.equal(at(2), 0);
    assert.notEqual(at(1), 0);
    const AB = matrix([
      [2, 1, 5],
      [1, 3, -2],
      [4, 4, 1],
    ]);
    assert.equal(det(AB).toNumber(), -27);
    assert.equal(det(identity(4)).toNumber(), 1);
    assert.equal(det(matrix([[0, 1], [1, 0]])).toNumber(), -1);
  });

  it("hạng ma trận 4×5 (Bài 2.22) và RREF", () => {
    const A = matrix([
      [1, 3, 2, 4, 1],
      [0, 0, 2, 2, 0],
      [2, 6, 2, 6, 2],
      [3, 9, 1, 10, 6],
    ]);
    assert.equal(rank(A), 3);
    const { matrix: R, pivots } = rref(A);
    assert.deepEqual(pivots, [0, 2, 3]);
    assert.ok(R[3].every((x) => x.isZero()));
    // Dạng bậc thang nguyên có đúng 3 hàng khác 0 và không chứa phân số.
    const E = integerEchelon(A);
    assert.equal(E.filter((r) => r.some((x) => !x.isZero())).length, 3);
    assert.ok(E.flat().every((x) => x.isInteger()));
  });

  it("nghịch đảo: A·A⁻¹ = I và phần tử của 10A⁻¹ (Bài 2.16)", () => {
    const A = matrix([
      [1, -1, 1],
      [2, 1, -3],
      [1, 1, 1],
    ]);
    const Ainv = inverse(A);
    assert.ok(isIdentity(multiply(A, Ainv)));
    assert.ok(isIdentity(multiply(Ainv, A)));
    assert.equal(det(A).toNumber(), 10);
    assert.deepEqual(toNumbers(scale(Ainv, 10)), [
      [4, 2, 2],
      [-5, 0, 5],
      [1, -2, 3],
    ]);
    assert.deepEqual(toNumbers(adjugate(A)), toNumbers(scale(Ainv, 10)));
    assert.equal(cofactor(A, 0, 0).toNumber(), 4);
    assert.throws(() => inverse(matrix([[1, 2], [2, 4]])), RangeError);
  });

  it("ma trận chuyển cơ sở T_ae = T_ea⁻¹ (Bài 4.25)", () => {
    const Tea = fromColumns([
      [1, 3, 2],
      [2, 1, -2],
      [1, 2, 1],
    ]);
    assert.deepEqual(toNumbers(inverse(Tea)), [
      [-5, 4, -3],
      [-1, 1, -1],
      [8, -6, 5],
    ]);
  });
});

describe("matrix — hệ phương trình tuyến tính", () => {
  it("hệ Cramer 4 ẩn (Bài 3.38)", () => {
    const A = matrix([
      [1, 1, -1, 1],
      [2, 3, 1, 5],
      [2, 1, 3, -2],
      [4, -1, 3, 3],
    ]);
    const sol = solveLinearSystem(A, [-1, 1, 2, 17]);
    assert.equal(sol.kind, "unique");
    if (sol.kind === "unique") assert.deepEqual(nums(sol.solution), ["2", "-3", "1", "1"]);
  });

  it("nghiệm tổng quát 1 tham số (Bài 3.33)", () => {
    const A = matrix([
      [2, 1, 3, 1],
      [2, 2, -1, 4],
      [4, 3, 1, -5],
    ]);
    const b = vector([2, 5, 6]);
    const sol = solveLinearSystem(A, b);
    assert.equal(sol.kind, "infinite");
    if (sol.kind !== "infinite") return;
    assert.deepEqual(nums(sol.particular), ["-4", "7", "1", "0"]);
    assert.equal(sol.basis.length, 1);
    assert.deepEqual(nums(sol.basis[0]), ["36", "-43", "-10", "1"]);
    assert.ok(vectorEquals(multiplyVector(A, sol.particular), b));
    assert.ok(multiplyVector(A, sol.basis[0]).every((x) => x.isZero()));
  });

  it("nghiệm tổng quát 2 tham số (Bài 3.34) và hệ vô nghiệm", () => {
    const A = matrix([
      [1, 2, -1, 1, 2],
      [2, 3, 2, 2, -1],
      [5, 8, 2, 3, 2],
    ]);
    const b = [1, 4, 8];
    const sol = solveLinearSystem(A, b);
    assert.equal(sol.kind, "infinite");
    if (sol.kind === "infinite") {
      assert.equal(sol.basis.length, 2);
      assert.ok(vectorEquals(multiplyVector(A, sol.particular), vector(b)));
      for (const v of sol.basis) assert.ok(multiplyVector(A, v).every((x) => x.isZero()));
    }
    // 9x + 13y + 15z = 13λ với λ ≠ 4 (Bài 3.17) → vô nghiệm.
    const S = matrix([
      [2, 3, 4],
      [5, 7, 7],
      [9, 13, 15],
    ]);
    assert.equal(solveLinearSystem(S, [13, 26, 13 * 3]).kind, "none");
    assert.equal(solveLinearSystem(S, [13, 26, 13 * 4]).kind, "infinite");
  });

  it("không gian nghiệm thuần nhất", () => {
    const A = matrix([[1, 1, 1, 1]]);
    const basis = nullspace(A);
    assert.equal(basis.length, 3);
    for (const v of basis) assert.ok(multiplyVector(A, v)[0].isZero());
  });
});

describe("matrix — đa thức đặc trưng & giá trị riêng", () => {
  it("Bài 6.9: λ = −2 (bội 2), λ = 4", () => {
    const A = matrix([
      [1, -3, 3],
      [3, -5, 3],
      [6, -6, 4],
    ]);
    const p = characteristicPolynomial(A);
    assert.deepEqual(nums(p), nums(fromRoots([-2, -2, 4])));
    assert.deepEqual(nums(rationalRoots(p)), ["-2", "-2", "4"]);
    assert.deepEqual(
      groupRoots(rationalRoots(p)).map((g) => [g.root.toNumber(), g.multiplicity]),
      [
        [-2, 2],
        [4, 1],
      ],
    );
    // Bài 6.34: ma trận đường chéo đồng dạng diag(1, 1, 7).
    const B = matrix([
      [2, 1, -2],
      [1, 2, -2],
      [-2, -2, 5],
    ]);
    assert.deepEqual(nums(rationalRoots(characteristicPolynomial(B))), ["1", "1", "7"]);
    assert.equal(rank(add(B, scale(identity(3), -1))), 1);
  });

  it("A = PDP⁻¹ có đúng các giá trị riêng của D", () => {
    const P = matrix([
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 2],
    ]);
    const D = diagonal([3, -1, 2]);
    const A = multiply(multiply(P, D), inverse(P));
    assert.deepEqual(nums(rationalRoots(characteristicPolynomial(A))), ["-1", "2", "3"]);
  });
});

describe("polynomial", () => {
  it("nội suy và nghiệm hữu tỉ", () => {
    const p = interpolate([0, 1, 2], [2, 0, 0]); // x² − 3x + 2
    assert.deepEqual(nums(p), ["1", "-3", "2"]);
    assert.equal(evaluate(p, 5).toNumber(), 12);
    assert.deepEqual(nums(rationalRoots(poly([17, -133]))), ["133/17"]);
    assert.deepEqual(nums(rationalRoots(fromRoots([rat(-1, 2), 0, 3], 6))), ["-1/2", "0", "3"]);
    assert.ok(splitsOverQ(poly([1, -3, 2])));
    assert.ok(!splitsOverQ(poly([1, 0, -2])));
    const viaSamples = fromSamples((x) => x.mul(x).sub(4), 2);
    assert.deepEqual(nums(viaSamples), ["1", "0", "-4"]);
  });
});
