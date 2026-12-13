/**
 * Chấm câu hỏi dạng "condition" theo NGỮ NGHĨA: quy mọi tổ hợp điều kiện về
 * hợp các khoảng trên ℝ rồi so sánh tập nghiệm, nên "m ≥ 3" ≡ "m > 3 hoặc m = 3"
 * và thứ tự các mệnh đề không quan trọng.
 */
import type { ComparisonOp, ConditionClause, Tolerance } from "../types/question";
import { approxEqual } from "./number";

export interface Interval {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

export type IntervalSet = Interval[];

const R: Interval = { lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false };

function clauseToSet(op: ComparisonOp, v: number): IntervalSet {
  switch (op) {
    case "<":
      return [{ ...R, hi: v }];
    case "<=":
      return [{ ...R, hi: v, hiClosed: true }];
    case ">":
      return [{ ...R, lo: v }];
    case ">=":
      return [{ ...R, lo: v, loClosed: true }];
    case "=":
      return [{ lo: v, hi: v, loClosed: true, hiClosed: true }];
    case "!=":
      return [
        { ...R, hi: v },
        { ...R, lo: v },
      ];
  }
}

function isEmpty(i: Interval): boolean {
  return i.lo > i.hi || (i.lo === i.hi && !(i.loClosed && i.hiClosed));
}

function intersectIntervals(a: Interval, b: Interval): Interval {
  const [lo, loClosed] =
    a.lo > b.lo
      ? [a.lo, a.loClosed]
      : b.lo > a.lo
        ? [b.lo, b.loClosed]
        : [a.lo, a.loClosed && b.loClosed];
  const [hi, hiClosed] =
    a.hi < b.hi
      ? [a.hi, a.hiClosed]
      : b.hi < a.hi
        ? [b.hi, b.hiClosed]
        : [a.hi, a.hiClosed && b.hiClosed];
  return { lo, hi, loClosed, hiClosed };
}

export function normalize(set: IntervalSet): IntervalSet {
  const items = set
    .filter((i) => !isEmpty(i))
    .map((i) => ({
      ...i,
      loClosed: Number.isFinite(i.lo) && i.loClosed,
      hiClosed: Number.isFinite(i.hi) && i.hiClosed,
    }))
    .sort((a, b) => a.lo - b.lo || Number(b.loClosed) - Number(a.loClosed));

  const merged: Interval[] = [];
  for (const cur of items) {
    const last = merged.at(-1);
    if (last && (cur.lo < last.hi || (cur.lo === last.hi && (last.hiClosed || cur.loClosed)))) {
      if (cur.hi > last.hi) {
        last.hi = cur.hi;
        last.hiClosed = cur.hiClosed;
      } else if (cur.hi === last.hi) {
        last.hiClosed = last.hiClosed || cur.hiClosed;
      }
    } else {
      merged.push({ ...cur });
    }
  }
  return merged;
}

export function intersect(a: IntervalSet, b: IntervalSet): IntervalSet {
  const out: Interval[] = [];
  for (const x of a) for (const y of b) out.push(intersectIntervals(x, y));
  return normalize(out);
}

export function union(a: IntervalSet, b: IntervalSet): IntervalSet {
  return normalize([...a, ...b]);
}

export function clausesToSet(clauses: ConditionClause[], combinator: "and" | "or"): IntervalSet {
  if (clauses.length === 0) return [];
  const sets = clauses.map((c) => normalize(clauseToSet(c.op, c.value)));
  return sets.reduce((acc, s) => (combinator === "and" ? intersect(acc, s) : union(acc, s)));
}

function endpointEqual(a: number, b: number, tolerance?: Tolerance): boolean {
  if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b;
  return approxEqual(a, b, tolerance);
}

export function setsEqual(a: IntervalSet, b: IntervalSet, tolerance?: Tolerance): boolean {
  if (a.length !== b.length) return false;
  return a.every((x, i) => {
    const y = b[i];
    return (
      endpointEqual(x.lo, y.lo, tolerance) &&
      endpointEqual(x.hi, y.hi, tolerance) &&
      x.loClosed === y.loClosed &&
      x.hiClosed === y.hiClosed
    );
  });
}
