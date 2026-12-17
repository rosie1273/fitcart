'use client';

import { COUPONS, MAX_CART_ITEMS, PLATFORM_LABEL, PRODUCTS, getProduct } from '@/lib/mockDb';
import { won } from '@/lib/format';
import type { Platform } from '@/lib/types';

interface Props {
  cartIds: string[];
  setCartIds: (ids: string[]) => void;
  couponIds: string[];
  setCouponIds: (ids: string[]) => void;
  onAnalyze: () => void;
  onDemo: () => void;
  error: string | null;
}

const PLATFORMS: Platform[] = ['ABLY', 'ZIGZAG'];

export default function CartBuilder({
  cartIds,
  setCartIds,
  couponIds,
  setCouponIds,
  onAnalyze,
  onDemo,
  error,
}: Props) {
  const toggleProduct = (id: string) => {
    if (cartIds.includes(id)) {
      setCartIds(cartIds.filter((x) => x !== id));
    } else if (cartIds.length < MAX_CART_ITEMS) {
      setCartIds([...cartIds, id]);
    }
  };

  const toggleCoupon = (id: string) => {
    setCouponIds(couponIds.includes(id) ? couponIds.filter((x) => x !== id) : [...couponIds, id]);
  };

  return (
    <div className="space-y-6">
      {/* 원클릭 데모 */}
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-brand to-[#FF8FB5] p-5 text-white shadow-card">
        <p className="text-xs font-semibold opacity-90">심사위원 체험용</p>
        <h2 className="mt-1 text-xl font-extrabold leading-snug">
          3개 상품 장바구니,
          <br />
          최저가 시뮬레이션 한 번에 보기
        </h2>
        <button
          type="button"
          onClick={onDemo}
          className="mt-4 w-full rounded-2xl bg-white py-3 text-sm font-bold text-brand-dark transition active:scale-[0.99]"
        >
          ✨ 원클릭 데모 실행
        </button>
      </section>

      {/* 상품 담기 */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-base font-bold">담을 상품</h2>
          <span className="text-xs text-ink-muted">
            {cartIds.length} / {MAX_CART_ITEMS}개 선택
          </span>
        </div>
        <p className="mb-3 text-xs text-ink-muted">
          테스트용 더미 상품입니다. 상품을 눌러 담거나 빼세요.
        </p>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {PRODUCTS.map((p) => {
            const selected = cartIds.includes(p.id);
            const disabled = !selected && cartIds.length >= MAX_CART_ITEMS;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggleProduct(p.id)}
                  disabled={disabled}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition disabled:opacity-40 ${
                    selected
                      ? 'border-brand bg-brand-soft shadow-card'
                      : 'border-transparent bg-white shadow-sm hover:border-brand-soft'
                  }`}
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F6] text-2xl">
                    {p.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-ink-muted">{p.brand}</span>
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="mt-0.5 block truncate text-[11px] text-ink-muted">
                      {PLATFORMS.filter((pf) => p.prices[pf] !== undefined)
                        .map((pf) => `${PLATFORM_LABEL[pf]} ${won(p.prices[pf] ?? 0)}`)
                        .join(' · ')}
                    </span>
                  </span>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      selected ? 'bg-brand text-white' : 'bg-gray-100 text-ink-muted'
                    }`}
                    aria-hidden="true"
                  >
                    {selected ? '✓' : '+'}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 보유 쿠폰 */}
      <section>
        <h2 className="mb-3 text-base font-bold">보유 쿠폰</h2>
        <div className="space-y-4">
          {PLATFORMS.map((pf) => {
            const list = COUPONS.filter((c) => c.platform === pf);
            return (
              <div key={pf}>
                <p className="mb-2 text-xs font-bold text-ink-muted">{PLATFORM_LABEL[pf]}</p>
                <ul className="space-y-2">
                  {list.map((c) => {
                    const checked = couponIds.includes(c.id);
                    return (
                      <li key={c.id}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleCoupon(c.id)}
                            className="h-4 w-4 accent-[#FF4F8B]"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">{c.name}</span>
                            <span className="block text-[11px] text-ink-muted">
                              {won(c.minOrder)} 이상
                              {c.targetProductIds
                                ? ` · 지정 상품 ${c.targetProductIds
                                    .map((id) => getProduct(id)?.name)
                                    .filter(Boolean)
                                    .join(', ')}에만 적용`
                                : ''}
                            </span>
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onAnalyze}
        disabled={cartIds.length === 0}
        className="sticky bottom-4 w-full rounded-2xl bg-ink py-4 text-base font-bold text-white shadow-card transition active:scale-[0.99] disabled:bg-gray-300"
      >
        최저가 조합 찾기
      </button>
    </div>
  );
}
