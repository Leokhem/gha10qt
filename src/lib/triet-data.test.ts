import assert from "node:assert/strict";
import { describe, it } from "node:test";
import essaysJson from "../../data/triet_essays.json";
import flashcardsJson from "../../data/triet_flashcards.json";
import {
  TRIET_CARDS,
  TRIET_CLOZE_BANK,
  TRIET_CONCEPT_CARDS,
  TRIET_DIAGRAM_CARDS,
  TRIET_KEY_TERM_CARDS,
  TRIET_META,
  TRIET_PROBLEMS,
  TRIET_TOTALS,
  buildGradeRequest,
  clozeBlankNumbers,
  getClozeBySourceCard,
  trietEssaysFileSchema,
  trietFlashcardsFileSchema,
  trietGradeResultSchema,
} from "./triet-data";
import {
  EMPTY_TRIET_PROGRESS,
  isEssayPassed,
  parseTrietProgress,
  recentEssayAttempts,
  summarizeTrietProgress,
} from "./triet-progress";

const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

describe("triet-data: nạp dữ liệu", () => {
  it("đủ 9 vấn đề Phần 2, sắp theo số thứ tự", () => {
    assert.deepEqual(
      TRIET_PROBLEMS.map((p) => p.number),
      [1, 3, 4, 5, 6, 8, 10, 11, 13],
    );
    assert.deepEqual(TRIET_META.excludedProblems, [2, 7, 9, 12]);
    for (const p of TRIET_PROBLEMS) {
      assert.equal(p.rubric.reduce((n, r) => n + r.weight, 0), 100, p.id);
    }
  });

  it("đủ 13 + 8 + 14 thẻ và 45 câu điền từ", () => {
    assert.equal(TRIET_CONCEPT_CARDS.length, 13);
    assert.equal(TRIET_DIAGRAM_CARDS.length, 8);
    assert.equal(TRIET_KEY_TERM_CARDS.length, 14);
    assert.equal(TRIET_CARDS.length, 35);
    assert.equal(TRIET_CLOZE_BANK.length, 45);
    assert.deepEqual(TRIET_TOTALS, { concepts: 13, keyTerms: 14, cloze: 45, diagrams: 8, essays: 9 });
    assert.ok(TRIET_DIAGRAM_CARDS.every((c) => c.mermaid_code.startsWith("flowchart")));
    assert.ok(getClozeBySourceCard("p1-kn-01").length > 0);
  });

  it("thông tin học phần: 75 phút, tự luận đề đóng, 2đ + 8đ", () => {
    assert.equal(TRIET_META.examFormat.duration_minutes, 75);
    assert.match(TRIET_META.examFormat.mode, /đề đóng/);
    assert.equal(TRIET_META.examFormat.part1_points + TRIET_META.examFormat.part2_points, 10);
  });
});

describe("triet-data: schema strict", () => {
  it("từ chối trường thừa", () => {
    const essays = clone(essaysJson) as { problems: Record<string, unknown>[] };
    essays.problems[0].extra = 1;
    assert.equal(trietEssaysFileSchema.safeParse(essays).success, false);

    const cards = clone(flashcardsJson) as { cards: Record<string, unknown>[] };
    cards.cards[0].mermaid_code = "flowchart LR"; // thẻ khái niệm không có mermaid_code
    assert.equal(trietFlashcardsFileSchema.safeParse(cards).success, false);
  });

  it("từ chối rubric lệch tổng 100 và chỗ trống lệch đáp án", () => {
    const essays = clone(essaysJson) as { problems: { rubric: { weight: number }[] }[] };
    essays.problems[0].rubric[0].weight += 5;
    assert.equal(trietEssaysFileSchema.safeParse(essays).success, false);

    const cards = clone(flashcardsJson) as { cloze_bank: { answers: string[] }[] };
    cards.cloze_bank[0].answers.push("thừa");
    assert.equal(trietFlashcardsFileSchema.safeParse(cards).success, false);
  });

  it("đếm chỗ trống [___n___]", () => {
    assert.deepEqual(clozeBlankNumbers("a [___1___] b [___2___] c [___1___]"), [1, 2]);
  });
});

describe("triet-data: payload chấm điểm", () => {
  it("buildGradeRequest đủ 5 trường theo đặc tả", () => {
    const problem = TRIET_PROBLEMS.find((p) => p.id === "vd-10")!;
    const req = buildGradeRequest(problem, problem.sample_prompts[0], "bài làm");
    assert.deepEqual(Object.keys(req).sort(), [
      "evaluation_hint",
      "problem_title",
      "rubric",
      "statement",
      "student_answer",
    ]);
    assert.deepEqual(
      req.rubric.map((r) => [r.id, r.weight]),
      [
        ["khai_niem_ket_cau", 20],
        ["quan_he_bien_chung", 45],
        ["y_nghia_ppl", 20],
        ["danh_gia_luan_diem", 15],
      ],
    );
  });

  it("trietGradeResultSchema nhận JSON đúng schema, từ chối cờ lạ", () => {
    const result = {
      total_percent: 5,
      score_scale_8: 0.5,
      anti_cheat_flag: "copied_prompt",
      breakdown: [
        {
          rubric_id: "khai_niem_ket_cau",
          earned_weight: 0,
          max_weight: 20,
          matched_keywords: [],
          missing_points: ["Khái niệm TTXH"],
          comment: "Không trình bày.",
        },
      ],
      overall_feedback: "Chép lại đề.",
      next_step_tip: "Ôn lại khái niệm.",
    };
    assert.equal(trietGradeResultSchema.safeParse(result).success, true);
    assert.equal(trietGradeResultSchema.safeParse({ ...result, anti_cheat_flag: "lazy" }).success, false);
  });
});

