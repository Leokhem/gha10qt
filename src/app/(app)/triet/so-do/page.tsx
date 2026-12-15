import type { Metadata } from "next";
import { DiagramsTab, type DiagramItem } from "@/components/triet/diagrams-tab";
import { TabShell } from "@/components/triet/tab-shell";
import { TRIET_DIAGRAM_CARDS, TRIET_META } from "@/lib/triet-data";

export const metadata: Metadata = { title: "Triết học: Sơ đồ tổng quan" };

const diagrams: DiagramItem[] = TRIET_DIAGRAM_CARDS.map((c) => ({
  id: c.id,
  order: c.order,
  chapter: c.chapter,
  title: c.front.replace(/^Lập tổng quan sơ đồ:\s*/i, ""),
  back: c.back,
  mermaid_code: c.mermaid_code,
  exam_tip: c.exam_tip,
}));

/** Lưu ý của giảng viên về cách vẽ sơ đồ (lấy từ `meta.part1_notes`). */
const diagramNote =
  TRIET_META.part1Notes.find((n) => /sơ đồ/i.test(n)) ??
  "Khi vẽ sơ đồ trong bài thi KHÔNG cần đóng khung để tiết kiệm thời gian.";

export default function TrietDiagramsPage() {
  const chapters = new Set(diagrams.map((d) => d.chapter)).size;
  return (
    <TabShell
      title="Phần 1: Sơ đồ tổng quan"
      description="Nắm khung kiến thức từng chương qua sơ đồ, đối chiếu dạng chữ phân nhánh và tập vẽ lại nhanh."
      stats={[
        { value: diagrams.length, label: "Sơ đồ" },
        { value: chapters, label: "Chương" },
      ]}
    >
      <DiagramsTab diagrams={diagrams} note={diagramNote} />
    </TabShell>
  );
}
