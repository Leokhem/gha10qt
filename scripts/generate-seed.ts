/**
 * Sinh supabase/seed.sql từ danh mục môn học và ngân hàng câu hỏi mẫu.
 *   npm run db:seed:generate
 * (chạy với --conditions=react-server để import được module `server-only`)
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { SAMPLE_QUESTIONS } from "../src/data/sample-questions";
import { PROGRAM, SUBJECT_CATALOG } from "../src/data/subjects";
import { toQuestionColumns, toUnifiedQuestion } from "../src/lib/questions/mapper";
import { examBlueprintSchema } from "../src/lib/schemas";

const lit = (s: string | null | undefined) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);
const json = (v: unknown) => {
  const s = JSON.stringify(v);
  if (s.includes("$json$")) throw new Error("JSON chứa chuỗi $json$");
  return `$json$${s}$json$::jsonb`;
};
const textArray = (xs: string[]) => (xs.length ? `array[${xs.map(lit).join(", ")}]::text[]` : `'{}'::text[]`);

const bool = (b: boolean) => (b ? "true" : "false");
const activeCount = SUBJECT_CATALOG.filter((s) => s.status === "active").length;

const out: string[] = [
  "-- =============================================================================",
  "-- FILE SINH TỰ ĐỘNG bởi scripts/generate-seed.ts — đừng sửa tay.",
  `-- Danh mục ${SUBJECT_CATALOG.length} học phần HK1–HK7 (${PROGRAM.code} · ${PROGRAM.name})`,
  `-- theo docs/specs/subjects_seed.json — ${activeCount} môn đang mở + câu hỏi mẫu cho các môn đang mở.`,
  "-- Cần chạy migration 20261213180000_subject_metadata.sql trước.",
  "-- =============================================================================",
  "",
  "-- Dọn môn mẫu cũ không còn trong danh mục (chỉ xóa môn chưa có câu hỏi và chưa có bài làm).",
  "delete from public.subjects s",
  `where s.slug not in (${SUBJECT_CATALOG.map((x) => lit(x.slug)).join(", ")})`,
  "  and not exists (select 1 from public.questions q where q.subject_id = s.id)",
  "  and not exists (select 1 from public.exam_attempts a where a.subject_id = s.id);",
  "",
  "-- Môn học",
];

const SUBJECT_COLUMNS = [
  "slug", "name", "semester", "description", "credits", "status", "engine_type", "exam_config", "sort_order",
  "code", "name_en", "block", "language", "is_elective", "elective_group", "prerequisite_code", "features",
];
const updateSet = SUBJECT_COLUMNS.filter((c) => c !== "slug").map((c) => `${c} = excluded.${c}`).join(", ");

SUBJECT_CATALOG.forEach((s, i) => {
  if (s.examConfig) examBlueprintSchema.parse(s.examConfig);
  const features = {
    has_latex: s.features.hasLatex,
    has_code_block: s.features.hasCodeBlock,
    has_flashcards: s.features.hasFlashcards,
  };
  const values = [
    lit(s.slug), lit(s.name), s.semester, lit(s.description), s.credits ?? "null", lit(s.status), lit(s.engineType),
    s.examConfig ? json(s.examConfig) : "null", i,
    lit(s.code), lit(s.nameEn), lit(s.block), lit(s.language), bool(s.isElective), lit(s.electiveGroup),
    lit(s.prerequisiteCode), json(features),
  ];
  out.push(
    `insert into public.subjects (${SUBJECT_COLUMNS.join(", ")})\nvalues (${values.join(", ")})\n` +
      `on conflict (slug) do update set ${updateSet};`,
  );
});

out.push("", "-- Câu hỏi mẫu");
for (const q of SAMPLE_QUESTIONS) {
  const c = toQuestionColumns(q);
  // Kiểm tra vòng: cột DB phải đọc ngược lại được thành UnifiedQuestion hợp lệ.
  toUnifiedQuestion({ ...c, content: c.content as never, answer_key: c.answer_key as never }, q.subjectSlug);
  out.push(
    `insert into public.questions (id, subject_id, type, content, answer_key, solution, topic, difficulty, tags)\n` +
      `select ${lit(c.id)}, s.id, ${lit(c.type)}, ${json(c.content)}, ${json(c.answer_key)}, ${lit(c.solution)}, ` +
      `${lit(c.topic)}, ${c.difficulty ?? "null"}, ${textArray(c.tags)}\n` +
      `from public.subjects s where s.slug = ${lit(q.subjectSlug)}\n` +
      `on conflict (id) do update set content = excluded.content, answer_key = excluded.answer_key, solution = excluded.solution,` +
      ` topic = excluded.topic, difficulty = excluded.difficulty, tags = excluded.tags;`,
  );
}

out.push(
  "",
  "-- Danh sách lớp: thêm sinh viên thật bằng SQL Editor (KHÔNG commit dữ liệu cá nhân vào repo).",
  "-- insert into public.class_whitelist (email, student_id, full_name) values",
  "--   ('sv001@example.edu.vn', 'SV0001', 'Nguyễn Văn A');",
  "",
);

const target = resolve(import.meta.dirname, "../supabase/seed.sql");
writeFileSync(target, out.join("\n"), "utf8");
console.log(`Đã ghi ${SUBJECT_CATALOG.length} môn học và ${SAMPLE_QUESTIONS.length} câu hỏi vào ${target}`);
