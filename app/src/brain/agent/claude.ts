import Anthropic from '@anthropic-ai/sdk';
import type { AgentModel, Msg } from './agent';

type Param = Anthropic.Beta.BetaMessageParam;

/** Our neutral history to the Messages API shape. Assistant turns from this run keep their full content (tool calls). */
export function toParams(history: Msg[]): Param[] {
  return history.map((m): Param => {
    if (m.role === 'user') return { role: 'user', content: m.text };
    if (m.role === 'assistant') return { role: 'assistant', content: (m.raw as Param['content']) ?? m.text };
    return { role: 'user', content: m.results.map((r) => ({ type: 'tool_result' as const, tool_use_id: r.id, content: r.text, is_error: !!r.error })) };
  });
}

/**
 * The Oasis agent on Claude (Messages API with tools; we run the loop so every change waits for a tap).
 * Null with no key or OASIS_MOCK=1, so the rule-based agent answers. Server only.
 */
export function claudeAgent(env: Record<string, string | undefined> = process.env): AgentModel | null {
  const key = env.ANTHROPIC_API_KEY;
  if (!key || env.OASIS_MOCK === '1') return null;
  const client = new Anthropic({ apiKey: key, timeout: 45_000, maxRetries: 1 });
  const model = env.OASIS_AGENT_MODEL || 'claude-opus-5-5';
  return {
    async step(system, history, tools) {
      const res = await client.beta.messages.create({
        model,
        max_tokens: 16000,
        system,
        output_config: { effort: 'low' },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input_schema, strict: true })),
        messages: toParams(history),
      });
      if (res.stop_reason === 'refusal') return { text: 'Oasis cannot help with that. If someone is in danger, call 112.', calls: [] };
      const text = res.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
      const calls = res.content.flatMap((b) => (b.type === 'tool_use' ? [{ id: b.id, name: b.name, input: (b.input ?? {}) as Record<string, unknown> }] : []));
      return { text, calls, raw: res.content };
    },
  };
}
