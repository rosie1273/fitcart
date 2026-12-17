/*
 * Google Gemini API (generateContent) 클라이언트 + Function Calling 루프.
 * 서버(Route Handler)에서만 호출합니다. API 키는 클라이언트로 내려보내지 않습니다.
 * 참고: https://ai.google.dev/gemini-api/docs/function-calling
 */
const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args?: Record<string, unknown> };
  functionResponse?: { name: string; response: Record<string, unknown> };
  [key: string]: unknown; // thoughtSignature 등 원본 필드 보존
}

interface GeminiContent {
  role: 'user' | 'model';
  parts: GeminiPart[];
}

export interface GeminiToolSpec {
  name: string;
  description: string;
}

interface RunGeminiAgentOptions {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  tool: GeminiToolSpec;
  /** 모델이 도구를 호출하면 실행되며, 반환값이 모델에 전달됨 */
  handler: () => unknown;
  maxTurns?: number;
  timeoutMs?: number;
}

export async function runGeminiAgent(opts: RunGeminiAgentOptions): Promise<string> {
  const contents: GeminiContent[] = [{ role: 'user', parts: [{ text: opts.user }] }];
  const url = `${BASE_URL}/${encodeURIComponent(opts.model)}:generateContent`;

  for (let turn = 0; turn < (opts.maxTurns ?? 4); turn++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': opts.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents,
        tools: [
          {
            functionDeclarations: [
              {
                name: opts.tool.name,
                description: opts.tool.description,
                parameters: { type: 'OBJECT', properties: {} },
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.3, maxOutputTokens: 800 },
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20000),
    });

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: GeminiPart[] } }[];
      error?: { message?: string };
    };
    if (!res.ok || !data.candidates?.[0]) {
      throw new Error(data.error?.message ?? `Gemini HTTP ${res.status}`);
    }

    const parts = data.candidates[0].content?.parts ?? [];
    const calls = parts.filter((p) => p.functionCall);
    if (calls.length > 0) {
      contents.push({ role: 'model', parts: calls });
      contents.push({
        role: 'user',
        parts: calls.map((c) => ({
          functionResponse: {
            name: c.functionCall!.name,
            response: { result: opts.handler() },
          },
        })),
      });
      continue;
    }

    const text = parts
      .map((p) => p.text ?? '')
      .join('')
      .trim();
    if (text) return text;
    throw new Error('Gemini 응답이 비어 있어요.');
  }

  throw new Error('도구 호출 턴이 너무 많아요.');
}
