/*
 * FitCart 계산 엔진 (순수 TypeScript, 결정적 연산).
 * - 모든 금액(쿠폰 할인, 안분, 배송비, 최종 결제액)은 이 파일에서만 계산합니다.
 * - LLM(Haiku)은 이 결과를 읽고 설명 문구만 작성합니다. 숫자를 직접 계산하지 않습니다.
 *
 * 탐색 방식: 장바구니 상품을 "주문 묶음(set partition)"으로 나누고,
 * 각 묶음마다 플랫폼과 쿠폰(1주문 1쿠폰, 쿠폰 1회 사용)을 고르는 모든 조합을 평가해 최저 결제액을 찾습니다.
 * 상품 수는 MAX_CART_ITEMS(5)개 이하로 제한합니다 (조합 수 보장).
 */
import { COUPONS, MAX_CART_ITEMS, POLICIES, PLATFORM_LABEL, getProduct } from './mockDb';
import type {
  CheckoutPlan,
  Coupon,
  EngineResult,
  OrderItem,
  OrderPlan,
  Platform,
  PlanKey,
} from './types';
import { won } from './format';

const PLATFORMS: Platform[] = ['ABLY', 'ZIGZAG'];

interface Line {
  idx: number;
  productId: string;
  name: string;
  price: number;
}

/** 주어진 상품 인덱스 묶음들을 플랫폼에서 판매 가능한지 확인하며 라인 생성. 판매 불가면 null */
function makeLines(platform: Platform, cartIds: string[], idxs: number[]): Line[] | null {
  const lines: Line[] = [];
  for (const idx of idxs) {
    const product = getProduct(cartIds[idx]);
    if (!product) return null;
    const price = product.prices[platform];
    if (price === undefined) return null;
    lines.push({ idx, productId: product.id, name: `${product.brand} ${product.name}`, price });
  }
  return lines;
}

/**
 * 한 주문(플랫폼 + 상품 묶음 + 쿠폰 1장)의 결제액 계산.
 * 쿠폰 안분: 할인액을 대상 상품 금액 비율로 나누고, 마지막 상품이 잔액(원 단위 오차)을 흡수합니다.
 */
function evaluateOrder(platform: Platform, lines: Line[], coupon: Coupon | null): OrderPlan | null {
  const merchandise = lines.reduce((sum, l) => sum + l.price, 0);
  const policy = POLICIES[platform];
  const freeShipping = merchandise >= policy.freeShippingThreshold;
  const shippingFee = freeShipping ? 0 : policy.shippingFee;

  const shares = new Map<number, number>();
  let couponDiscount = 0;

  if (coupon) {
    if (coupon.platform !== platform) return null;
    if (merchandise < coupon.minOrder) return null;

    const eligible = lines.filter(
      (l) => !coupon.targetProductIds || coupon.targetProductIds.includes(l.productId),
    );
    if (eligible.length === 0) return null;

    const eligibleSum = eligible.reduce((sum, l) => sum + l.price, 0);
    let raw =
      coupon.type === 'fixed'
        ? coupon.value
        : Math.floor((eligibleSum * coupon.value) / 100 / 10) * 10; // 10원 단위 절사
    if (coupon.maxDiscount !== undefined) raw = Math.min(raw, coupon.maxDiscount);
    couponDiscount = Math.min(raw, eligibleSum);

    let remaining = couponDiscount;
    eligible.forEach((l, i) => {
      const share =
        i === eligible.length - 1
          ? remaining
          : Math.floor((couponDiscount * l.price) / eligibleSum);
      shares.set(l.idx, share);
      remaining -= share;
    });
  }

  const items: OrderItem[] = lines.map((l) => {
    const discountShare = shares.get(l.idx) ?? 0;
    return {
      productId: l.productId,
      name: l.name,
      price: l.price,
      discountShare,
      effectivePrice: l.price - discountShare,
    };
  });

  return {
    platform,
    items,
    merchandise,
    couponId: coupon?.id ?? null,
    couponName: coupon?.name ?? null,
    couponDiscount,
    shippingFee,
    freeShipping,
    payable: merchandise - couponDiscount + shippingFee,
  };
}

