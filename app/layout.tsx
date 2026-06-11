import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "추경 예산 변경요청 취합",
  description: "추가경정예산 편성을 위한 예산 변경요청 취합 시스템",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
