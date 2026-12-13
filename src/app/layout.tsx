import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Noto_Serif } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import { APP_NAME } from "@/lib/config";

const uiFont = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui",
  display: "swap",
});

const textFont = Noto_Serif({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600"],
  variable: "--font-text",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Ứng dụng ôn thi nội bộ của lớp: đề 3 phần, chấm tự động, xem lời giải chi tiết.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#4b2a91",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${uiFont.variable} ${textFont.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