describe("triet-progress", () => {
  it("dữ liệu hỏng / sai phiên bản → rỗng", () => {
    assert.equal(parseTrietProgress(null), EMPTY_TRIET_PROGRESS);
    assert.equal(parseTrietProgress("{not json"), EMPTY_TRIET_PROGRESS);
    assert.equal(parseTrietProgress(JSON.stringify({ version: 2 })), EMPTY_TRIET_PROGRESS);
  });

  it("tính tiến độ từng tab và tổng hợp", () => {
    const p = parseTrietProgress(
      JSON.stringify({
        version: 1,
        concepts_mastered: ["p1-kn-01", "p1-kn-01", 3],
        key_terms_mastered: ["p2-kt-01"],
        cloze_correct: ["clz-01", "clz-02"],
        diagrams_mastered: ["p1-sd-01", "p1-sd-02"],
        essays: {
          "vd-10": { attempts: 2, best_score: 6, last_attempt_at: "2026-12-01T00:00:00Z" },
          "vd-01": { attempts: 1, best_score: 4.5, last_attempt_at: "2026-12-02T00:00:00Z" },
          broken: { attempts: "x" },
        },
        updated_at: "2026-12-02T00:00:00Z",
      }),
    );
    const s = summarizeTrietProgress(p, { concepts: 13, keyTerms: 14, cloze: 45, diagrams: 8, essays: 9 });
    assert.deepEqual([s.concepts.done, s.concepts.total], [4, 72]);
    assert.deepEqual([s.diagrams.done, s.diagrams.total], [2, 8]);
    // vd-10: 6/8 = 75% ≥ 70% → hoàn thành; vd-01: 4.5/8 = 56.25% → chưa.
    assert.deepEqual([s.essays.done, s.essays.total], [1, 9]);
    assert.equal(s.essaysAttempted, 2);
    assert.equal(p.essays["vd-01"].best_percent, 56.25);
    assert.deepEqual(p.essays["vd-01"].recent, []);
    assert.equal(s.averageBestScore, 5.25);
    assert.ok(Math.abs(s.overall - (4 / 72 + 2 / 8 + 1 / 9) / 3) < 1e-12);
  });

  it("dữ liệu v1 cũ chưa có key_terms_mastered vẫn đọc được", () => {
    const p = parseTrietProgress(JSON.stringify({ version: 1, concepts_mastered: ["p1-kn-01"] }));
    assert.deepEqual(p.key_terms_mastered, []);
    assert.deepEqual(p.concepts_mastered, ["p1-kn-01"]);
  });
});

describe("triet-progress: lịch sử chấm Phần 2", () => {
  it("đọc best_percent, lọc lần chấm hỏng và gộp lịch sử mới nhất trước", () => {
    const p = parseTrietProgress(
      JSON.stringify({
        version: 1,
        essays: {
          "vd-03": {
            attempts: 2,
            best_score: 5.75,
            best_percent: 72,
            last_attempt_at: "2026-12-03T00:00:00Z",
            recent: [
              { at: "2026-12-03T00:00:00Z", percent: 72, score: 5.75, anti_cheat_flag: "none", prompt_index: 2 },
              { at: "bad", percent: "x" },
              { at: "2026-12-01T00:00:00Z", percent: 8, score: 0.75, anti_cheat_flag: "lạ", prompt_index: -1 },
            ],
          },
          "vd-05": {
            attempts: 1,
            best_score: 4,
            last_attempt_at: "2026-12-02T00:00:00Z",
            recent: [{ at: "2026-12-02T00:00:00Z", percent: 50, score: 4, anti_cheat_flag: "none", prompt_index: 0 }],
          },
        },
      }),
    );
    assert.equal(p.essays["vd-03"].recent.length, 2);
    assert.equal(p.essays["vd-03"].recent[1].anti_cheat_flag, "none");
    assert.equal(p.essays["vd-03"].recent[1].prompt_index, 0);
    assert.equal(isEssayPassed(p.essays["vd-03"]), true);
    assert.equal(isEssayPassed(p.essays["vd-05"]), false);
    assert.equal(isEssayPassed(undefined), false);
    assert.deepEqual(
      recentEssayAttempts(p).map((a) => [a.problemId, a.at]),
      [
        ["vd-03", "2026-12-03T00:00:00Z"],
        ["vd-05", "2026-12-02T00:00:00Z"],
        ["vd-03", "2026-12-01T00:00:00Z"],
      ],
    );
  });
});
