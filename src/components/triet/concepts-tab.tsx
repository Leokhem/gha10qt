"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";
import { ClozePractice, type ClozeItem } from "./cloze-practice";
import { Segmented } from "./controls";
import { FlashcardDeck, type DeckCard } from "./flashcard-deck";

type Mode = "cards" | "cloze";

/**
 * Tab 1: công tắc giữa lật thẻ và điền từ. Cả hai chế độ luôn được mount (chỉ
 * ẩn đi) để chuyển qua lại không mất câu trả lời đang điền.
 */
export function ConceptsTab({ cards, cloze }: { cards: readonly DeckCard[]; cloze: readonly ClozeItem[] }) {
  const [mode, setMode] = useState<Mode>("cards");
  return (
    <div>
      <Segmented<Mode>
        label="Chế độ ôn tập"
        value={mode}
        onChange={setMode}
        options={[
          {
            value: "cards",
            label: (
              <>
                <Icon name="rotate" className="size-4" /> Lật thẻ
                <span className="text-xs font-medium text-ink-soft tabular-nums">{cards.length}</span>
              </>
            ),
          },
          {
            value: "cloze",
            label: (
              <>
                <Icon name="list" className="size-4" /> Luyện điền từ
                <span className="text-xs font-medium text-ink-soft tabular-nums">{cloze.length}</span>
              </>
            ),
          },
        ]}
      />
      <div className="mt-5" hidden={mode !== "cards"}>
        <FlashcardDeck cards={cards} />
      </div>
      <div className="mt-5" hidden={mode !== "cloze"}>
        <ClozePractice items={cloze} />
      </div>
    </div>
  );
}
