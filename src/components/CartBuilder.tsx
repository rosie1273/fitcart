'use client';

import CouponForm from '@/components/CouponForm';
import ProductForm from '@/components/ProductForm';
import { COUPONS, MAX_CART_ITEMS, PLATFORM_LABEL, PRODUCTS, DEMO_CART_IDS, getProduct } from '@/lib/mockDb';
import { won } from '@/lib/format';
import type { Coupon, Platform, Product } from '@/lib/types';

interface Props {
  items: Product[];
  setItems: (items: Product[]) => void;
  coupons: Coupon[];
  setCoupons: (coupons: Coupon[]) => void;
  onAnalyze: () => void;
  error: string | null;
}

const PLATFORMS: Platform[] = ['ABLY', 'ZIGZAG'];

/** 쿠폰 조건을 한 줄 요약 (예: 10% · 최대 8,000원 · 40,000원 이상 · 전체 상품) */
function describeCoupon(c: Coupon, items: Product[]): string {
  const parts: string[] = [];
  parts.push(c.type === 'fixed' ? won(c.value) : `${c.value}%`);
  if (c.maxDiscount) parts.push(`최대 ${won(c.maxDiscount)}`);
  parts.push(c.minOrder > 0 ? `${won(c.minOrder)} 이상` : '금액 제한 없음');
  if (c.targetProductIds) {
    const names = c.targetProductIds
      .map((id) => items.find((i) => i.id === id)?.name)
      .filter((n): n is string => Boolean(n));
    parts.push(names.length > 0 ? `${names.join(', ')}만` : '선택 상품 (담기 전)');
  } else {
    parts.push('전체 상품');
  }
  return parts.join(' · ');
}

export default function CartBuilder({ items, setItems, coupons, setCoupons, onAnalyze, error }: Props) {
  const isFull = items.length >= MAX_CART_ITEMS;

  const addItem = (product: Product) => {
    if (items.length < MAX_CART_ITEMS) setItems([...items, product]);
  };
  const removeItem = (index: number) => setItems(items.filter((_, i) => i !== index));
  const clearItems = () => setItems([]);

  const toggleSample = (product: Product) => {
    const exists = items.some((i) => i.id === product.id);
    if (exists) setItems(items.filter((i) => i.id !== product.id));
    else if (!isFull) setItems([...items, product]);
  };

  const loadSampleItems = () => {
    setItems(DEMO_CART_IDS.map((id) => getProduct(id)).filter((p): p is Product => Boolean(p)));
  };

  const addCoupon = (coupon: Coupon) => setCoupons([...coupons, coupon]);
  const removeCoupon = (id: string) => setCoupons(coupons.filter((c) => c.id !== id));
  const loadSampleCoupons = () => {
    const existing = new Set(coupons.map((c) => c.id));
    setCoupons([...coupons, ...COUPONS.filter((c) => !existing.has(c.id))]);
  };

  return (
    <div className="space-y-7">
      {/* 담은 상품 */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-base font-bold">담은 상품</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-muted">
              {items.length} / {MAX_CART_ITEMS}개
            </span>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearItems}
                className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink-muted shadow-sm transition hover:bg-gray-100 active:scale-[0.98]"
              >
                전체 빼기
              </button>
            )}
          </div>
        </div>
        {items.length === 0 ? (
          <p className="rounded-2xl bg-white p-4 text-center text-sm text-ink-muted shadow-sm">
            아직 담은 상품이 없어요. 아래에서 링크로 추가하거나 샘플을 담아 보세요.
          </p>
        ) : (
          <ul className="space-y-2">
            {items.map((item, index) => (
              <li key={item.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-xl">
                  {item.emoji}
                </span>
                <span className="min-w-0 flex-1">
                  {item.brand && <span className="block text-[11px] font-semibold text-ink-muted">{item.brand}</span>}
                  <span className="block truncate text-sm font-semibold">{item.name}</span>
                  <span className="block truncate text-[11px] text-ink-muted">
                    {PLATFORMS.filter((pf) => item.prices[pf] !== undefined)
                      .map((pf) => `${PLATFORM_LABEL[pf]} ${won(item.prices[pf] ?? 0)}`)
                      .join(' · ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(index)}
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-gray-100"
                  aria-label={`${item.name} 빼기`}
                >
                  빼기
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 링크로 상품 추가 */}
      <section>
        <h2 className="mb-3 text-base font-bold">링크로 상품 추가</h2>
        <ProductForm onAdd={addItem} disabled={isFull} />
        {isFull && <p className="mt-2 text-xs text-ink-muted">최대 {MAX_CART_ITEMS}개까지 담을 수 있어요.</p>}
      </section>

      {/* 샘플 상품 */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">샘플 상품</h2>
          <button
            type="button"
            onClick={loadSampleItems}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-brand-dark shadow-sm transition active:scale-[0.98]"
          >
            샘플 {DEMO_CART_IDS.length}개 담기
          </button>
        </div>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {PRODUCTS.map((p) => {
            const selected = items.some((i) => i.id === p.id);
            const disabled = !selected && isFull;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => toggleSample(p)}
                  disabled={disabled}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition disabled:opacity-40 ${
                    selected ? 'border-brand bg-brand-soft' : 'border-transparent bg-white shadow-sm hover:border-brand-soft'
                  }`}
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-xl">
                    {p.emoji}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-ink-muted">{p.brand}</span>
                    <span className="block truncate text-sm font-semibold">{p.name}</span>
                    <span className="block truncate text-[11px] text-ink-muted">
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

      {/* 내 쿠폰 */}
      <section>
        <div className="mb-3 flex items-end justify-between">
          <h2 className="text-base font-bold">내 쿠폰</h2>
          <span className="text-xs text-ink-muted">{coupons.length}장 입력됨</span>
        </div>

        {coupons.length === 0 ? (
          <p className="mb-3 rounded-2xl bg-white p-4 text-center text-sm text-ink-muted shadow-sm">
            가진 쿠폰을 입력하면 그 조건을 반영해 계산해요. 쿠폰이 없어도 계산할 수 있어요.
          </p>
        ) : (
          <ul className="mb-3 space-y-2">
            {coupons.map((c) => (
              <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-white p-3 shadow-sm">
                <span className="mt-0.5 shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand-dark">
                  {PLATFORM_LABEL[c.platform]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{c.name}</span>
                  <span className="block text-[11px] text-ink-muted">{describeCoupon(c, items)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => removeCoupon(c.id)}
                  className="shrink-0 rounded-full px-2 py-1 text-xs font-semibold text-ink-muted hover:bg-gray-100"
                  aria-label={`${c.name} 삭제`}
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mb-3 flex justify-end">
          <button
            type="button"
            onClick={loadSampleCoupons}
            className="rounded-full bg-white px-3 py-1.5 text-xs font-bold text-brand-dark shadow-sm transition active:scale-[0.98]"
          >
            샘플 쿠폰 넣기
          </button>
        </div>
        <CouponForm items={items} onAdd={addCoupon} />
      </section>

      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={onAnalyze}
        disabled={items.length === 0}
        className="sticky bottom-4 w-full rounded-2xl bg-ink py-4 text-base font-bold text-white shadow-card transition active:scale-[0.99] disabled:bg-gray-300"
      >
        최저가 조합 찾기
      </button>
    </div>
  );
}
