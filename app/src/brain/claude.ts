import Anthropic from '@anthropic-ai/sdk';
import { fallbackFor, planModel, researchModelId } from './models';
import type { JsonModel } from './oasis';
import type { ResearchModel, Source } from './video';

/**
 * The real Oasis model: Claude through the Messages API.
 * Returns null (so every brain function uses its rule-based fallback) when there is no key,
 * or when OASIS_MOCK=1. Server only: never import this in a client component.
 */
export function claudeModel(env: Record<string, string | undefined> = process.env): JsonModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key || env.OASIS_MOCK === '1') return null;
  const model = planModel(env);
  return {
    async json(input: string) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        // Thinking counts toward max_tokens on current models, so leave room for it before the JSON; low effort keeps it short.
        body: JSON.stringify({ model, max_tokens: 4000, output_config: { effort: 'low' }, messages: [{ role: 'user', content: input }] }),
        signal: AbortSignal.timeout(45_000),
      });
      if (!r.ok) throw new Error('model ' + r.status);
      const data = (await r.json()) as { stop_reason?: string; content?: Array<{ type: string; text?: string }> };
      if (data.stop_reason === 'refusal') throw new Error('refused');
      return parseJson((data.content ?? []).filter((c) => c.type === 'text').map((c) => c.text ?? '').join(''));
    },
  };
}

/** Pull the first JSON object out of a model reply. */
export function parseJson(text: string): unknown {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('no json');
  return JSON.parse(text.slice(a, b + 1));
}

/**
 * Oasis reading a posted video: Claude looks at the video's still picture and researches the topic on the web (at most 4 searches).
 * Null with no key or OASIS_MOCK=1, so the rule-based reader answers. Server only.
 */
export function claudeResearch(env: Record<string, string | undefined> = process.env): ResearchModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key || env.OASIS_MOCK === '1') return null;
  const client = new Anthropic({ apiKey: key, timeout: 60_000, maxRetries: 1 });
  const model = researchModelId(env);
  return {
    async read(prompt, image) {
      const content: Anthropic.Beta.BetaContentBlockParam[] = [];
      if (image) content.push({ type: 'image', source: { type: 'url', url: image } });
      content.push({ type: 'text', text: prompt });
      const messages: Anthropic.Beta.BetaMessageParam[] = [{ role: 'user', content }];
      const sources: Source[] = [];
      let text = '';
      // A server tool can pause a long turn; send it back to finish, a few times at most.
      for (let i = 0; i < 3; i++) {
        const res = await client.beta.messages.create({
          model,
          max_tokens: 16000,
          output_config: { effort: 'low' },
          ...fallbackFor(model),
          tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 4, user_location: { type: 'approximate', country: 'RW', timezone: 'Africa/Kigali' } }],
          messages,
        });
        if (res.stop_reason === 'refusal') throw new Error('refused');
        for (const b of res.content) {
          if (b.type === 'text') text += b.text;
          if (b.type === 'web_search_tool_result' && Array.isArray(b.content)) {
            for (const r of b.content) if (r.type === 'web_search_result') sources.push({ title: r.title, url: r.url });
          }
        }
        if (res.stop_reason !== 'pause_turn') break;
        messages.push({ role: 'assistant', content: res.content as Anthropic.Beta.BetaContentBlockParam[] });
      }
      return { json: parseJson(text), sources };
    },
  };
}
