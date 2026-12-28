import type { Metadata } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import "./styles/css/reset.css";
import "./styles/css/base.css";
import "./styles/css/global.css";
import AuthProvider from "./components/AuthProvider";

const serif = Shippori_Mincho({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const sans = Zen_Kaku_Gothic_New({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  title: "travelvoices | あなたの旅には、きっと意味がある",
  description: "行った人の実体験から、次の旅を決められる場所。旅の記録を無料・有料・サブスクで読み、投稿できます。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body
        className={`${serif.variable} ${sans.variable}`}
      >
        <AuthProvider />
        {children}
      </body>
    </html>
  );
}
