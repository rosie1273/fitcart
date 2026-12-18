# 핏카트 진행 현황

마지막 업데이트: 2026-12-18

## 현재 상태
- Next.js(App Router) + TypeScript + Tailwind MVP 구현 완료
- 로컬 실행 확인, 프로덕션 빌드 통과
- GitHub 저장소: https://github.com/rosie1273/fitcart (main 브랜치)
- Vercel 배포: **아직 안 함** (다음 단계)

## 구현된 기능
- 상품 담기: 샘플 상품 선택 + 에이블리/지그재그 링크와 가격 직접 입력 (최대 5개)
- 내 쿠폰 입력: 쇼핑몰, 정액/정률, 최대 할인액, 최소 주문금액, 전체/일부 상품 적용 (샘플 쿠폰 넣기 가능)
- 계산 엔진: 주문 묶음 분할 + 플랫폼·쿠폰 조합 탐색, 쿠폰 안분, 무료배송 기준, 가지치기 적용
- 결과 화면: 절약액, 기존 방식 vs 추천 비교, 플랫폼별 플랜, 주문별 안분 내역
- AI 설명: GEMINI_API_KEY가 있으면 Gemini(gemini-3.5-flash-lite), 없으면 OPENROUTER_API_KEY, 둘 다 없으면 로컬 엔진
- 테마: 아쿠아 계열 (`tailwind.config.ts`의 brand/ink 값)

## 알려진 한계
- 쿠폰 목록은 직접 입력(또는 샘플)이고, 실제 계정 쿠폰을 불러오지 않음
- 가격은 자동 수집하지 않고 직접 입력
- 쿠폰은 주문당 1장, 중복 사용 불가로 계산 (실제 쇼핑몰 규칙과 다를 수 있음)
- 결제 버튼은 플랫폼 홈으로 연결 (입력한 상품 링크로 바로 가는 기능은 아직 없음)
- 흰 글씨를 아쿠아 배경에 올린 부분은 대비가 약할 수 있음

## 다음 할 일 (우선순위 순)
1. Vercel 배포 (GitHub 저장소 Import, 환경변수 GEMINI_API_KEY, GEMINI_MODEL=gemini-3.5-flash-lite)
2. 배포 후 실제 화면 점검 (모바일 폭, 대비, 쿠폰 입력 흐름)
3. 결과 화면 결제 버튼을 입력한 상품 링크로 연결
4. (선택) 쿠폰 중복 규칙 설정 기능, 카테고리 단위 쿠폰

## 다시 시작할 때
```powershell
cd C:\Claude\최종프로젝트
npm install
npm run test:engine
npm run dev        # http://localhost:3000
```
키는 `.env.local`에 있음 (Git에 올라가지 않음).
