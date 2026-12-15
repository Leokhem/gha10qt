import type { Metadata } from "next";
import { TabSectionTitle, TabShell } from "@/components/triet/tab-shell";
import { TRIET_META, TRIET_PROBLEMS } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Luyện viết 9 vấn đề" };

export default function TrietEssaysPage() {
  const prompts = TRIET_PROBLEMS.reduce((n, p) => n + p.sample_prompts.length, 0);
  return (
    <TabShell
      wip
      title="Phần 2: Luyện viết 9 vấn đề"
      description="Viết bài luận theo đề mẫu, được chấm theo rubric và nhận góp ý chi tiết từng ý."
      stats={[
        { value: TRIET_PROBLEMS.length, label: "Vấn đề" },
        { value: prompts, label: "Đề mẫu" },
      ]}
    >
      <TabSectionTitle>Yêu cầu bài làm</TabSectionTitle>
      <ol className="list-decimal space-y-2 pl-5 text-sm text-ink marker:font-semibold marker:text-brand">
        {TRIET_META.examFormat.part2_requirements.map((req) => (
          <li key={req}>{req}</li>
        ))}
      </ol>

      <div className="mt-6">
        <TabSectionTitle>9 vấn đề</TabSectionTitle>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {TRIET_PROBLEMS.map((p) => (
            <li key={p.id} className="flex gap-3 rounded-xl border border-line px-4 py-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-soft font-serif text-sm font-semibold text-brand">
                {p.number}
              </span>
              <span className="min-w-0">
                <span className="block text-sm leading-snug font-semibold text-ink">{p.title}</span>
                <span className="mt-0.5 block text-xs text-ink-soft">{p.chapter_name}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </TabShell>
  );
}