function summarize(key: PlanKey, title: string, orders: OrderPlan[]): CheckoutPlan {
  return {
    key,
    title,
    orders,
    merchandise: orders.reduce((s, o) => s + o.merchandise, 0),
    couponDiscount: orders.reduce((s, o) => s + o.couponDiscount, 0),
    shippingFee: orders.reduce((s, o) => s + o.shippingFee, 0),
    payable: orders.reduce((s, o) => s + o.payable, 0),
  };
}

/** 모든 set partition 생성 (예: [0,1,2] → 5가지) */
function setPartitions(indices: number[]): number[][][] {
  if (indices.length === 0) return [[]];
  const [first, ...rest] = indices;
  const result: number[][][] = [];
  for (const partition of setPartitions(rest)) {
    result.push([[first], ...partition]);
    for (let i = 0; i < partition.length; i++) {
      const copy = partition.map((block) => [...block]);
      copy[i].unshift(first);
      result.push(copy);
    }
  }
  return result;
}

function isBetter(a: CheckoutPlan, b: CheckoutPlan): boolean {
  if (a.payable !== b.payable) return a.payable < b.payable;
  return a.orders.length < b.orders.length; // 동점이면 주문 건수가 적은 쪽
}

/** 허용 플랫폼 안에서 최저 결제 조합 탐색 */
function searchBest(
  cartIds: string[],
  coupons: Coupon[],
  platforms: Platform[],
  key: PlanKey,
  title: string,
): CheckoutPlan | null {
  const cache = new Map<string, OrderPlan | null>();
  const evalOrder = (platform: Platform, block: number[], coupon: Coupon | null) => {
    const cacheKey = `${platform}|${block.join(',')}|${coupon?.id ?? ''}`;
    if (!cache.has(cacheKey)) {
      const lines = makeLines(platform, cartIds, block);
      cache.set(cacheKey, lines ? evaluateOrder(platform, lines, coupon) : null);
    }
    return cache.get(cacheKey) ?? null;
  };

  let best: CheckoutPlan | null = null;
  const indices = cartIds.map((_, i) => i);

  for (const blocks of setPartitions(indices)) {
    const dfs = (i: number, orders: OrderPlan[], used: Set<string>) => {
      if (i === blocks.length) {
        const plan = summarize(key, title, orders);
        if (!best || isBetter(plan, best)) best = plan;
        return;
      }
      const block = blocks[i];
      for (const platform of platforms) {
        const pool = coupons.filter((c) => c.platform === platform && !used.has(c.id));
        for (const coupon of [null, ...pool]) {
          const order = evalOrder(platform, block, coupon);
          if (!order) continue;
          if (coupon) used.add(coupon.id);
          dfs(i + 1, [...orders, order], used);
          if (coupon) used.delete(coupon.id);
        }
      }
    };
    dfs(0, [], new Set());
  }
  return best;
}

/**
 * 기존 결제 방식 (비교 기준):
 * 상품별로 가격이 싼 플랫폼을 골라 플랫폼당 1주문으로 묶고,
 * 각 주문에 보유 쿠폰 중 할인액이 가장 큰 것을 자동 적용한다고 가정.
 */
function buildBaseline(cartIds: string[], coupons: Coupon[]): CheckoutPlan {
  const groups = new Map<Platform, number[]>();
  cartIds.forEach((id, idx) => {
    const product = getProduct(id);
    if (!product) throw new Error(`알 수 없는 상품: ${id}`);
    let cheapest: Platform | null = null;
    for (const platform of PLATFORMS) {
      const price = product.prices[platform];
      if (price === undefined) continue;
      if (cheapest === null || price < (product.prices[cheapest] ?? Infinity)) cheapest = platform;
    }
    if (cheapest === null) throw new Error(`판매처가 없는 상품: ${id}`);
    groups.set(cheapest, [...(groups.get(cheapest) ?? []), idx]);
  });

  const used = new Set<string>();
  const orders: OrderPlan[] = [];
  for (const [platform, idxs] of groups) {
    const lines = makeLines(platform, cartIds, idxs);
    if (!lines) continue;
    let chosen: OrderPlan | null = null;
    for (const coupon of coupons.filter((c) => c.platform === platform && !used.has(c.id))) {
      const candidate = evaluateOrder(platform, lines, coupon);
      if (candidate && (!chosen || candidate.couponDiscount > chosen.couponDiscount)) {
        chosen = candidate;
      }
    }
    if (chosen?.couponId) used.add(chosen.couponId);
    orders.push(chosen ?? (evaluateOrder(platform, lines, null) as OrderPlan));
  }
  return summarize('BASELINE', '기존 결제 방식', orders);
}

