export type Platform = 'ABLY' | 'ZIGZAG';

export interface Product {
  id: string;
  brand: string;
  name: string;
  emoji: string;
  category: string;
  /** 플랫폼별 정가. 판매하지 않는 플랫폼은 키를 생략 */
  prices: Partial<Record<Platform, number>>;
  /** 사용자가 입력한 플랫폼별 상품 링크 (샘플 상품은 없음) */
  links?: Partial<Record<Platform, string>>;
}

export interface Coupon {
  id: string;
  platform: Platform;
  name: string;
  type: 'fixed' | 'percent';
  /** fixed: 원, percent: % */
  value: number;
  /** percent 쿠폰의 최대 할인액 */
  maxDiscount?: number;
  /** 주문(상품금액 합계) 최소 금액 */
  minOrder: number;
  /** 지정 시 해당 상품 금액에만 할인 적용 (나머지 상품에는 안분되지 않음) */
  targetProductIds?: string[];
}

export interface ShippingPolicy {
  shippingFee: number;
  /** 상품금액 합계(쿠폰 적용 전) 이상이면 무료배송 */
  freeShippingThreshold: number;
}

export type PlanKey = 'BASELINE' | 'ABLY_ONLY' | 'ZIGZAG_ONLY' | 'FITCART';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  /** 쿠폰 안분 금액 */
  discountShare: number;
  /** 안분 후 실질 상품가 */
  effectivePrice: number;
}

export interface OrderPlan {
  platform: Platform;
  items: OrderItem[];
  merchandise: number;
  couponId: string | null;
  couponName: string | null;
  couponDiscount: number;
  shippingFee: number;
  freeShipping: boolean;
  payable: number;
}

export interface CheckoutPlan {
  key: PlanKey;
  title: string;
  orders: OrderPlan[];
  merchandise: number;
  couponDiscount: number;
  shippingFee: number;
  payable: number;
}

export interface CartItemSummary {
  productId: string;
  brand: string;
  name: string;
  emoji: string;
}

export interface EngineResult {
  items: CartItemSummary[];
  baseline: CheckoutPlan;
  plans: {
    ABLY_ONLY: CheckoutPlan | null;
    ZIGZAG_ONLY: CheckoutPlan | null;
    FITCART: CheckoutPlan;
  };
  savings: number;
  savingsPercent: number;
  notes: string[];
}

export interface FitReport extends EngineResult {
  mode: 'ai' | 'local';
  headline: string;
  advice: string[];
  modeNote: string;
}
