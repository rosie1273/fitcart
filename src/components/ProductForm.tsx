'use client';

import { useState, type FormEvent } from 'react';
import { PLATFORM_LABEL } from '@/lib/mockDb';
import { detectPlatform } from '@/lib/validate';
import type { Platform, Product } from '@/lib/types';

interface Props {
  onAdd: (product: Product) => void;
  disabled: boolean;
}

const PLATFORMS: Platform[] = ['ABLY', 'ZIGZAG'];

function parsePrice(raw: string): number | null {
  const digits = raw.replace(/[,\s원]/g, '');
  if (!/^\d+$/.test(digits)) return null;
  return Number(digits);
}

/** 상품 링크와 가격을 직접 입력해 장바구니에 추가하는 폼 */
export default function ProductForm({ onAdd, disabled }: Props) {
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [links, setLinks] = useState<Record<Platform, string>>({ ABLY: '', ZIGZAG: '' });
  const [prices, setPrices] = useState<Record<Platform, string>>({ ABLY: '', ZIGZAG: '' });
  const [formError, setFormError] = useState<string | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length === 0) return setFormError('상품 이름을 입력해 주세요.');

    const priceMap: Partial<Record<Platform, number>> = {};
    const linkMap: Partial<Record<Platform, string>> = {};

    for (const platform of PLATFORMS) {
      const label = PLATFORM_LABEL[platform];
      const link = links[platform].trim();
      const priceRaw = prices[platform].trim();

      if (link && detectPlatform(link) !== platform) {
        return setFormError(`${label} 링크가 아니에요. ${label} 상품 주소를 넣어 주세요.`);
      }
      if (link && !priceRaw) return setFormError(`${label} 링크를 넣었다면 ${label} 가격도 입력해 주세요.`);
      if (priceRaw) {
        const price = parsePrice(priceRaw);
        if (price === null || price < 100) return setFormError(`${label} 가격은 숫자로 100원 이상 입력해 주세요.`);
        priceMap[platform] = price;
      }
      if (link) linkMap[platform] = link;
    }

    if (Object.keys(priceMap).length === 0) {
      return setFormError('에이블리 또는 지그재그 중 하나의 가격을 입력해 주세요.');
    }

    onAdd({
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      brand: brand.trim(),
      name: name.trim(),
      emoji: '🛍️',
      category: 'custom',
      prices: priceMap,
      links: linkMap,
    });

    setName('');
    setBrand('');
    setLinks({ ABLY: '', ZIGZAG: '' });
    setPrices({ ABLY: '', ZIGZAG: '' });
  }

  const inputClass =
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brand focus:ring-2 focus:ring-brand-soft disabled:bg-gray-50';

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">상품 이름 *</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            placeholder="예: 오버핏 린넨 셔츠"
            className={inputClass}
            disabled={disabled}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-semibold text-ink-muted">브랜드 (선택)</span>
          <input
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
            maxLength={30}
            placeholder="예: 모던무드"
            className={inputClass}
            disabled={disabled}
          />
        </label>
      </div>

      {PLATFORMS.map((platform) => (
        <div key={platform} className="rounded-xl bg-brand-soft/60 p-3">
          <p className="mb-2 text-xs font-bold text-brand-dark">{PLATFORM_LABEL[platform]}에서 파는 경우</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[2fr_1fr]">
            <input
              value={links[platform]}
              onChange={(e) => setLinks((s) => ({ ...s, [platform]: e.target.value }))}
              placeholder={platform === 'ABLY' ? 'https://m.a-bly.com/goods/...' : 'https://zigzag.kr/catalog/products/...'}
              className={inputClass}
              disabled={disabled}
              aria-label={`${PLATFORM_LABEL[platform]} 상품 링크`}
            />
            <input
              value={prices[platform]}
              onChange={(e) => setPrices((s) => ({ ...s, [platform]: e.target.value }))}
              inputMode="numeric"
              placeholder="가격 (원)"
              className={inputClass}
              disabled={disabled}
              aria-label={`${PLATFORM_LABEL[platform]} 가격`}
            />
          </div>
        </div>
      ))}

      <p className="text-[11px] leading-relaxed text-ink-muted">
        가격은 상품 페이지에서 보이는 금액을 직접 입력해 주세요. 링크는 기록용이며, 가격을 자동으로 불러오지는 않습니다.
      </p>

      {formError && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600" role="alert">
          {formError}
        </p>
      )}

      <button
        type="submit"
        disabled={disabled}
        className="w-full rounded-xl bg-ink py-3 text-sm font-bold text-white transition active:scale-[0.99] disabled:bg-gray-300"
      >
        상품 담기
      </button>
    </form>
  );
}