function buildNotes(plan: CheckoutPlan): string[] {
  const notes: string[] = [];
  if (plan.orders.length > 1) {
    notes.push(
      `${plan.orders.length}개 주문으로 나눠 결제하는 조합이 한 번에 묶는 것보다 저렴해요.`,
    );
  }
  for (const order of plan.orders) {
    const label = PLATFORM_LABEL[order.platform];
    if (order.shippingFee > 0) {
      const shortfall = POLICIES[order.platform].freeShippingThreshold - order.merchandise;
      notes.push(
        `${label} 주문은 무료배송까지 ${won(shortfall)} 부족해 배송비 ${won(order.shippingFee)}이 붙어요.`,
      );
    }
    if (order.couponId && order.items.some((i) => i.discountShare === 0)) {
      notes.push(
        `'${order.couponName}'은 대상 상품 금액에만 적용돼 ${won(order.couponDiscount)}이 해당 상품에 안분됐어요.`,
      );
    }
  }
  return notes;
}

/**
 * 장바구니 최적화 메인 함수.
 * @param productIds 상품 ID 목록 (중복 허용)
 * @param couponIds 사용할 보유 쿠폰 ID 목록 (생략 시 전체 보유 쿠폰)
 */
export function optimizeCart(productIds: string[], couponIds?: string[]): EngineResult {
  if (productIds.length === 0) throw new Error('장바구니에 상품을 1개 이상 담아 주세요.');
  if (productIds.length > MAX_CART_ITEMS) {
    throw new Error(`한 번에 최대 ${MAX_CART_ITEMS}개 상품까지 계산할 수 있어요.`);
  }
  for (const id of productIds) {
    if (!getProduct(id)) throw new Error(`알 수 없는 상품이에요: ${id}`);
  }

  const coupons = COUPONS.filter((c) => !couponIds || couponIds.includes(c.id));
  const baseline = buildBaseline(productIds, coupons);
  const ablyOnly = searchBest(productIds, coupons, ['ABLY'], 'ABLY_ONLY', '에이블리 최저 조합');
  const zigzagOnly = searchBest(productIds, coupons, ['ZIGZAG'], 'ZIGZAG_ONLY', '지그재그 최저 조합');
  const fitcart = searchBest(productIds, coupons, PLATFORMS, 'FITCART', '핏카트 추천 조합');
  if (!fitcart) throw new Error('계산 가능한 결제 조합이 없어요.');

  const savings = baseline.payable - fitcart.payable;
  const savingsPercent =
    baseline.payable > 0 ? Math.round((savings / baseline.payable) * 1000) / 10 : 0;

  return {
    items: productIds.map((id) => {
      const p = getProduct(id);
      if (!p) throw new Error(`알 수 없는 상품이에요: ${id}`);
      return { productId: p.id, brand: p.brand, name: p.name, emoji: p.emoji };
    }),
    baseline,
    plans: { ABLY_ONLY: ablyOnly, ZIGZAG_ONLY: zigzagOnly, FITCART: fitcart },
    savings,
    savingsPercent,
    notes: buildNotes(fitcart),
  };
}

/** LLM 도구 응답용 요약 (숫자는 모두 엔진 산출값) */
export function summarizeForAgent(result: EngineResult) {
  return {
    baselinePayable: result.baseline.payable,
    fitcartPayable: result.plans.FITCART.payable,
    savings: result.savings,
    savingsPercent: result.savingsPercent,
    ablyOnlyPayable: result.plans.ABLY_ONLY?.payable ?? null,
    zigzagOnlyPayable: result.plans.ZIGZAG_ONLY?.payable ?? null,
    recommendedOrders: result.plans.FITCART.orders.map((o) => ({
      platform: PLATFORM_LABEL[o.platform],
      items: o.items.map((i) => `${i.name} ${won(i.price)} (쿠폰 안분 ${won(i.discountShare)})`),
      coupon: o.couponName,
      couponDiscount: o.couponDiscount,
      shippingFee: o.shippingFee,
      payable: o.payable,
    })),
    notes: result.notes,
  };
}
