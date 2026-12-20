import { PLATFORM_HOME, PLATFORM_LABEL } from '@/lib/mockDb';
import { signedWon, won } from '@/lib/format';
import type { CheckoutPlan, FitReport as Report, OrderPlan } from '@/lib/types';

interface Props {
  report: Report;
  onReset: () => void;
}

function PlanCard({
  plan,
  highlight = false,
  label,
}: {
  plan: CheckoutPlan | null;
  highlight?: boolean;
  label: string;
}) {
  if (!plan) {
    return (
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-bold">{label}</p>
        <p className="mt-2 text-xs text-ink-muted">이 장바구니는 해당 플랫폼에서 모두 살 수 없어요.</p>
      </div>
    );
  }
  return (
    <div
      className={`rounded-2xl p-4 ${
        highlight ? 'bg-gradient-to-br from-brand to-brand-dark text-white shadow-card' : 'bg-white shadow-sm'
      }`}
    >
      <p className={`text-xs font-semibold ${highlight ? 'opacity-90' : 'text-ink-muted'}`}>{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{won(plan.payable)}</p>
      <p className={`mt-1 text-[11px] ${highlight ? 'opacity-90' : 'text-ink-muted'}`}>
        상품 {won(plan.merchandise)} · 쿠폰 -{won(plan.couponDiscount)} · 배송비 {won(plan.shippingFee)}
      </p>
    </div>
  );
}

function OrderRow({ order, index, total }: { order: OrderPlan; index: number; total: number }) {
  const label = PLATFORM_LABEL[order.platform];
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold">
          {total > 1 ? `주문 ${index + 1} · ` : ''}
          {label}
        </p>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-ink-muted">
          {order.freeShipping ? '무료배송' : `배송비 ${won(order.shippingFee)}`}
        </span>
      </div>

      <ul className="mt-3 space-y-2">
        {order.items.map((item, itemIndex) => (
          <li key={`${item.productId}-${itemIndex}`} className="flex items-start justify-between gap-2 text-xs">
            <span className="min-w-0 flex-1 truncate text-ink-muted">{item.name}</span>
            <span className="shrink-0 text-right">
              {item.discountShare > 0 && (
                <span className="block text-[11px] text-ink-muted line-through">{won(item.price)}</span>
              )}
              <span className="font-semibold">{won(item.effectivePrice)}</span>
              {item.discountShare > 0 && (
                <span className="block text-[10px] text-brand-dark">쿠폰 안분 -{won(item.discountShare)}</span>
              )}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-3 space-y-1 border-t border-dashed border-gray-200 pt-3 text-xs">
        {order.couponName && (
          <div className="flex justify-between text-brand-dark">
            <span className="truncate pr-2">🎟 {order.couponName}</span>
            <span className="shrink-0">-{won(order.couponDiscount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold">
          <span>이 주문 결제액</span>
          <span>{won(order.payable)}</span>
        </div>
      </div>

      <a
        href={PLATFORM_HOME[order.platform]}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 block rounded-xl bg-ink py-2.5 text-center text-sm font-bold text-white transition active:scale-[0.99]"
      >
        {label}에서 이 주문 진행하기 →
      </a>
    </div>
  );
}

export default function FitReport({ report, onReset }: Props) {
  const fit = report.plans.FITCART;
  const savingsPositive = report.savings > 0;

  return (
    <div className="space-y-6 pb-10">
      {/* 절약 금액 히어로 */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-brand-dark p-6 text-white shadow-card">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">
            Fit-Report · {report.mode === 'ai' ? 'AI 분석' : '로컬 엔진'}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="rounded-full bg-white px-4 py-2 text-xs font-extrabold text-brand-dark shadow-md transition hover:bg-brand-soft active:scale-[0.97]"
          >
            ↺ 다시 담기
          </button>
        </div>
        <p className="mt-5 text-sm font-semibold opacity-90">{report.headline}</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">
          {savingsPositive ? won(report.savings) : '0원'}
        </p>
        {savingsPositive && (
          <span className="mt-3 inline-block rounded-full bg-white px-3 py-1 text-sm font-extrabold text-brand-dark">
            {report.savingsPercent}% 절약
          </span>
        )}
        <p className="mt-3 text-[11px] opacity-80">{report.modeNote}</p>
      </section>

      {/* 기존 vs 추천 비교 */}
      <section>
        <h2 className="mb-3 text-base font-bold">결제 방식 비교</h2>
        <div className="grid grid-cols-2 gap-3">
          <PlanCard plan={report.baseline} label="기존 결제 방식" />
          <PlanCard plan={fit} highlight label="핏카트 추천 조합" />
        </div>
        {report.advice.length > 0 && (
          <ul className="mt-4 space-y-2 rounded-2xl bg-white p-4 shadow-sm">
            {report.advice.map((line, i) => (
              <li key={i} className="flex gap-2 text-sm">
                <span className="text-brand">✦</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 플랫폼별 결제 플랜 */}
      <section>
        <h2 className="mb-3 text-base font-bold">결제 플랜 비교</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <PlanCard plan={report.plans.ABLY_ONLY} label="에이블리 단독 결제" />
          <PlanCard plan={report.plans.ZIGZAG_ONLY} label="지그재그 단독 결제" />
        </div>
      </section>

      {/* 추천 조합 상세 */}
      <section>
        <h2 className="mb-3 text-base font-bold">
          핏카트 추천 주문 {fit.orders.length > 1 && <span className="text-brand">({fit.orders.length}건 분할)</span>}
        </h2>
        <div className="space-y-3">
          {fit.orders.map((order, i) => (
            <OrderRow key={i} order={order} index={i} total={fit.orders.length} />
          ))}
        </div>
      </section>

      {/* 상품 구성 요약 */}
      <section className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-xs font-bold text-ink-muted">담은 상품 {report.items.length}개</p>
        <p className="mt-2 text-sm">
          {report.items.map((i) => `${i.emoji} ${i.name}`).join('  ·  ')}
        </p>
        <p className="mt-2 text-xs text-ink-muted">
          기존 방식 대비 최종 결제액 차이 {signedWon(-report.savings)}
        </p>
      </section>

      {report.notes.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-ink-muted">참고 사항</h2>
          <ul className="space-y-1.5 text-xs text-ink-muted">
            {report.notes.map((n, i) => (
              <li key={i}>• {n}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-center text-[11px] leading-relaxed text-ink-muted">
        본 결과는 MVP 시연용 모의 데이터(가격·쿠폰·배송 정책)로 계산되었으며, 실제 결제 금액과 다를 수 있습니다.
      </p>
    </div>
  );
}
