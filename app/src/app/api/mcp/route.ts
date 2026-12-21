import { handleRpc, type RpcReq, type RpcRes } from '@/brain/mcp';

/**
 * The Echo connector for Claude (custom connector) and ChatGPT (apps / developer mode).
 * Remote MCP over Streamable HTTP: POST JSON-RPC, JSON answers, no sessions, no login.
 * Build only and read only: it returns build briefs, it never posts, pays or sends. See docs/CONNECTORS.md.
 */
export const dynamic = 'force-dynamic';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 64_000) return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Too large' } }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }
  const msgs = (Array.isArray(body) ? body : [body]).slice(0, 20) as RpcReq[];
  const out = msgs.map((m) => (m && typeof m === 'object' ? handleRpc(m) : null)).filter((r): r is RpcRes => r !== null);
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? out : out[0]);
}

// No server-to-client stream: this server only answers requests.
export function GET() {
  return new Response('Tornship connector. Add this URL as a custom connector in Claude or ChatGPT.', { status: 405, headers: { Allow: 'POST', ...CORS } });
}

export function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
