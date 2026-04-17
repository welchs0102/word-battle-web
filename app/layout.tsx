import type { Metadata } from 'next';
import { Black_Han_Sans, Noto_Sans_KR } from 'next/font/google';
import './globals.css';

// Black Han Sans — 제목/효과음용 굵은 한글 폰트. 격투게임 톤의 근간.
const blackHanSans = Black_Han_Sans({
  variable: '--font-black-han-sans',
  subsets: ['latin'],
  weight: '400',
});

// Noto Sans KR — 본문/입력용. 한글 서브셋 필수.
const notoSansKR = Noto_Sans_KR({
  variable: '--font-noto-sans-kr',
  subsets: ['latin'],
  weight: ['400', '700', '900'],
});

export const metadata: Metadata = {
  title: 'Word Battle',
  description: '한국어 끝말잇기 대전 게임',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="ko"
      className={`${blackHanSans.variable} ${notoSansKR.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--wb-bg)] text-black">{children}</body>
    </html>
  );
}
