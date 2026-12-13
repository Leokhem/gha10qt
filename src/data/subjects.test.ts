/**
 * Danh mục môn học phải khớp tuyệt đối với docs/specs/subjects_seed.json:
 * 54 học phần, đúng 2 môn đang mở, metadata (mã, tín chỉ, ngôn ngữ, tự chọn…)
 * không lệch, blueprint của môn đang mở tương đương exam_config trong đặc tả.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { blueprintMaxScore } from "../lib/exam/blueprint";
import { getGeneratorSuite } from "../lib/generators";
import { examBlueprintSchema } from "../lib/schemas";
import type { ExamBlueprint, SectionScoring } from "../lib/types/exam";
import { ENGINE_OVERRIDES, PROGRAM, SUBJECT_CATALOG, SUBJECT_SPEC, type SpecExamConfig } from "./subjects";

const ACTIVE = ["giai-tich", "dai-so-tuyen-tinh"];

/** exam_config của đặc tả → (loại, số câu, cách tính điểm) theo từng Phần. */
function specParts(config: SpecExamConfig): { type: string; count: number; scoring: SectionScoring }[] {
  return config.sections.map((s) => {
    if (s.scoring_mode === "progressive") {
      const scale = (["0", "1", "2", "3", "4"] as const).map((k) => s.progressive_map?.[k] ?? Number.NaN);
      return {
        type: s.type,
        count: s.count,
        scoring: { kind: "true_false_scale", scale: scale as [number, number, number, number, number] },
      };
    }
    return { type: s.type, count: s.count, scoring: { kind: "per_question", points: s.points_each ?? Number.NaN } };
  });
}

function blueprintParts(blueprint: ExamBlueprint) {
  return blueprint.parts.map((p) => ({ type: p.type, count: p.count, scoring: p.scoring }));
}

