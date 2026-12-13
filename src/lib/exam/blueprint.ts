import type { ExamBlueprint, ExamSection } from "../types/exam";
import type { QuestionType } from "../types/question";

/** Cấu trúc đề mặc định cho các môn Toán: 3 Phần, tổng 10 điểm, 90 phút. */
export const DEFAULT_MATH_BLUEPRINT: ExamBlueprint = {
  durationMinutes: 90,
  parts: [
    {
      key: "I",
      title: "Trắc nghiệm nhiều lựa chọn",
      type: "mcq",
      count: 12,
      scoring: { kind: "per_question", points: 0.25 },
    },
    {
      key: "II",
      title: "Trắc nghiệm đúng sai",
      type: "true_false",
      count: 4,
      scoring: { kind: "true_false_scale", scale: [0, 0.1, 0.25, 0.5, 1] },
    },
    {
      key: "III",
      title: "Trả lời ngắn",
      type: "short_answer",
      count: 6,
      scoring: { kind: "per_question", points: 0.5 },
    },
  ],
};

/**
 * Giải tích — BS0.003.2: 50 phút, 1 Phần duy nhất 40 câu trắc nghiệm × 0,25 = 10 điểm.
 * Đề được sinh tự động theo ma trận 24 dạng (src/lib/generators/giai-tich).
 */
export const GIAI_TICH_BLUEPRINT: ExamBlueprint = {
  durationMinutes: 50,
  parts: [
    {
      key: "I",
      title: "Trắc nghiệm nhiều lựa chọn",
      type: "mcq",
      count: 40,
      scoring: { kind: "per_question", points: 0.25 },
    },
  ],
};

/**
 * Đại số tuyến tính — BS0.102.2: 60 phút, 10 điểm theo barem tạm tính 2–4–4:
 *  Phần I   8 câu trắc nghiệm × 0,25 = 2,0 điểm;
 *  Phần II  4 câu đúng/sai × 1,0 (lũy tiến 1 ý 0,1 · 2 ý 0,25 · 3 ý 0,5 · 4 ý 1,0) = 4,0 điểm;
 *  Phần III 4 câu trả lời ngắn × 1,0 = 4,0 điểm.
 */
export const DAI_SO_TUYEN_TINH_BLUEPRINT: ExamBlueprint = {
  durationMinutes: 60,
  parts: [
    {
      key: "I",
      title: "Trắc nghiệm nhiều lựa chọn",
      type: "mcq",
      count: 8,
      scoring: { kind: "per_question", points: 0.25 },
    },
    {
      key: "II",
      title: "Trắc nghiệm đúng sai",
      type: "true_false",
      count: 4,
      scoring: { kind: "true_false_scale", scale: [0, 0.1, 0.25, 0.5, 1] },
    },
    {
      key: "III",
      title: "Trả lời ngắn",
      type: "short_answer",
      count: 4,
      scoring: { kind: "per_question", points: 1 },
    },
  ],
  scoringNote: "Barem tạm tính 2–4–4",
};

function shuffle<T>(items: T[], random: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Bốc đề ngẫu nhiên từ ngân hàng câu hỏi theo blueprint. Nếu ngân hàng ít hơn
 * số câu yêu cầu thì lấy hết; Phần không có câu nào sẽ bị bỏ qua.
 * Truyền `random = null` để giữ nguyên thứ tự ngân hàng (chế độ xem trước).
 */
export function buildSections(
  blueprint: ExamBlueprint,
  pool: { id: string; type: QuestionType }[],
  random: (() => number) | null = Math.random,
): ExamSection[] {
  const used = new Set<string>();
  const sections: ExamSection[] = [];
  for (const part of blueprint.parts) {
    const candidates = pool.filter((q) => q.type === part.type && !used.has(q.id));
    const ordered = random ? shuffle(candidates, random) : candidates;
    const picked = ordered.slice(0, part.count);
    if (picked.length === 0) continue;
    picked.forEach((q) => used.add(q.id));
    sections.push({
      key: part.key,
      title: part.title,
      type: part.type,
      scoring: part.scoring,
      questionIds: picked.map((q) => q.id),
    });
  }
  return sections;
}

export function blueprintMaxScore(blueprint: ExamBlueprint): number {
  return blueprint.parts.reduce(
    (sum, p) =>
      sum + p.count * (p.scoring.kind === "per_question" ? p.scoring.points : p.scoring.scale[4]),
    0,
  );
}
