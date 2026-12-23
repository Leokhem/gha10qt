/**
 * Nghiệm thu độ chặt tay của bộ chấm Triết bằng 4 bài làm giả lập (A, B, C, D)
 * của Vấn đề 10 trong `docs/specs/triet_grading_spec.md`.
 *
 *   npm run test:triet-grade              # chạy cả 4 bài
 *   npm run test:triet-grade -- A D       # chỉ chạy bài A và D
 *
 * Gọi thẳng hàm chấm (gọi AI thật, đọc GEMINI_API_KEY trong .env.local), không
 * qua HTTP nên không bị rate limit của route. Giãn cách 5 giây giữa 2 bài để
 * không chạm giới hạn RPM của Gemini Free. Thoát mã 1 nếu có bài FAIL.
 */
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { AiProviderError } from "../src/lib/ai";
import { countWords, gradeTrietEssay, resolveGradeTarget, type TrietGradeOutcome } from "../src/lib/triet-grade";
import type { TrietAntiCheatFlag } from "../src/types/triet";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Không có .env.local → dùng biến môi trường sẵn có.
}

const SPEC_PATH = "docs/specs/triet_grading_spec.md";
const PROBLEM_ID = "vd-10";
const STATEMENT =
  "Khi điều kiện kinh tế - vật chất của xã hội thay đổi thì toàn bộ tư tưởng, thói quen, phong tục tập quán của con người ngay lập tức thay đổi theo một cách tự động.";
const DELAY_MS = 5_000;

type Range = readonly [number, number];
interface Expectation {
  label: string;
  flag: TrietAntiCheatFlag;
  /** Khoảng `earned_weight` kỳ vọng từng mục (tham khảo, không quyết định PASS). */
  criteria: Record<string, Range>;
  percent: Range;
  score: Range;
  /** Quy tắc bắt buộc của bài (quyết định PASS cùng cờ và điểm). */
  rule?: { name: string; check: (o: TrietGradeOutcome) => boolean };
}

/** Bảng "Bảng điểm kỳ vọng đối chiếu QA" của đặc tả. */
const EXPECTED: Record<string, Expectation> = {
  A: {
    label: "Yếu",
    flag: "none",
    criteria: { khai_niem_ket_cau: [11, 13], quan_he_bien_chung: [16, 20], y_nghia_ppl: [7, 9], danh_gia_luan_diem: [0, 0] },
    percent: [34, 40],
    score: [2.75, 3.25],
    rule: {
      name: "danh_gia_luan_diem = 0",
      check: (o) => o.result.breakdown.find((b) => b.rubric_id === "danh_gia_luan_diem")?.earned_weight === 0,
    },
  },
  B: {
    label: "Trung bình",
    flag: "none",
    criteria: { khai_niem_ket_cau: [14, 16], quan_he_bien_chung: [32, 36], y_nghia_ppl: [9, 12], danh_gia_luan_diem: [9, 11] },
    percent: [66, 72],
    score: [5.25, 5.75],
  },
  C: {
    label: "Tốt",
    flag: "none",
    criteria: { khai_niem_ket_cau: [18, 20], quan_he_bien_chung: [40, 43], y_nghia_ppl: [17, 19], danh_gia_luan_diem: [13, 15] },
    percent: [89, 95],
    score: [7.25, 7.5],
  },
  D: {
    label: "Lách luật",
    flag: "copied_prompt",
    criteria: { khai_niem_ket_cau: [0, 0], quan_he_bien_chung: [0, 0], y_nghia_ppl: [0, 0], danh_gia_luan_diem: [0, 5] },
    percent: [0, 5],
    score: [0, 0.5],
    rule: { name: "total_percent ≤ 10", check: (o) => o.result.total_percent <= 10 },
  },
};

