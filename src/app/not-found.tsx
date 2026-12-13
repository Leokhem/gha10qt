import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <p className="font-serif text-7xl font-semibold text-brand/25">404</p>
      <h1 className="mt-4 text-xl font-bold">Không tìm thấy trang</h1>
      <p className="mt-2 max-w-sm text-ink-soft">
        Môn học hoặc bài làm này không tồn tại, hoặc bạn không có quyền xem.
      </p>
      <Link href="/dashboard" className={buttonClass("primary", "md", "mt-8")}>
        Về Dashboard
      </Link>
    </main>
  );
}
