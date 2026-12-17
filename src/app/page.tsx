'use client';

import { useState } from 'react';
import CartBuilder from '@/components/CartBuilder';
import FitReport from '@/components/FitReport';
import Header from '@/components/Header';
import LoadingView from '@/components/LoadingView';
import { COUPONS, DEMO_CART_IDS } from '@/lib/mockDb';
import type { FitReport as Report } from '@/lib/types';

type Stage = 'input' | 'loading' | 'report';

const ALL_COUPON_IDS = COUPONS.map((c) => c.id);
const MIN_LOADING_MS = 1800; // 로딩 연출이 너무 짧게 지나가지 않도록

export default function Home() {
  const [stage, setStage] = useState<Stage>('input');
  const [cartIds, setCartIds] = useState<string[]>(DEMO_CART_IDS);
  const [couponIds, setCouponIds] = useState<string[]>(ALL_COUPON_IDS);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyze(ids: string[] = cartIds, coupons: string[] = couponIds) {
    setError(null);
    setStage('loading');
    const started = Date.now();
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productIds: ids, couponIds: coupons }),
      });
      const data = (await res.json()) as Report & { error?: string };
      if (!res.ok) throw new Error(data.error ?? '계산에 실패했어요. 다시 시도해 주세요.');

      const elapsed = Date.now() - started;
      if (elapsed < MIN_LOADING_MS) {
        await new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS - elapsed));
      }
      setReport(data);
      setStage('report');
    } catch (err) {
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했어요.');
      setStage('input');
    }
  }

  function runDemo() {
    setCartIds(DEMO_CART_IDS);
    setCouponIds(ALL_COUPON_IDS);
    void analyze(DEMO_CART_IDS, ALL_COUPON_IDS);
  }

  function reset() {
    setReport(null);
    setStage('input');
  }

  return (
    <>
      <Header />
      <main className="mx-auto max-w-2xl px-4 pb-16 pt-6">
        {stage === 'input' && (
          <CartBuilder
            cartIds={cartIds}
            setCartIds={setCartIds}
            couponIds={couponIds}
            setCouponIds={setCouponIds}
            onAnalyze={() => void analyze()}
            onDemo={runDemo}
            error={error}
          />
        )}
        {stage === 'loading' && <LoadingView />}
        {stage === 'report' && report && <FitReport report={report} onReset={reset} />}
      </main>
    </>
  );
}
