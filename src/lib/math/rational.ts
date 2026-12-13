/**
 * Số hữu tỉ chính xác cho bộ sinh đề: tử/mẫu là số nguyên an toàn, luôn ở dạng
 * tối giản (rút gọn bằng gcd) và mẫu dương. Mọi phép toán trả về đối tượng mới.
 *
 * Đầu vào không phải số nguyên hoặc mẫu bằng 0 sẽ ném RangeError ngay lập tức,
 * nên lỗi tham số không bao giờ lặng lẽ biến thành NaN/Infinity trong đề.
 */

export type RationalLike = number | Rational;

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) [x, y] = [y, x % y];
  return x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / gcd(a, b)) * b);
}

function assertSafeInteger(value: number, label: string): void {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`${label} phải là số nguyên an toàn (nhận ${value}).`);
  }
}

export class Rational {
  readonly num: number;
  readonly den: number;

  private constructor(num: number, den: number) {
    this.num = num;
    this.den = den;
  }

  static of(num: number, den = 1): Rational {
    assertSafeInteger(num, "Tử số");
    assertSafeInteger(den, "Mẫu số");
    if (den === 0) throw new RangeError("Mẫu số bằng 0.");
    if (num === 0) return new Rational(0, 1);
    const g = gcd(num, den);
    const s = den < 0 ? -1 : 1;
    return new Rational((s * num) / g, (s * den) / g);
  }

  static from(value: RationalLike): Rational {
    return value instanceof Rational ? value : Rational.of(value);
  }

  get sign(): -1 | 0 | 1 {
    return this.num === 0 ? 0 : this.num > 0 ? 1 : -1;
  }

  add(other: RationalLike): Rational {
    const o = Rational.from(other);
    return Rational.of(this.num * o.den + o.num * this.den, this.den * o.den);
  }

  sub(other: RationalLike): Rational {
    return this.add(Rational.from(other).neg());
  }

  mul(other: RationalLike): Rational {
    const o = Rational.from(other);
    return Rational.of(this.num * o.num, this.den * o.den);
  }

  div(other: RationalLike): Rational {
    const o = Rational.from(other);
    if (o.isZero()) throw new RangeError("Chia cho 0.");
    return Rational.of(this.num * o.den, this.den * o.num);
  }

  neg(): Rational {
    return Rational.of(-this.num, this.den);
  }

  abs(): Rational {
    return this.num < 0 ? this.neg() : this;
  }

  inv(): Rational {
    return Rational.ONE.div(this);
  }

  /** Lũy thừa với số mũ nguyên (âm được nếu khác 0). */
  pow(exponent: number): Rational {
    assertSafeInteger(exponent, "Số mũ");
    if (exponent < 0) return this.inv().pow(-exponent);
    let result: Rational = Rational.ONE;
    for (let i = 0; i < exponent; i++) result = result.mul(this);
    return result;
  }

  isZero(): boolean {
    return this.num === 0;
  }

  isInteger(): boolean {
    return this.den === 1;
  }

  equals(other: RationalLike): boolean {
    const o = Rational.from(other);
    return this.num === o.num && this.den === o.den;
  }

  compare(other: RationalLike): number {
    const o = Rational.from(other);
    return this.num * o.den - o.num * this.den;
  }

  toNumber(): number {
    return this.num / this.den;
  }

  /** "3/4", "-2". */
  toString(): string {
    return this.den === 1 ? String(this.num) : `${this.num}/${this.den}`;
  }

  /** LaTeX: "5", "-\frac{3}{4}" (hoặc \dfrac). */
  toLatex(options: { dfrac?: boolean } = {}): string {
    if (this.den === 1) return String(this.num);
    const body = `${options.dfrac ? "\\dfrac" : "\\frac"}{${Math.abs(this.num)}}{${this.den}}`;
    return this.num < 0 ? `-${body}` : body;
  }

  static readonly ZERO = new Rational(0, 1);
  static readonly ONE = new Rational(1, 1);
}

/** Viết tắt: `rat(3, 4)` = 3/4. */
export const rat = (num: number, den = 1): Rational => Rational.of(num, den);
