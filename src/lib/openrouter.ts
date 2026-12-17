/*
 * OpenRouter(OpenAI 호환) Chat Completions 클라이언트 + 간단한 Tool Calling 루프.
 * 서버(Route Handler)에서만 호출합니다. API 키는 절대 클라이언트로 내려보내지 않습니다.
 */
const ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ToolDefinition {
  type: 'function';
  function: { name: string; description: string; parameters: Record<string, unknown> };
}

interface RunToolAgentOptions {
  apiKey: string;
  model: string;
  system: string;
  user: string;
  tools: ToolDefinition[];
  /** 도구 이름 → 실행 함수. 반환값은 JSON으로 직렬화되어 모델에 전달됨 */
  handlers: Record<string, () => unknown>;
  maxTurns?: number;
  timeoutMs?: number;
}

export async function runToolAgent(opts: RunToolAgentOptions): Promise<string> {
  const messages: ChatMessage[] = [
    { role: 'system', content: opts.system },
    { role: 'user', content: opts.user },
  ];

  for (let turn = 0; turn < (opts.maxTurns ?? 4); turn++) {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${opts.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.SITE_URL ?? 'http://localhost:3000',
        'X-Title': 'FitCart',
      },
      body: JSON.stringify({
        model: opts.model,
        messages,
        tools: opts.tools,
        tool_choice: 'auto',
        temperature: 0.3,
        max_tokens: 600,
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 20000),
    });

    const data = (await res.json()) as {
      choices?: { message: ChatMessage }[];
      error?: { message?: string };
    };
    if (!res.ok || !data.choices?.[0]) {
      throw new Error(data.error?.message ?? `OpenRouter HTTP ${res.status}`);
    }

    const message = data.choices[0].message;
    if (message.tool_calls && message.tool_calls.length > 0) {
      messages.push({ role: 'assistant', content: message.content ?? null, tool_calls: message.tool_calls });
      for (const call of message.tool_calls) {
        const handler = opts.handlers[call.function.name];
        const result = handler ? handler() : { error: `알 수 없는 도구: ${call.function.name}` };
        messages.push({ role: 'tool', tool_call_id: call.id, content: JSON.stringify(result) });
      }
      continue;
    }

    if (message.content) return message.content;
    throw new Error('모델 응답이 비어 있어요.');
  }

  throw new Error('도구 호출 턴이 너무 많아요.');
}
