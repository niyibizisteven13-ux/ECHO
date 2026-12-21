import { BIZ_KINDS, playbook, playbookText, type BizKind } from './business';
import { briefFromText, briefText, decodeBrief } from './connector';

/**
 * Minimal MCP server (Streamable HTTP, JSON responses, no sessions) for the Echo connector.
 * Build only: two read-only tools. Nothing is stored, posted, paid or sent.
 */
export const MCP_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
export const SERVER_INFO = { name: 'echo', title: 'Tornship', version: '0.2.0' };

const INSTRUCTIONS =
  'Tornship helps first-time founders in Rwanda build the first version of a fix. Use it only to build. ' +
  'When the person pastes an Tornship code (starts with E1.), call echo_build with it and build exactly what the brief asks. ' +
  'If they describe the idea in words instead, call echo_build with the words. Keep it free to run and simple. ' +
  'Never publish, pay or message anyone for them.';

export const MCP_TOOLS = [
  {
    name: 'echo_build',
    title: 'Build from an Tornship plan',
    description: 'Get the build brief for an Tornship plan: what to build (page, form, catalog, sheet), the rules, and the business playbook. Pass the Tornship code from the Build button (starts with E1.), or a short description of the idea.',
    inputSchema: {
      type: 'object',
      properties: { code: { type: 'string', description: 'The Tornship code (E1.…) or a short description of the idea, its place and price.' } },
      required: ['code'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  {
    name: 'echo_playbook',
    title: 'Tornship business playbook',
    description: `How a kind of business starts, tests, prices and builds in Rwanda. Kinds: ${BIZ_KINDS.join(', ')}.`,
    inputSchema: {
      type: 'object',
      properties: { kind: { type: 'string', enum: BIZ_KINDS } },
      required: ['kind'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
];

type Id = string | number | null;
export interface RpcReq { jsonrpc?: string; id?: Id; method?: string; params?: Record<string, unknown> }
export type RpcRes = { jsonrpc: '2.0'; id: Id } & ({ result: unknown } | { error: { code: number; message: string } });

const ok = (id: Id, result: unknown): RpcRes => ({ jsonrpc: '2.0', id, result });
const fail = (id: Id, code: number, message: string): RpcRes => ({ jsonrpc: '2.0', id, error: { code, message } });
const text = (t: string, isError = false) => ({ content: [{ type: 'text', text: t }], isError });

export function callTool(name: string, args: Record<string, unknown>) {
  if (name === 'echo_build') {
    const code = String(args.code ?? '').slice(0, 3000);
    const b = decodeBrief(code) ?? (/E1\./.test(code) ? null : briefFromText(code));
    if (!b) return text('That Tornship code could not be read. Ask the person to tap Build again in Tornship, or describe the idea in a few words.', true);
    return text(briefText(b));
  }
  if (name === 'echo_playbook') {
    const k = String(args.kind ?? '') as BizKind;
    if (!BIZ_KINDS.includes(k)) return text(`Unknown kind. Use one of: ${BIZ_KINDS.join(', ')}.`, true);
    return text(playbookText(playbook(k)));
  }
  return null;
}

/** Handle one JSON-RPC message. Returns null for notifications (no reply). */
export function handleRpc(m: RpcReq): RpcRes | null {
  const id = m.id ?? null;
  const isNote = m.id === undefined;
  if (m.jsonrpc !== '2.0' || typeof m.method !== 'string') return isNote ? null : fail(id, -32600, 'Invalid request');
  if (m.method.startsWith('notifications/')) return null;
  switch (m.method) {
    case 'initialize': {
      const asked = String(m.params?.protocolVersion ?? '');
      return ok(id, {
        protocolVersion: MCP_VERSIONS.includes(asked) ? asked : MCP_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: MCP_TOOLS });
    case 'tools/call': {
      const name = String(m.params?.name ?? '');
      const args = (m.params?.arguments && typeof m.params.arguments === 'object' ? m.params.arguments : {}) as Record<string, unknown>;
      const r = callTool(name, args);
      return r ? ok(id, r) : fail(id, -32602, `Unknown tool: ${name}`);
    }
    case 'resources/list':
      return ok(id, { resources: [] });
    case 'prompts/list':
      return ok(id, { prompts: [] });
    default:
      return isNote ? null : fail(id, -32601, `Method not found: ${m.method}`);
  }
}
