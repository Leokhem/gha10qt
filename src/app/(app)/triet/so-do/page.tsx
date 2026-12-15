import type { Metadata } from "next";
import { TabSectionTitle, TabShell } from "@/components/triet/tab-shell";
import { TRIET_DIAGRAM_CARDS } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Sơ đồ tổng quan" };

export default function TrietDiagramsPage() {
  const chapters = new Set(TRIET_DIAGRAM_CARDS.map((c) => c.chapter)).size;
  return (
    <TabShell
      title="Phần 1: Sơ đồ tổng quan"
      description="Nắm khung kiến thức từng chương qua sơ đồ, tập vẽ lại nhanh để dùng trong bài thi."
      stats={[
        { value: TRIET_DIAGRAM_CARDS.length, label: "Sơ đồ" },
        { value: chapters, label: "Chương" },
      ]}
    >
      <TabSectionTitle>Danh sách sơ đồ</TabSectionTitle>
      <ol className="grid gap-2 sm:grid-cols-2">
        {TRIET_DIAGRAM_CARDS.map((card) => (
          <li key={card.id} className="flex gap-3 rounded-xl border border-line px-4 py-3 text-sm">
            <span className="font-mono text-xs font-semibold text-brand tabular-nums">
              {String(card.order).padStart(2, "0")}
            </span>
            <span className="text-ink">{card.front.replace(/^Lập tổng quan sơ đồ:\s*/i, "")}</span>
          </li>
        ))}
      </ol>
    </TabShell>
  );
}
