import type { Metadata } from "next";
import { Suspense } from "react";
import { MathText } from "@/components/math-text";
import { Icon, Skeleton } from "@/components/ui";
import { APP_NAME, CLASS_NAME } from "@/lib/config";
import { isPreviewMode } from "@/lib/supabase/env";
import { AuthPanel } from "./auth-panel";

export const metadata: Metadata = { title: "Đăng nhập" };

const FEATURES = [
  "Đề 3 phần: trắc nghiệm, đúng/sai, trả lời ngắn",
  "Chấm tự động, xem lời giải chi tiết ngay sau khi nộp",
  "Chỉ sinh viên có tên trong danh sách lớp mới kích hoạt được",
];

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-brand-strong px-12 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="relative">
          <p className="text-sm font-semibold tracking-[0.2em] text-white/60 uppercase">{CLASS_NAME}</p>
          <h1 className="mt-4 font-serif text-5xl leading-tight font-semibold">{APP_NAME}</h1>
          <p className="mt-4 max-w-md text-lg text-white/75">
            Ôn đúng cấu trúc đề, làm bài có giờ, xem lại lời giải từng câu.
          </p>
        </div>

        <div className="relative my-10 max-w-md rotate-[-1.5deg] rounded-2xl bg-paper p-6 text-ink shadow-2xl">
          <p className="text-xs font-semibold tracking-wider text-margin uppercase">Phần III · Câu 2</p>
          <MathText
            className="mt-3 block font-serif text-lg"
            text={String.raw`Tính $\displaystyle\int_1^{e} \frac{\ln x}{x}\,dx$.`}
          />
          <div className="mt-4 flex items-center gap-3">
            <span className="rounded-lg border-2 border-brand px-4 py-1.5 font-mono text-lg font-semibold text-brand">
              0,5
            </span>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
              <Icon name="check" /> Chính xác
            </span>
          </div>
        </div>

        <ul className="relative space-y-3 text-white/85">
          {FEATURES.map((f) => (
            <li key={f} className="flex items-start gap-3">
              <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/15">
                <Icon name="check" className="size-3" />
              </span>
              {f}
            </li>
          ))}
        </ul>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <p className="text-xs font-semibold tracking-[0.2em] text-ink-soft uppercase">{CLASS_NAME}</p>
            <h1 className="mt-2 font-serif text-3xl font-semibold text-brand-strong">{APP_NAME}</h1>
          </div>
          <Suspense fallback={<Skeleton className="h-[460px]" />}>
            <AuthPanel previewMode={isPreviewMode()} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
