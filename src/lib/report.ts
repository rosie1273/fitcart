/*
 * 리포트 조립: 엔진 결과 + (선택) AI 설명 문구 → 화면용 FitReport.
 * 금액 관련 필드는 항상 엔진 결과를 그대로 사용합니다.
 */
import { summarizeForAgent } from './engine';
import { won } from './format';
import type { EngineResult, FitReport } from './types';

export const CALC_TOOL_NAME = 'calculate_best_checkout';
const CALC_TOOL_DESCRIPTION =
  '장바구니의 플랫폼별 최저 결제 조합, 쿠폰 안분, 배송비 계산 결과를 가져옵니다. 금액은 이 도구 결과만 사용하세요.';

const SYSTEM_PROMPT = `당신은 패션 쇼핑 결제 도우미 '핏카트(FitCart)'의 안내 문구 작성자입니다.
규칙:
1. 반드시 calculate_best_checkout 도구를 한 번 호출해 계산 결과를 받으세요.
2. 금액을 직접 계산하거나 새로 만들지 마세요. 도구 결과의 값만 인용할 수 있습니다.
3. headline 에는 금액 숫자를 넣지 마세요. (예: "쪼개서 결제하면 더 아껴요")
4. 최종 답변은 아래 JSON 한 개만 출력하세요. 다른 설명은 쓰지 마세요.
{"headline": "30자 이내 한국어 한 줄", "advice": ["한국어 안내 1", "한국어 안내 2", "한국어 안내 3"]}
advice 는 쿠폰 안분, 무료배송 기준, 결제 경로 선택에 대한 짧은 조언이어야 합니다. 존댓말을 사용하세요.`;

export interface Narrative {
  headline: string;
  advice: string[];
}

/** 제공자(Gemini/OpenRouter)에 상관없이 "도구 한 개 + 시스템/사용자 프롬프트"로 텍스트를 받는 함수 */
export type AgentRunner = (args: {
  system: string;
  user: string;
  tool: { name: string; description: string };
  handler: () => unknown;
}) => Promise<string>;

export interface AiProvider {
  name: 'Gemini' | 'OpenRouter';
  run: AgentRunner;
}

export async function generateNarrative(engine: EngineResult, run: AgentRunner): Promise<Narrative> {
  const content = await run({
    system: SYSTEM_PROMPT,
    user: '이 장바구니의 최저가 결제 조합을 분석하고 안내 문구를 작성해 주세요.',
    tool: { name: CALC_TOOL_NAME, description: CALC_TOOL_DESCRIPTION },
    handler: () => summarizeForAgent(engine),
  });

  const match = content.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI 응답에서 JSON을 찾지 못했어요.');
  const parsed = JSON.parse(match[0]) as { headline?: unknown; advice?: unknown };
  if (typeof parsed.headline !== 'string' || !Array.isArray(parsed.advice)) {
    throw new Error('AI 응답 형식이 올바르지 않아요.');
  }
  return {
    headline: parsed.headline.slice(0, 60),
    advice: parsed.advice.filter((x): x is string => typeof x === 'string').slice(0, 3),
  };
}

export function buildAiReport(engine: EngineResult, narrative: Narrative, providerName: string): FitReport {
  return {
    ...engine,
    mode: 'ai',
    headline: narrative.headline,
    advice: narrative.advice.length > 0 ? narrative.advice : engine.notes.slice(0, 3),
    modeNote: `${providerName}가 안내 문구를 작성했고, 금액은 계산 엔진이 산출했어요.`,
  };
}

export function buildLocalReport(engine: EngineResult, modeNote: string): FitReport {
  const headline =
    engine.savings > 0
      ? `${won(engine.savings)} (${engine.savingsPercent}%) 아낄 수 있어요`
      : '지금 담은 조합이 이미 최저가예요';
  const advice = engine.notes.slice(0, 3);
  if (advice.length === 0) {
    advice.push('쿠폰과 배송비 조건을 모두 반영한 가장 저렴한 조합이에요.');
  }
  return { ...engine, mode: 'local', headline, advice, modeNote };
}
