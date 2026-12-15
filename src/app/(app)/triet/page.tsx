import type { Metadata } from "next";
import type { ClozeItem } from "@/components/triet/cloze-practice";
import { ConceptsTab } from "@/components/triet/concepts-tab";
import type { DeckCard } from "@/components/triet/flashcard-deck";
import { TabShell } from "@/components/triet/tab-shell";
import { TRIET_CLOZE_BANK, TRIET_CONCEPT_CARDS, TRIET_KEY_TERM_CARDS, TRIET_META } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Khái niệm & Điền từ" };

// Chỉ gửi xuống client các trường giao diện cần.
const cards: DeckCard[] = [...TRIET_CONCEPT_CARDS, ...TRIET_KEY_TERM_CARDS].map((c) => ({
  id: c.id,
  category: c.category,
  chapter: c.chapter,
  front: c.front,
  back: c.back,
  key_terms: c.key_terms,
  ...("exam_tip" in c ? { exam_tip: c.exam_tip } : {}),
}));

const cloze: ClozeItem[] = TRIET_CLOZE_BANK.map((q) => ({
  id: q.id,
  chapter: q.chapter,
  difficulty: q.difficulty,
  prompt: q.prompt,
  answers: q.answers,
  acceptable_variants: q.acceptable_variants,
}));

export default function TrietConceptsPage() {
  return (
    <TabShell
      title="Phần 1: Khái niệm & Điền từ"
      description="Lật thẻ để thuộc khái niệm theo giáo trình, rồi luyện điền từ khóa vào chỗ trống."
      stats={[
        { value: cards.length, label: "Thẻ" },
        { value: cloze.length, label: "Câu điền từ" },
      ]}
    >
      <ConceptsTab cards={cards} cloze={cloze} />

      <details className="group mt-8 rounded-xl border border-line bg-paper px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold text-ink marker:text-brand">Lưu ý trình bày Phần 1</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
          {TRIET_META.part1Notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </details>
    </TabShell>
  );
}
