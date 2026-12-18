'use client';

import { useEffect, useState } from 'react';

const STEPS = [
  '상품 가격을 불러오는 중...',
  '보유 쿠폰을 상품별로 안분하는 중...',
  '무료배송 기준을 확인하는 중...',
  '최저가 결제 핏을 계산하는 중...',
];

export default function LoadingView() {
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 450);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="relative h-20 w-20">
        <span className="absolute inset-0 animate-ping rounded-full bg-brand-soft" />
        <span className="absolute inset-2 flex items-center justify-center rounded-full bg-gradient-to-br from-brand to-brand-dark text-2xl text-white shadow-card">
          ✦
        </span>
      </div>
      <p className="mt-8 text-lg font-extrabold">최저가 결제 핏을 계산하는 중...</p>
      <p key={step} className="mt-2 animate-pulse text-sm text-ink-muted">
        {STEPS[step]}
      </p>
      <div className="mt-6 h-1.5 w-48 overflow-hidden rounded-full bg-brand-soft">
        <div
          className="h-full rounded-full bg-brand transition-all duration-500"
          style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
        />
      </div>
    </div>
  );
}
