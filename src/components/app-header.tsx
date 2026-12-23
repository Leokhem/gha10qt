import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { APP_NAME, CLASS_NAME } from "@/lib/config";
import { getCurrentStudent } from "@/lib/data/auth";
import { isPreviewMode } from "@/lib/supabase/env";
import { HeaderNav, HeaderNavFallback } from "./header-nav";
import { Icon, Skeleton } from "./ui";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const last = parts.at(-1) ?? "";
  const first = parts.length > 1 ? parts[0] : "";
  return (first.charAt(0) + last.charAt(0)).toUpperCase() || "SV";
}

async function UserMenu() {
  await connection();
  const student = await getCurrentStudent();
  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right leading-tight sm:block">
        <p className="text-sm font-semibold text-ink">{student.fullName}</p>
        <p className="font-mono text-xs text-ink-soft">{student.studentId}</p>
      </div>
      <span className="flex size-9 items-center justify-center rounded-full bg-brand-soft text-sm font-bold text-brand">
        {initials(student.fullName)}
      </span>
      {!student.isPreview && (
        <form action="/api/auth/signout" method="post">
          <button
            type="submit"
            className="flex size-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-paper-deep hover:text-ink"
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <Icon name="logout" className="size-[18px]" />
          </button>
        </form>
      )}
    </div>
  );
}

export function PreviewBanner() {
  if (!isPreviewMode()) return null;
  return (
    <div className="border-b border-amber-200 bg-amber-50 px-5 py-2 text-center text-xs font-medium text-amber-900">
      Chế độ xem trước — chưa kết nối Supabase, đang dùng dữ liệu mẫu. Xem hướng dẫn cấu hình trong README.
    </div>
  );
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/85 backdrop-blur-md">
      <PreviewBanner />
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-5">
        <Link href="/dashboard" className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand font-serif text-lg font-semibold text-white">
            ∫
          </span>
          <span className="hidden leading-tight sm:block">
            <span className="block text-sm font-bold text-ink">{APP_NAME}</span>
            <span className="block text-xs text-ink-soft">{CLASS_NAME}</span>
          </span>
        </Link>
        <Suspense fallback={<HeaderNavFallback />}>
          <HeaderNav />
        </Suspense>
        <div className="ml-auto">
          <Suspense fallback={<Skeleton className="h-9 w-40" />}>
            <UserMenu />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