describe("danh mục môn học ↔ docs/specs/subjects_seed.json", () => {
  it("có đúng 54 học phần, slug và mã học phần không trùng", () => {
    assert.equal(SUBJECT_CATALOG.length, 54);
    assert.equal(new Set(SUBJECT_CATALOG.map((s) => s.slug)).size, 54);
    assert.equal(new Set(SUBJECT_CATALOG.map((s) => s.code)).size, 54);
    assert.deepEqual(
      SUBJECT_CATALOG.map((s) => s.slug),
      SUBJECT_SPEC.map((s) => s.slug),
      "giữ đúng thứ tự trong đặc tả (thành sort_order)",
    );
  });

  it("chỉ giai-tich và dai-so-tuyen-tinh đang mở, 52 môn còn lại sắp mở", () => {
    const active = SUBJECT_CATALOG.filter((s) => s.status === "active").map((s) => s.slug);
    assert.deepEqual(active.sort(), [...ACTIVE].sort());
    assert.equal(SUBJECT_CATALOG.filter((s) => s.status === "coming_soon").length, 52);
    for (const s of SUBJECT_CATALOG) {
      if (s.status === "active") {
        assert.ok(s.examConfig, `${s.slug}: môn đang mở phải có cấu trúc đề`);
        assert.ok(getGeneratorSuite(s.slug), `${s.slug}: môn đang mở phải có bộ generator`);
      } else {
        assert.equal(s.examConfig, null, `${s.slug}: môn sắp mở không có cấu trúc đề`);
      }
    }
  });

  it("metadata từng môn khớp đặc tả", () => {
    SUBJECT_SPEC.forEach((spec, i) => {
      const s = SUBJECT_CATALOG[i];
      assert.deepEqual(
        {
          slug: s.slug,
          name: s.name,
          nameEn: s.nameEn,
          code: s.code,
          semester: s.semester,
          credits: s.credits,
          block: s.block,
          language: s.language,
          isElective: s.isElective,
          electiveGroup: s.electiveGroup,
          prerequisiteCode: s.prerequisiteCode,
          engineType: s.engineType,
          status: s.status,
          features: s.features,
        },
        {
          slug: spec.slug,
          name: spec.name_vi,
          nameEn: spec.name_en,
          code: spec.code,
          semester: spec.semester,
          credits: spec.credits,
          block: spec.block,
          language: spec.language,
          isElective: spec.is_elective,
          electiveGroup: spec.elective_group,
          prerequisiteCode: spec.prerequisite_code,
          engineType: ENGINE_OVERRIDES[spec.slug] ?? spec.engine_type,
          status: spec.status,
          features: {
            hasLatex: spec.features.has_latex,
            hasCodeBlock: spec.features.has_code_block,
            hasFlashcards: spec.features.has_flashcards,
          },
        },
        spec.slug,
      );
    });
  });

  it("chỉ ghi đè engine_type cho môn đang mở có bộ generator", () => {
    for (const slug of Object.keys(ENGINE_OVERRIDES)) {
      const s = SUBJECT_CATALOG.find((x) => x.slug === slug);
      assert.equal(s?.status, "active", `${slug}: chỉ ghi đè engine cho môn đang mở`);
      assert.ok(getGeneratorSuite(slug), `${slug}: engine generator cần bộ generator`);
    }
  });

  it("blueprint của môn đang mở tương đương exam_config trong đặc tả", () => {
    for (const spec of SUBJECT_SPEC.filter((s) => s.status === "active")) {
      const s = SUBJECT_CATALOG.find((x) => x.slug === spec.slug);
      assert.ok(s?.examConfig && spec.exam_config, spec.slug);
      examBlueprintSchema.parse(s.examConfig);
      assert.equal(s.examConfig.durationMinutes, spec.exam_config.duration_minutes, `${spec.slug}: thời gian`);
      assert.deepEqual(blueprintParts(s.examConfig), specParts(spec.exam_config), `${spec.slug}: các Phần`);
      assert.equal(blueprintMaxScore(s.examConfig), spec.exam_config.max_score, `${spec.slug}: tổng điểm`);
    }
  });

  it("môn tự chọn đi theo nhóm (≥ 2 môn cùng học kỳ, cùng số tín chỉ)", () => {
    const groups = new Map<string, typeof SUBJECT_CATALOG>();
    for (const s of SUBJECT_CATALOG) {
      if (!s.isElective) {
        assert.equal(s.electiveGroup, null, `${s.slug}: môn bắt buộc không thuộc nhóm tự chọn`);
        continue;
      }
      assert.ok(s.electiveGroup, `${s.slug}: môn tự chọn phải có elective_group`);
      groups.set(s.electiveGroup, [...(groups.get(s.electiveGroup) ?? []), s]);
    }
    assert.ok(groups.size > 0);
    for (const [group, items] of groups) {
      assert.ok(items.length >= 2, `${group}: nhóm tự chọn chỉ có ${items.length} môn`);
      assert.equal(new Set(items.map((s) => s.semester)).size, 1, `${group}: các môn khác học kỳ`);
      assert.ok(group.startsWith(`HK${items[0].semester}_`), `${group}: tên nhóm không khớp học kỳ`);
      assert.equal(new Set(items.map((s) => s.credits)).size, 1, `${group}: số tín chỉ khác nhau`);
    }
  });

  it("môn học trước tồn tại và nằm ở học kỳ sớm hơn", () => {
    const byCode = new Map(SUBJECT_CATALOG.map((s) => [s.code, s]));
    for (const s of SUBJECT_CATALOG.filter((x) => x.prerequisiteCode)) {
      const pre = byCode.get(s.prerequisiteCode);
      assert.ok(pre, `${s.slug}: không tìm thấy môn học trước ${s.prerequisiteCode}`);
      assert.ok(pre.semester < s.semester, `${s.slug}: môn học trước ${pre.slug} không ở học kỳ sớm hơn`);
    }
  });

  it("đủ HK1–HK7 và có thông tin chương trình", () => {
    assert.deepEqual([...new Set(SUBJECT_CATALOG.map((s) => s.semester))].sort(), [1, 2, 3, 4, 5, 6, 7]);
    assert.equal(PROGRAM.code, "7510605");
    assert.ok(SUBJECT_CATALOG.every((s) => s.language === "vi" || s.language === "en"));
    assert.ok(SUBJECT_CATALOG.some((s) => s.language === "en"));
  });
});
