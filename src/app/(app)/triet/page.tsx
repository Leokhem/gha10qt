import type { Metadata } from "next";
import { TabSectionTitle, TabShell } from "@/components/triet/tab-shell";
import { TRIET_CLOZE_BANK, TRIET_CONCEPT_CARDS, TRIET_META } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Khái niệm & Điền từ" };

export default function TrietConceptsPage() {
  return (
    <TabShell
      title="Phần 1: Khái niệm & Điền từ"
      description="Lật thẻ để thuộc khái niệm theo giáo trình, rồi luyện điền từ khóa vào chỗ trống."
      stats={[
        { value: TRIET_CONCEPT_CARDS.length, label: "Thẻ khái niệm" },
        { value: TRIET_CLOZE_BANK.length, label: "Câu điền từ" },
      ]}
    >
      <TabSectionTitle>Lưu ý trình bày Phần 1</TabSectionTitle>
      <ul className="space-y-2 text-sm text-ink">
        {TRIET_META.part1Notes.map((note) => (
          <li key={note} className="flex gap-2">
            <span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
            <span>{note}</span>
          </li>
        ))}
      </ul>
    </TabShell>
  );
}
