import { TRIET_HREF } from "@/lib/subject-routes";
import type { TrietProgressSummary } from "@/lib/triet-progress";

/** Mỗi tab ứng với một phần trong tóm tắt tiến độ. */
export type TrietTabKey = keyof Pick<TrietProgressSummary, "concepts" | "diagrams" | "essays">;

export interface TrietTab {
  key: TrietTabKey;
  href: string;
  /** Nhãn đầy đủ (dùng cho aria-label / title). */
  label: string;
  part: string;
  title: string;
  points: string;
}

export const TRIET_TABS: readonly TrietTab[] = [
  {
    key: "concepts",
    href: TRIET_HREF,
    label: "Phần 1: Khái niệm & Điền từ (2đ)",
    part: "Phần 1",
    title: "Khái niệm & Điền từ",
    points: "2đ",
  },
  {
    key: "diagrams",
    href: `${TRIET_HREF}/so-do`,
    label: "Phần 1: Sơ đồ tổng quan (2đ)",
    part: "Phần 1",
    title: "Sơ đồ tổng quan",
    points: "2đ",
  },
  {
    key: "essays",
    href: `${TRIET_HREF}/tu-luan`,
    label: "Phần 2: Luyện viết 9 vấn đề (8đ)",
    part: "Phần 2",
    title: "Luyện viết 9 vấn đề",
    points: "8đ",
  },
];
