import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ヴァイスシュヴァルツ オンライン対戦",
  description: "ヴァイスシュヴァルツの対戦・デッキテスト用シミュレーター"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
