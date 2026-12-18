/*
 * 계산 엔진 검증 스크립트: npm run test:engine
 * 샘플 장바구니 결과를 출력하고, 기본 불변식(절약액 ≥ 0, 안분 합계 = 쿠폰 할인액)을 확인합니다.
 */
import { COUPONS, DEMO_CART_IDS, getProduct } from '../src/lib/mockDb';
import { optimizeCart } from '../src/lib/engine';
import { detectPlatform, parseCoupon } from '../src/lib/validate';
import type { CheckoutPlan, Product } from '../src/lib/types';

function print(plan: CheckoutPlan | null) {
  if (!plan) return console.log('  (조합 없음)');
  console.log(`  ${plan.title}: 결제 ${plan.payable.toLocaleString()}원`);
  for (const o of plan.orders) {
    console.log(
      `   - [${o.platform}] 상품 ${o.merchandise.toLocaleString()} / 쿠폰 ${o.couponName ?? '없음'} -${o.couponDiscount.toLocaleString()} / 배송 ${o.shippingFee.toLocaleString()} → ${o.payable.toLocaleString()}원`,
    );
    for (const i of o.items) {
      console.log(`       · ${i.name}: ${i.price.toLocaleString()} - 안분 ${i.discountShare.toLocaleString()} = ${i.effectivePrice.toLocaleString()}`);
    }
  }
}

let failed = 0;
function check(label: string, ok: boolean) {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}`);
  if (!ok) failed++;
}

const cart = DEMO_CART_IDS.map((id) => getProduct(id) as Product);
const result = optimizeCart(cart, COUPONS);
console.log('== 기존 방식 ==');
print(result.baseline);
console.log('== 에이블리 최저 ==');
print(result.plans.ABLY_ONLY);
console.log('== 지그재그 최저 ==');
print(result.plans.ZIGZAG_ONLY);
console.log('== 핏카트 추천 ==');
print(result.plans.FITCART);
console.log(`절약: ${result.savings.toLocaleString()}원 (${result.savingsPercent}%)`);
console.log('안내:', result.notes);
console.log('');

check('추천 결제액이 기존 방식보다 크지 않음', result.plans.FITCART.payable <= result.baseline.payable);
check('절약액 ≥ 0', result.savings >= 0);
for (const plan of [result.baseline, result.plans.FITCART, result.plans.ABLY_ONLY, result.plans.ZIGZAG_ONLY]) {
  if (!plan) continue;
  for (const o of plan.orders) {
    const share = o.items.reduce((s, i) => s + i.discountShare, 0);
    check(`[${plan.key}/${o.platform}] 안분 합계 = 쿠폰 할인액`, share === o.couponDiscount);
    check(`[${plan.key}/${o.platform}] 상품 합계 일치`, o.items.reduce((s, i) => s + i.price, 0) === o.merchandise);
  }
}
check('ABLY 전용 결과는 모든 주문이 ABLY', (result.plans.ABLY_ONLY?.orders ?? []).every((o) => o.platform === 'ABLY'));
check('링크 도메인: 에이블리', detectPlatform('https://m.a-bly.com/goods/123') === 'ABLY');
check('링크 도메인: 지그재그', detectPlatform('https://zigzag.kr/catalog/products/456') === 'ZIGZAG');
check('링크 도메인: 허용 안 된 주소 거부', detectPlatform('https://example.com/x') === null);

const badCoupon = (patch: Record<string, unknown>) => {
  try {
    parseCoupon({ id: 'c', platform: 'ABLY', type: 'percent', value: 10, minOrder: 0, ...patch });
    return false;
  } catch {
    return true;
  }
};
check('쿠폰 검증: 정률 150% 거부', badCoupon({ value: 150 }));
check('쿠폰 검증: 플랫폼 없음 거부', badCoupon({ platform: 'NAVER' }));
check('쿠폰 검증: 정상 정률 쿠폰 통과', !badCoupon({ maxDiscount: 8000, minOrder: 40000 }));

// 쿠폰이 많아도 계산이 끝나는지 확인 (5개 상품 + 쿠폰 30장)
const manyCoupons = Array.from({ length: 30 }, (_, i) => ({
  id: `stress-${i}`,
  platform: (i % 2 === 0 ? 'ABLY' : 'ZIGZAG') as 'ABLY' | 'ZIGZAG',
  name: `stress ${i}`,
  type: 'fixed' as const,
  value: 1000 + i * 100,
  minOrder: (i % 4) * 10000,
}));
const started = Date.now();
const stress = optimizeCart(cart.concat(cart.slice(0, 2)), manyCoupons);
const elapsedMs = Date.now() - started;
console.log(`쿠폰 30장 + 5개 상품 계산 시간: ${elapsedMs}ms`);
check('쿠폰 30장일 때 3초 안에 계산', elapsedMs < 3000 && stress.plans.FITCART.payable > 0);

if (failed > 0) {
  console.error(`\n${failed}개 검증 실패`);
  process.exit(1);
}
console.log('\n모든 검증 통과');
