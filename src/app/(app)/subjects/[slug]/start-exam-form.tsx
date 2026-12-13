"use client";

import { useActionState } from "react";
import { buttonClass } from "@/components/ui";
import { startExamAction, type StartExamState } from "@/app/exam/actions";

export function StartExamForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState<StartExamState, FormData>(startExamAction, null);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="slug" value={slug} />
      {state?.error && (
        <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
          {state.error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? "Đang chuẩn bị đề…" : "Bắt đầu làm bài"}
      </button>
    </form>
  );
}
