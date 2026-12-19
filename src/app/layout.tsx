import type { Metadata, Viewport } from "next";
import { Noto_Sans_KR } from "next/font/google";
import "./globals.css";

const noto = Noto_Sans_KR({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-noto",
});

export const metadata: Metadata = {
  title: "나무랄데 없는 사람",
  description: "친구들이 남겨준 나의 모습으로 만나는 크리스마스 한정 데이팅",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "나무랄데 없는 사람",
    description: "친구에게 나를 소개하는 롤링페이퍼를 부탁해 보세요. 이브 자정에 열려요.",
    locale: "ko_KR",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1f4644",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${noto.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* 모바일 웹 우선: 데스크톱에서도 폰 폭으로 가운데 정렬 */}
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col">{children}</div>
      </body>
    </html>
  );
}
