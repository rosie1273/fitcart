import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '핏카트 FitCart | 내 통장에 딱 맞춘 결제 핏',
  description:
    '에이블리·지그재그 보유 쿠폰과 배송비까지 계산해 장바구니 최저 실결제 조합을 찾아주는 패션 쇼핑 도우미',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#3CC7D6',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
