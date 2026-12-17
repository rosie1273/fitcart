# 핏카트 FitCart

> 내 통장에 딱 맞춘 결제 핏

에이블리·지그재그의 **보유 쿠폰, 쿠폰 안분, 배송비**까지 계산해 장바구니의 **최저 실결제 조합**을 찾아주는 패션 쇼핑 MVP입니다.

## 주요 기능

- **원클릭 데모**: 3개 상품 장바구니 최저가 시뮬레이션을 버튼 한 번에 체험
- **쿠폰 안분 계산**: 묶음 결제 시 쿠폰 할인이 상품별로 나뉘어 실질 상품가가 바뀌는 과정을 계산
- **무료배송 최적화**: 무료배송 기준 금액을 채우는 묶음 vs 분할 결제를 자동 비교
- **Fit-Report**: 기존 결제 방식 vs 핏카트 추천, 플랫폼별 결제 플랜, 절약 금액(원, %) 표시
- **AI 설명 + Fallback**: `OPENROUTER_API_KEY`가 있으면 Claude Haiku가 안내 문구를 작성하고, 없거나 실패하면 로컬 엔진 결과만 보여줌

## 설계 원칙

| 역할 | 담당 |
| --- | --- |
| 금액 계산 (쿠폰·안분·배송비·최저 조합) | `src/lib/engine.ts` (결정적 TypeScript) |
| 안내 문구 작성 | Claude Haiku (`anthropic/claude-3.5-haiku`, OpenRouter, Tool Calling) |

Haiku는 숫자를 직접 계산하지 않습니다. 계산 결과를 도구로 받아 문구만 쓰며, 화면의 금액은 항상 엔진 값입니다.

## 폴더 구조

```
src/
  app/
    layout.tsx, page.tsx, globals.css
    api/optimize/route.ts     # POST /api/optimize (엔진 + AI/Fallback)
  components/
    Header.tsx                # 로고 + 슬로건
    CartBuilder.tsx           # 상품 담기, 쿠폰 선택, 데모 버튼
    LoadingView.tsx           # "최저가 결제 핏을 계산하는 중..."
    FitReport.tsx             # 절약 배지, 비교 카드, 플랫폼별 플랜
  lib/
    types.ts                  # 공통 타입
    mockDb.ts                 # 모의 DB (상품·쿠폰·배송 정책) ← 실제 데이터 소스로 교체 지점
    engine.ts                 # 최저 조합 탐색 엔진
    openrouter.ts             # OpenRouter 클라이언트 + Tool Calling 루프
    report.ts                 # AI/로컬 리포트 조립
    format.ts                 # 원화 표시
scripts/check-engine.ts       # 엔진 검증 (npm run test:engine)
```

## 로컬 실행 (Windows PowerShell)

```powershell
cd C:\Claude\최종프로젝트
npm install
copy .env.example .env.local      # 이미 있으면 생략. 키를 .env.local 에 입력
npm run test:engine              # 계산 엔진 검증
npm run dev                      # http://localhost:3000
```

`.env.local` 예시 (Gemini 키 사용):

```
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL=gemini-2.5-flash
```

- `GEMINI_API_KEY`가 있으면 Gemini가 안내 문구를 작성합니다. 없으면 `OPENROUTER_API_KEY`(Claude Haiku)를 확인합니다.
- 둘 다 비어 있으면 로컬 계산 엔진으로 동작합니다(Fallback 모드).
- 화면 상단 배지로 `AI 분석` / `로컬 엔진` 중 어느 모드인지 표시됩니다.
- 키를 바꾼 뒤에는 `npm run dev`를 다시 실행해야 적용됩니다.

## GitHub 업로드 (PowerShell)

```powershell
cd C:\Claude\최종프로젝트
git init
git add .
git commit -m "feat: FitCart MVP (Next.js + OpenRouter Haiku + fallback engine)"
git branch -M main
git remote add origin https://github.com/<사용자명>/fitcart.git
git push -u origin main
```

`.env.local`은 `.gitignore`에 포함되어 올라가지 않습니다. 커밋 전에 `git status`로 확인하세요.

## Vercel 배포

1. [vercel.com](https://vercel.com) → **Add New > Project** → GitHub 저장소 `fitcart` 가져오기
2. Framework Preset: **Next.js** (자동 감지, 설정 변경 불필요)
3. **Environment Variables** 에 추가
   - `OPENROUTER_API_KEY` = 발급받은 키
   - `OPENROUTER_MODEL` = `anthropic/claude-3.5-haiku`
4. **Deploy** 클릭

또는 PowerShell에서 CLI로 배포:

```powershell
npm i -g vercel
vercel login
vercel --prod
```

환경변수는 `vercel env add OPENROUTER_API_KEY` 로도 추가할 수 있습니다. 환경변수를 바꾼 뒤에는 재배포해야 적용됩니다.

## 한계 및 다음 단계

- 상품·쿠폰·배송 정책은 **모의 데이터**입니다. 화면의 금액은 실제 결제 금액과 다를 수 있습니다.
- 상품 링크 입력 대신 더미 상품 선택 방식입니다. 실제 스크래핑이나 이미지 매칭 API는 `mockDb.ts`의 `getProduct` 등을 교체하는 방식으로 붙이면 됩니다.
- 탐색 복잡도 때문에 장바구니는 최대 5개 상품까지 계산합니다(`MAX_CART_ITEMS`).
- 플랫폼 결제 링크는 홈 주소로 연결됩니다(`PLATFORM_HOME`).
