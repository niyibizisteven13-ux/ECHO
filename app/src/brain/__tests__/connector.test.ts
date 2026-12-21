import { describe, expect, it } from 'vitest';
import { businessKind, playbookFor } from '../business';
import { briefFromText, briefText, buildLinks, decodeBrief, encodeBrief, normBrief } from '../connector';
import { handleRpc, MCP_TOOLS } from '../mcp';
import { kitFallback, problemModel } from '../model';

describe('business playbooks', () => {
  it('ideas are different: each problem gets its own kind', () => {
    expect(businessKind({ title: 'Workers in Remera have no cheap lunch near the office' })).toBe('food');
    expect(businessKind({ title: 'Tomato farmers lose half the harvest before market' })).toBe('farm');
    expect(businessKind({ title: 'No moto at night from Nyabugogo to Kimironko' })).toBe('transport');
    expect(businessKind({ title: 'Students fail the English exam in S3' })).toBe('education');
    expect(businessKind({ title: 'Mothers walk far to the health centre with a sick baby' })).toBe('health');
    expect(businessKind({ title: 'No clean water near our street in Gikondo' })).toBe('community');
    expect(businessKind({ title: 'Phones break and repair takes a week' })).toBe('service');
  });
  it('the starter plan follows the playbook', () => {
    const food = { title: 'Workers in Remera have no cheap lunch near the office' };
    const k = kitFallback(food, problemModel(food));
    expect(k.price).toBe(1500);
    expect(k.say).toContain('lunch tomorrow');
    expect(k.risk).toMatch(/spoils/);
    const ride = { title: 'No moto at night from Nyabugogo to Kimironko' };
    expect(kitFallback(ride, problemModel(ride)).risk).toMatch(/helmet/);
  });
  it('health only connects to licensed workers', () => {
    expect(playbookFor({ title: 'No medicine at the clinic' }).start).toMatch(/licensed/);
  });
});

describe('Tornship connector code', () => {
  const b = normBrief({ title: 'Lunch for workers in Remera', fix: 'Take lunch orders the day before', name: 'Lunchwise', price: 1500, place: 'Remera' })!;
  it('round-trips the public plan', () => {
    const code = encodeBrief(b);
    expect(code).toMatch(/^E1\.[A-Za-z0-9_-]+$/);
    expect(decodeBrief('Use the Tornship connector to build this: ' + code)).toEqual(b);
  });
  it('never carries phone numbers or emails', () => {
    const x = normBrief({ title: 'Call me on +250 788 123 456 or a@b.rw for lunch', how: 'mail x@y.com' })!;
    expect(JSON.stringify(x)).not.toMatch(/788|@/);
  });
  it('bad codes are refused', () => {
    expect(decodeBrief('E1.!!!')).toBeNull();
    expect(decodeBrief('E1.bm90IGpzb24gYXQgYWxs')).toBeNull();
  });
  it('the brief says what to build for this kind of business, and never to pay or send', () => {
    const t = briefText(b);
    expect(t).toContain('menu with prices');
    expect(t).toContain('1,500 RWF per plate');
    expect(t).toMatch(/Do not publish or send/);
    expect(t).toMatch(/Do not collect card details/);
  });
  it('links open Claude and ChatGPT with the code', () => {
    const l = buildLinks(encodeBrief(b));
    expect(l.claude.startsWith('https://claude.ai/new?q=')).toBe(true);
    expect(l.chatgpt.startsWith('https://chatgpt.com/?q=')).toBe(true);
  });
  it('words work without a code', () => {
    expect(briefFromText('school English class in Huye at 2000 rwf')?.price).toBe(2000);
  });
});

describe('Tornship MCP server', () => {
  it('initializes with a protocol version it supports', () => {
    const r = handleRpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }) as { result: { protocolVersion: string; serverInfo: { name: string } } };
    expect(r.result.protocolVersion).toBe('2025-06-18');
    expect(r.result.serverInfo.name).toBe('echo');
  });
  it('notifications get no reply', () => {
    expect(handleRpc({ jsonrpc: '2.0', method: 'notifications/initialized' })).toBeNull();
  });
  it('lists only read-only build tools', () => {
    const r = handleRpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' }) as { result: { tools: typeof MCP_TOOLS } };
    expect(r.result.tools.map((t) => t.name)).toEqual(['echo_build', 'echo_playbook']);
    for (const t of r.result.tools) expect(t.annotations.readOnlyHint).toBe(true);
  });
  it('echo_build turns a code into a brief', () => {
    const code = encodeBrief(normBrief({ title: 'Tomato farmers lose harvest', price: 800 })!);
    const r = handleRpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'echo_build', arguments: { code } } }) as { result: { content: Array<{ text: string }>; isError: boolean } };
    expect(r.result.isError).toBe(false);
    expect(r.result.content[0].text).toContain('per kg');
  });
  it('a broken code is a tool error, unknown tools are protocol errors', () => {
    const r = handleRpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'echo_build', arguments: { code: 'E1.@@@@@@@@@@' } } }) as { result: { isError: boolean } };
    expect(r.result.isError).toBe(true);
    const u = handleRpc({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'send_money', arguments: {} } }) as { error: { code: number } };
    expect(u.error.code).toBe(-32602);
  });
});
