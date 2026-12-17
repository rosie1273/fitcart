import { NextResponse } from 'next/server';
import { optimizeCart } from '@/lib/engine';
import { runGeminiAgent } from '@/lib/gemini';
import { runToolAgent } from '@/lib/openrouter';
import { buildAiReport, buildLocalReport, generateNarrative, type AiProvider } from '@/lib/report';
import type { EngineResult } from '@/lib/types';

export const runtime = 'nodejs';

interface OptimizeBody {
  productIds?: unknown;
  couponIds?: unknown;
}

function toStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.filter((x): x is string => typeof x === 'string');
}

/**
 * 사용 가능한 AI 제공자를 환경변수로 고른다.
 * 우선순위: GEMINI_API_KEY → OPENROUTER_API_KEY → 없음(로컬 엔진)
 */
function pickProvider(): AiProvider | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
    return {
      name: 'Gemini',
      run: ({ system, user, tool, handler }) =>
        runGeminiAgent({ apiKey: geminiKey, model, system, user, tool, handler }),
    };
  }

  const openrouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openrouterKey) {
    const model = process.env.OPENROUTER_MODEL?.trim() || 'anthropic/claude-3.5-haiku';
    return {
      name: 'OpenRouter',
      run: ({ system, user, tool, handler }) =>
        runToolAgent({
          apiKey: openrouterKey,
          model,
          system,
          user,
          tools: [
            {
              type: 'function',
              function: {
                name: tool.name,
                description: tool.description,
                parameters: { type: 'object', properties: {}, required: [] },
              },
            },
          ],
          handlers: { [tool.name]: handler },
        }),
    };
  }

  return null;
}

/**
 * POST /api/optimize
 * body: { productIds: string[], couponIds?: string[] }
 * - AI 키가 있으면 안내 문구를 AI가 작성 (AI 모드)
 * - 키가 없거나 호출이 실패하면 로컬 계산 엔진 결과만 반환 (Fallback 모드)
 */
export async function POST(request: Request) {
  let body: OptimizeBody;
  try {
    body = (await request.json()) as OptimizeBody;
  } catch {
    return NextResponse.json({ error: '요청 형식이 올바르지 않아요.' }, { status: 400 });
  }

  const productIds = toStringArray(body.productIds) ?? [];
  const couponIds = toStringArray(body.couponIds);

  let engine: EngineResult;
  try {
    engine = optimizeCart(productIds, couponIds);
  } catch (err) {
    const message = err instanceof Error ? err.message : '계산 중 오류가 발생했어요.';
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const provider = pickProvider();
  if (!provider) {
    return NextResponse.json(
      buildLocalReport(engine, 'AI 키가 없어 로컬 계산 엔진 결과로 보여드려요.'),
    );
  }

  try {
    const narrative = await generateNarrative(engine, provider.run);
    return NextResponse.json(buildAiReport(engine, narrative, provider.name));
  } catch (err) {
    const reason = err instanceof Error ? err.message : '알 수 없는 오류';
    console.error(`[fitcart] ${provider.name} narrative failed, using local fallback:`, reason);
    return NextResponse.json(
      buildLocalReport(engine, `AI 응답을 받지 못해 로컬 계산 결과로 보여드려요. (${reason})`),
    );
  }
}
