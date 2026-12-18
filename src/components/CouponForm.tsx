'use client';

import { useState, type FormEvent } from 'react';
import { PLATFORM_LABEL } from '@/lib/mockDb';
import { parseCoupon } from '@/lib/validate';
import type { Coupon, Platform, Product } from '@/lib/types';

interface Props {
  items: Product[];
  onAdd: (coupon: Coupon) => void;
}

type DiscountType = 'fixed' | 'percent';
type Scope = 'all' | 'some';

/** 숫자만 남김. 빈 문자열이면 undefined, 숫자가 아니면 NaN */
function toNumber(raw: string): number | undefined {
  const digits = raw.replace(/[,\s원%]/g, '');
  if (digits === '') return undefined;
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-flow-col auto-cols-fr gap-1 rounded-xl bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`rounded-lg py-2 text-xs font-bold transition ${
            value === o.value ? 'bg-white text-brand-dark shadow-sm' : 'text-ink-muted'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** 보유 쿠폰을 직접 입력하는 폼 (쇼핑몰, 할인 방식, 최소 주문금액, 적용 상품) */
export default function CouponForm({ items, onAdd }: Props) {
  const [platform, setPlatform] = useState<Platform>('ABLY');
  const [name, setName] = useState('');
  const [type, setType] = useState<DiscountType>('fixed');
  const [value, setValue] = useState('');
  const [maxDiscount, setMaxDiscount] = useState('');
  const [minOrder, setMinOrder] = useState('');
  const [scope, setScope] = useState<Scope>('all');
  const [targets, setTargets] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft';

  function reset() {
    setName('');
    setValue('');
    setMaxDiscount('');
    setMinOrder('');
    setScope('all');
    setTargets([]);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const numValue = toNumber(value);
    if (numValue === undefined) return setError('할인 값을 입력해 주세요.');
    if (Number.isNaN(numValue)) return setError('할인 값은 숫자로 입력해 주세요.');

    const numMax = toNumber(maxDiscount);
    const numMin = toNumber(minOrder) ?? 0;
    if (Number.isNaN(numMax) || Number.isNaN(numMin)) return setError('금액은 숫자로 입력해 주세요.');

    try {
      const coupon = parseCoupon({
        id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        platform,
        name,
        type,
        value: numValue,
        maxDiscount: type === 'percent' ? numMax : undefined,
        minOrder: numMin,
        targetProductIds: scope === 'some' ? targets : undefined,
      });
      onAdd(coupon);
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : '쿠폰 정보를 확인해 주세요.');
    }
  }

  const toggleTarget = (id: string) => {
    setTargets((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <div>
        <p className="mb-2 text-xs font-semibold text-ink-muted">쇼핑몰</p>
        <Segmented<Platform>
          value={platform}
          onChange={setPlatform}
          options={[
            { value: 'ABLY', label: PLATFORM_LABEL.ABLY },
            { value: 'ZIGZAG', label: PLATFORM_LABEL.ZIGZAG },
          ]}
        />
      </div>

      <label className="block">
        <span className="mb-1 block text-xs font-semibold text-ink-muted">쿠폰 이름 (선택)</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={40}
          placeholder="예: 첫 구매 쿠폰"
          className={inputClass}
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs font-semibold text-ink-muted">할인 방식</p>
          <Segmented<DiscountType>
            value={type}
            onChange={setType}
            options={[
              { value: 'fixed', label: '정액 (원)' },
              { value: 'percent', label: '정률 (%)' },
            ]}
          />
        </div>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">
            {type === 'fixed' ? '할인 금액 (원) *' : '할인율 (%) *'}
          </span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            inputMode="numeric"
            placeholder={type === 'fixed' ? '예: 3000' : '예: 10'}
            className={inputClass}
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">최소 주문금액 (원)</span>
          <input
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            inputMode="numeric"
            placeholder="없으면 비워 두세요"
            className={inputClass}
          />
        </label>
        {type === 'percent' && (
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-ink-muted">최대 할인액 (원, 선택)</span>
            <input
              value={maxDiscount}
              onChange={(e) => setMaxDiscount(e.target.value)}
              inputMode="numeric"
              placeholder="예: 8000"
              className={inputClass}
            />
          </label>
        )}
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold text-ink-muted">적용 상품</p>
        <Segmented<Scope>
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: '담은 상품 전체' },
            { value: 'some', label: '일부 상품만' },
          ]}
        />
        {scope === 'some' && (
          <ul className="mt-2 space-y-1.5">
            {items.length === 0 && <li className="text-xs text-ink-muted">먼저 상품을 담아 주세요.</li>}
            {items.map((item) => (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-brand-soft/60">
                  <input
                    type="checkbox"
                    checked={targets.includes(item.id)}
                    onChange={() => toggleTarget(item.id)}
                    className="h-4 w-4 accent-brand"
                  />
                  <span className="truncate">{item.name}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-ink-muted">
        주문 1건에는 쿠폰 1장만 적용하고, 같은 쿠폰은 한 번만 쓰는 것으로 계산합니다. 실제 쇼핑몰의 중복 사용 규칙과 다를 수 있어요.
      </p>

      {error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="w-full rounded-xl bg-ink py-3 text-sm font-bold text-white transition active:scale-[0.99]"
      >
        쿠폰 추가
      </button>
    </form>
  );
}
