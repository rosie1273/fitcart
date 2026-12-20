import type { Coupon, Platform, Product, ShippingPolicy } from './types';

export const PLATFORM_LABEL: Record<Platform, string> = {
  ABLY: '에이블리',
  ZIGZAG: '지그재그',
};

export const PLATFORM_HOME: Record<Platform, string> = {
  ABLY: 'https://m.a-bly.com',
  ZIGZAG: 'https://zigzag.kr',
};

/*
 * 모의 DB (MVP 시연용 테스트 데이터).
 * 실제 스크래핑/이미지 매칭 API로 교체할 때는 아래 export 들을 같은 형태의 함수로 바꾸면 됩니다.
 * - 상품: getProduct()
 * - 쿠폰/배송 정책: COUPONS, POLICIES
 */
export const PRODUCTS: Product[] = [
  {
    id: 'linen-shirt',
    brand: '모던무드',
    name: '오버핏 린넨 셔츠',
    emoji: '👚',
    category: 'top',
    prices: { ABLY: 29900, ZIGZAG: 31500 },
  },
  {
    id: 'wide-denim',
    brand: '데일리워크',
    name: '와이드 데님 팬츠',
    emoji: '👖',
    category: 'bottom',
    prices: { ABLY: 35800, ZIGZAG: 33900 },
  },
  {
    id: 'mini-bag',
    brand: '라운드랩',
    name: '미니 크로스백',
    emoji: '👜',
    category: 'acc',
    prices: { ABLY: 18900, ZIGZAG: 17500 },
  },
  {
    id: 'knit-cardigan',
    brand: '쏘잉',
    name: '데일리 니트 가디건',
    emoji: '🧶',
    category: 'top',
    prices: { ABLY: 24900, ZIGZAG: 22900 },
  },
  {
    id: 'pleats-skirt',
    brand: '웨이브스튜디오',
    name: '플리츠 미디스커트',
    emoji: '👗',
    category: 'bottom',
    prices: { ABLY: 27800, ZIGZAG: 26500 },
  },
  {
    id: 'cushion-sneakers',
    brand: '스텝온',
    name: '쿠션 스니커즈',
    emoji: '👟',
    category: 'shoes',
    prices: { ABLY: 45900 },
  },
  {
    id: 'sophie-vneck',
    brand: '',
    name: '소피브이넥니트',
    emoji: '🧶',
    category: 'top',
    prices: { ABLY: 25000, ZIGZAG: 25000 },
  },
  {
    id: 'biff-hoodie',
    brand: '',
    name: '바이프 피치기모 후드집업',
    emoji: '🧥',
    category: 'top',
    prices: { ABLY: 59000, ZIGZAG: 59000 },
  },
];

/** 사용자가 보유한 쿠폰 목록 (모두 보유한 것으로 가정) */
export const COUPONS: Coupon[] = [
  { id: 'ably-first-5k', platform: 'ABLY', name: '에이블리 5,000원 쿠폰', type: 'fixed', value: 5000, minOrder: 30000 },
  { id: 'ably-10pct', platform: 'ABLY', name: '에이블리 10% 쿠폰 (최대 8,000원)', type: 'percent', value: 10, maxDiscount: 8000, minOrder: 40000 },
  { id: 'ably-top-3k', platform: 'ABLY', name: '에이블리 상의 전용 3,000원', type: 'fixed', value: 3000, minOrder: 20000, targetProductIds: ['linen-shirt', 'knit-cardigan'] },
  { id: 'zz-3k', platform: 'ZIGZAG', name: '지그재그 3,000원 쿠폰', type: 'fixed', value: 3000, minOrder: 20000 },
  { id: 'zz-7pct', platform: 'ZIGZAG', name: '지그재그 7% 쿠폰 (최대 10,000원)', type: 'percent', value: 7, maxDiscount: 10000, minOrder: 50000 },
  { id: 'zz-denim-4k', platform: 'ZIGZAG', name: '지그재그 와이드팬츠 4,000원', type: 'fixed', value: 4000, minOrder: 30000, targetProductIds: ['wide-denim'] },
  { id: 'zz-autumn-3pct', platform: 'ZIGZAG', name: '어텀 깜짝 3% 중복 쿠폰', type: 'percent', value: 3, maxDiscount: 1000000, minOrder: 10 },
  { id: 'zz-happy-holiday-15pct', platform: 'ZIGZAG', name: '[해피홀리딜] 직진위크 15% 쿠폰', type: 'percent', value: 15, maxDiscount: 10000, minOrder: 20000 },
  { id: 'ably-autumn-30pct', platform: 'ABLY', name: '[어텀] 30% 무제한 쿠폰', type: 'percent', value: 30, maxDiscount: 35000, minOrder: 70000, targetProductIds: ['sophie-vneck'] },
  { id: 'ably-special-autumn-20pct', platform: 'ABLY', name: '[스페셜 어텀] 20% 쿠폰', type: 'percent', value: 20, maxDiscount: 15000, minOrder: 40000, targetProductIds: ['sophie-vneck'] },
  { id: 'ably-merry-20pct', platform: 'ABLY', name: '[스페셜 MERRY MOMENTS] 20% 무제한 쿠폰', type: 'percent', value: 20, minOrder: 0 },
];

export const POLICIES: Record<Platform, ShippingPolicy> = {
  ABLY: { shippingFee: 3000, freeShippingThreshold: 50000 },
  ZIGZAG: { shippingFee: 3000, freeShippingThreshold: 40000 },
};

/** 샘플 상품 장바구니 (샘플 담기 버튼에서 사용, MAX_CART_ITEMS 이하) */
export const DEMO_CART_IDS = ['linen-shirt', 'mini-bag', 'sophie-vneck', 'biff-hoodie'];

export const MAX_CART_ITEMS = 5;

export function getProduct(id: string): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}