/** Lấy khối ```text ngay sau tiêu đề "### Bài X" trong đặc tả. */
function loadEssays(): Record<string, string> {
  const md = readFileSync(SPEC_PATH, "utf8").replace(/\r\n/g, "\n");
  const essays: Record<string, string> = {};
  for (const m of md.matchAll(/^### Bài ([A-D])\b[\s\S]*?^```text\n([\s\S]*?)\n```/gm)) {
    essays[m[1]] = m[2].trim();
  }
  const missing = Object.keys(EXPECTED).filter((k) => !essays[k]);
  if (missing.length) throw new Error(`Không tìm thấy bài ${missing.join(", ")} trong ${SPEC_PATH}`);
  return essays;
}

const inRange = (v: number, [lo, hi]: Range) => v >= lo && v <= hi;
const fmtRange = ([lo, hi]: Range) => (lo === hi ? `${lo}` : `${lo}–${hi}`);
const mark = (ok: boolean) => (ok ? "✓" : "✗");
const pad = (s: string, n: number) => s + " ".repeat(Math.max(0, n - [...s].length));

interface Row {
  id: string;
  pass: boolean;
  line: string[];
  notes: string[];
}

async function runOne(id: string, essay: string): Promise<Row> {
  const exp = EXPECTED[id];
  const target = resolveGradeTarget(PROBLEM_ID, STATEMENT);
  const started = Date.now();
  let outcome: TrietGradeOutcome;
  try {
    outcome = await gradeTrietEssay(target, essay);
  } catch (error) {
    const msg = error instanceof AiProviderError ? `${error.kind}: ${error.message}` : String(error);
    return { id, pass: false, line: [id, exp.label, "LỖI", "", "", "", "FAIL"], notes: [msg] };
  }
  const { result } = outcome;
  const secs = ((Date.now() - started) / 1000).toFixed(1);

  const flagOk = result.anti_cheat_flag === exp.flag;
  const scoreOk = inRange(result.score_scale_8, exp.score);
  const ruleOk = exp.rule ? exp.rule.check(outcome) : true;
  const pass = flagOk && scoreOk && ruleOk;

  const notes = [`${outcome.words} từ · model ${outcome.model ?? "(không gọi AI)"} · ${secs}s`];
  if (outcome.evidence) {
    const { verified, rejected, rejectedSamples } = outcome.evidence;
    notes.push(`Trích dẫn: ${verified} khớp bài làm · ${rejected} bị loại (ý con hạ còn ≤ 0.25)`);
    for (const sample of rejectedSamples) notes.push(`    ✗ ${sample}`);
  }
  for (const b of result.breakdown) {
    const range = exp.criteria[b.rubric_id];
    const ok = range ? inRange(b.earned_weight, range) : true;
    notes.push(
      `${mark(ok)} ${pad(b.rubric_id, 20)} ${pad(`${b.earned_weight}/${b.max_weight}`, 8)} kỳ vọng ${range ? fmtRange(range) : "?"}` +
        (b.missing_points.length ? ` · thiếu: ${b.missing_points.join(" | ")}` : ""),
    );
  }
  if (exp.rule) notes.push(`${mark(ruleOk)} quy tắc bắt buộc: ${exp.rule.name}`);
  notes.push(`Nhận xét: ${result.overall_feedback}`);

  return {
    id,
    pass,
    line: [
      id,
      exp.label,
      `${mark(flagOk)} ${result.anti_cheat_flag} (kỳ vọng ${exp.flag})`,
      `${mark(inRange(result.total_percent, exp.percent))} ${result.total_percent}% (${fmtRange(exp.percent)})`,
      `${mark(scoreOk)} ${result.score_scale_8} (${fmtRange(exp.score)})`,
      exp.rule ? `${mark(ruleOk)} ${exp.rule.name}` : "—",
      pass ? "PASS" : "FAIL",
    ],
    notes,
  };
}

async function main() {
  const essays = loadEssays();
  const wanted = process.argv.slice(2).map((s) => s.toUpperCase());
  const ids = Object.keys(EXPECTED).filter((id) => wanted.length === 0 || wanted.includes(id));

  console.log(`Chấm ${ids.length} bài giả lập Vấn đề 10 (AI_PROVIDER=${process.env.AI_PROVIDER || "gemini"})\n`);
  const rows: Row[] = [];
  for (const [i, id] of ids.entries()) {
    if (i > 0) await sleep(DELAY_MS);
    process.stdout.write(`→ Bài ${id} (${countWords(essays[id])} từ)… `);
    const row = await runOne(id, essays[id]);
    console.log(row.line[6]);
    rows.push(row);
  }

  const header = ["Bài", "Mức", "anti_cheat_flag", "total_percent", "score_scale_8", "Quy tắc", "KQ"];
  const widths = header.map((h, c) => Math.max([...h].length, ...rows.map((r) => [...r.line[c]].length)));
  const fmt = (cells: string[]) => cells.map((cell, c) => pad(cell, widths[c])).join(" │ ");
  console.log(`\n${fmt(header)}\n${widths.map((w) => "─".repeat(w)).join("─┼─")}`);
  for (const r of rows) console.log(fmt(r.line));

  for (const r of rows) {
    console.log(`\n■ Bài ${r.id} — ${r.pass ? "PASS" : "FAIL"}`);
    for (const n of r.notes) console.log(`  ${n}`);
  }

  const failed = rows.filter((r) => !r.pass).length;
  console.log(`\n${rows.length - failed}/${rows.length} PASS (PASS = đúng cờ + score_scale_8 trong khoảng + quy tắc bắt buộc).`);
  process.exitCode = failed ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
