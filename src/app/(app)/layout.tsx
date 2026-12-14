import type { ReactNode } from "react";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { ChatLauncher } from "@/components/chat/chat-launcher";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      {children}
      {/* Chat lớp: nút nổi, chỉ kết nối Realtime khi người dùng mở khung chat. */}
      <Suspense fallback={null}>
        <ChatLauncher />
      </Suspense>
    </>
  );
}
