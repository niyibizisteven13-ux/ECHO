import type { JsonModel } from '@/brain/oasis';

/** Claude as a JSON model. Returns null when there is no key, or OASIS_MOCK=1, so callers fall back to the starter plan. */
export function claudeModel(): JsonModel | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || process.env.OASIS_MOCK === '1') return null;
  const model = process.env.OASIS_MODEL || 'claude-sonnet-5-5';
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
      const text = (data.content ?? []).map((c) => c.text ?? '').join('');
      const a = text.indexOf('{'), b = text.lastIndexOf('}');
      if (a < 0 || b < a) throw new Error('no json');
      return JSON.parse(text.slice(a, b + 1));
    },
  };
}
