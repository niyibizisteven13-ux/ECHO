import type { JsonModel } from './oasis';

/**
 * The real Oasis model: Claude through the Messages API.
 * Returns null (so every brain function uses its rule-based fallback) when there is no key,
 * or when OASIS_MOCK=1. Server only: never import this in a client component.
 */
export function claudeModel(env: Record<string, string | undefined> = process.env): JsonModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key || env.OASIS_MOCK === '1') return null;
  const model = env.OASIS_MODEL || 'claude-sonnet-5-5';
  return {
    async json(input: string) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model, max_tokens: 1200, messages: [{ role: 'user', content: input }] }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!r.ok) throw new Error('model ' + r.status);
      const data = (await r.json()) as { content?: Array<{ type: string; text?: string }> };
      return parseJson((data.content ?? []).map((c) => c.text ?? '').join(''));
    },
  };
}

/** Pull the first JSON object out of a model reply. */
export function parseJson(text: string): unknown {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no json');
  return JSON.parse(text.slice(a, b + 1));
}
