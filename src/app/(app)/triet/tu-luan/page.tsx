import type { Metadata } from "next";
import { EssaysTab, type EssayProblemView } from "@/components/triet/essays-tab";
import { TabShell } from "@/components/triet/tab-shell";
import { TRIET_META, TRIET_PROBLEMS } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Luyện viết 9 vấn đề" };

// Chỉ gửi xuống client các trường giao diện cần: không gửi `evaluation_hint`
// (đáp án định hướng) và từ khóa chấm của rubric.
const problems: EssayProblemView[] = TRIET_PROBLEMS.map((p) => ({
  id: p.id,
  number: p.number,
  chapter: p.chapter,
  chapter_name: p.chapter_name,
  title: p.title,
  prompts: p.sample_prompts.map(({ statement, question }) => ({ statement, question })),
  rubric: p.rubric.map(({ id, name, weight }) => ({ id, name, weight })),
  model_outline: p.model_outline,
  sample_essay: p.sample_essay,
}));

const promptCount = problems.reduce((n, p) => n + p.prompts.length, 0);

export default function TrietEssaysPage() {
  return (
    <TabShell
      title="Phần 2: Luyện viết 9 vấn đề"
      description="Chọn hoặc bốc ngẫu nhiên một đề, viết bài trong 75 phút rồi nộp để AI chấm theo thang điểm và góp ý từng ý."
      stats={[
        { value: problems.length, label: "Vấn đề" },
        { value: promptCount, label: "Đề mẫu" },
      ]}
    >
      <details className="group mb-6 rounded-xl border border-line bg-paper px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold text-ink marker:text-brand">Yêu cầu bài làm Phần 2</summary>
        <ol className="mt-2 list-decimal space-y-2 pl-5 text-ink marker:font-semibold marker:text-brand">
          {TRIET_META.examFormat.part2_requirements.map((req) => (
            <li key={req}>{req}</li>
          ))}
        </ol>
      </details>

      <EssaysTab problems={problems} durationMinutes={TRIET_META.examFormat.duration_minutes} />
    </TabShell>
  );
}
