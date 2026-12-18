import { MAX_CART_ITEMS, PLATFORM_LABEL } from './mockDb';
import type { Coupon, Platform, Product } from './types';

/** 플랫폼별로 허용하는 상품 링크 도메인 */
const LINK_HOSTS: Record<Platform, string[]> = {
  ABLY: ['a-bly.com'],
  ZIGZAG: ['zigzag.kr', 'zigzag.com'],
};

const PLATFORM_KEYS: Platform[] = ['ABLY', 'ZIGZAG'];
const MAX_PRICE = 10_000_000;

/** 링크 주소로 어느 플랫폼 상품인지 판별. 허용되지 않은 주소면 null */
export function detectPlatform(url: string): Platform | null {
  let host: string;
  try {
    host = new URL(url.trim()).hostname.toLowerCase();
  } catch {
    return null;
  }
  for (const platform of PLATFORM_KEYS) {
    if (LINK_HOSTS[platform].some((d) => host === d || host.endsWith(`.${d}`))) return platform;
  }
  return null;
}

/** 클라이언트에서 보낸 장바구니 상품 검증. 실패 시 Error를 던짐 */
export function parseCartItems(value: unknown): Product[] {
  if (!Array.isArray(value)) throw new Error('상품 정보 형식이 올바르지 않아요.');
  if (value.length === 0) throw new Error('장바구니에 상품을 1개 이상 담아 주세요.');
  if (value.length > MAX_CART_ITEMS) {
    throw new Error(`한 번에 최대 ${MAX_CART_ITEMS}개 상품까지 계산할 수 있어요.`);
  }

  return value.map((raw, index): Product => {
    const obj = (raw ?? {}) as Record<string, unknown>;
    const id = typeof obj.id === 'string' && obj.id.length > 0 && obj.id.length <= 60 ? obj.id : null;
    if (!id) throw new Error(`${index + 1}번째 상품의 ID가 올바르지 않아요.`);

    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (name.length === 0 || name.length > 40) throw new Error('상품 이름은 1~40자로 입력해 주세요.');

    const brand = typeof obj.brand === 'string' ? obj.brand.trim().slice(0, 30) : '';
    const emoji = typeof obj.emoji === 'string' && obj.emoji.length <= 8 ? obj.emoji : '🛍️';
    const category = typeof obj.category === 'string' ? obj.category.slice(0, 20) : 'custom';

    const rawPrices = (obj.prices ?? {}) as Record<string, unknown>;
    const prices: Product['prices'] = {};
    for (const platform of PLATFORM_KEYS) {
      const price = rawPrices[platform];
      if (price === undefined || price === null || price === '') continue;
      if (typeof price !== 'number' || !Number.isInteger(price) || price < 100 || price > MAX_PRICE) {
        throw new Error(`${name}의 가격은 100원 이상 ${MAX_PRICE.toLocaleString('ko-KR')}원 이하의 정수여야 해요.`);
      }
      prices[platform] = price;
    }
    if (Object.keys(prices).length === 0) throw new Error(`${name}의 가격을 하나 이상 입력해 주세요.`);

    const rawLinks = (obj.links ?? {}) as Record<string, unknown>;
    const links: Product['links'] = {};
    for (const platform of PLATFORM_KEYS) {
      const link = rawLinks[platform];
      if (typeof link !== 'string' || link.trim() === '') continue;
      if (detectPlatform(link) !== platform) {
        throw new Error(`${name}의 ${platform === 'ABLY' ? '에이블리' : '지그재그'} 링크가 올바르지 않아요.`);
      }
      links[platform] = link.trim();
    }

    return { id, name, brand, emoji, category, prices, links };
  });
}

const MAX_COUPONS = 30;

function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

/** 쿠폰 1장 검증 (화면 입력과 서버 요청에서 같은 규칙을 사용) */
export function parseCoupon(raw: unknown): Coupon {
  const obj = (raw ?? {}) as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.length > 0 && obj.id.length <= 60 ? obj.id : null;
  if (!id) throw new Error('쿠폰 ID가 올바르지 않아요.');

  const platform = obj.platform;
  if (platform !== 'ABLY' && platform !== 'ZIGZAG') throw new Error('쿠폰을 쓸 쇼핑몰을 선택해 주세요.');

  const type = obj.type;
  if (type !== 'fixed' && type !== 'percent') throw new Error('할인 방식을 선택해 주세요.');

  const value = obj.value;
  if (type === 'fixed' && !isInt(value, 100, 1_000_000)) {
    throw new Error('정액 쿠폰은 100원 이상 100만 원 이하 숫자로 입력해 주세요.');
  }
  if (type === 'percent' && !isInt(value, 1, 100)) {
    throw new Error('정률 쿠폰은 1~100 사이 숫자로 입력해 주세요.');
  }
  if (!isInt(value, 1, 1_000_000)) throw new Error('할인 값을 숫자로 입력해 주세요.');

  let maxDiscount: number | undefined;
  if (type === 'percent' && obj.maxDiscount !== undefined && obj.maxDiscount !== null) {
    if (!isInt(obj.maxDiscount, 100, 1_000_000)) throw new Error('최대 할인액은 100원 이상 숫자로 입력해 주세요.');
    maxDiscount = obj.maxDiscount;
  }

  const minOrder = obj.minOrder === undefined || obj.minOrder === null ? 0 : obj.minOrder;
  if (!isInt(minOrder, 0, 10_000_000)) throw new Error('최소 주문금액은 숫자로 입력해 주세요.');

  let targetProductIds: string[] | undefined;
  if (Array.isArray(obj.targetProductIds)) {
    const targets = obj.targetProductIds.filter((x): x is string => typeof x === 'string');
    if (targets.length === 0 || targets.length > MAX_CART_ITEMS) {
      throw new Error('적용할 상품을 1개 이상 골라 주세요.');
    }
    targetProductIds = targets;
  }

  const rawName = typeof obj.name === 'string' ? obj.name.trim() : '';
  if (rawName.length > 40) throw new Error('쿠폰 이름은 40자 이내로 입력해 주세요.');
  const discountLabel = type === 'fixed' ? `${value.toLocaleString('ko-KR')}원` : `${value}%`;
  const name = rawName || `${PLATFORM_LABEL[platform]} ${discountLabel} 쿠폰`;

  return { id, platform, name, type, value, maxDiscount, minOrder, targetProductIds };
}

/** 쿠폰 목록 검증 (없으면 빈 목록) */
export function parseCoupons(value: unknown): Coupon[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new Error('쿠폰 정보 형식이 올바르지 않아요.');
  if (value.length > MAX_COUPONS) throw new Error(`쿠폰은 최대 ${MAX_COUPONS}장까지 넣을 수 있어요.`);
  return value.map(parseCoupon);
}
