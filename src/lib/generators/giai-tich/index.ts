/**
 * Ma trận đề môn Giải tích (BS0.003.2) — 40 câu trắc nghiệm, 24 dạng.
 *
 * Theo docs/specs/cau_truc_sinh_de_giai_tich_kinh_te.md, ĐÃ ÁP DỤNG ĐIỀU CHỈNH:
 *  - bỏ hoàn toàn Dạng 1.9 (tích phân xác định & suy rộng loại 1);
 *  - Dạng 1.8 tăng từ 1 lên 2 câu (1 câu đổi biến phi tuyến + 1 câu từng phần),
 * để Chương 1 giữ đúng 14 câu và cả đề đúng 40 câu (14 – 10 – 8 – 8).
 */
import type { GeneratorSuite, PlanItem, QuestionGenerator } from "../types";
import { gt11, gt12, gt13, gt14, gt15, gt16, gt17, gt18 } from "./chuong1";
import { gt21, gt22, gt23, gt24, gt25 } from "./chuong2";
import { gt31, gt32, gt33, gt34, gt35, gt36 } from "./chuong3";
import { gt41, gt42, gt43, gt44, gt45 } from "./chuong4";

const item = (generator: QuestionGenerator, count: number): PlanItem => ({ generator, count });

export const GIAI_TICH_PLAN: PlanItem[] = [
  // Chương 1 — Hàm số một biến (14 câu)
  item(gt11, 2),
  item(gt12, 2),
  item(gt13, 2),
  item(gt14, 1),
  item(gt15, 2),
  item(gt16, 2),
  item(gt17, 1),
  item(gt18, 2),
  // Chương 2 — Hàm nhiều biến (10 câu)
  item(gt21, 2),
  item(gt22, 2),
  item(gt23, 1),
  item(gt24, 3),
  item(gt25, 2),
  // Chương 3 — Phương trình vi phân (8 câu)
  item(gt31, 1),
  item(gt32, 1),
  item(gt33, 1),
  item(gt34, 1),
  item(gt35, 2),
  item(gt36, 2),
  // Chương 4 — Phương trình sai phân (8 câu)
  item(gt41, 1),
  item(gt42, 2),
  item(gt43, 1),
  item(gt44, 2),
  item(gt45, 2),
];

export const GIAI_TICH_GENERATORS: QuestionGenerator[] = GIAI_TICH_PLAN.map((p) => p.generator);

export const GIAI_TICH_SUITE: GeneratorSuite = {
  subjectSlug: "giai-tich",
  plans: { mcq: GIAI_TICH_PLAN },
};
