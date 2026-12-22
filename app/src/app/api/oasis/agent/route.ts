import { NextResponse } from 'next/server';
import { runAgent } from '@/brain/agent/agent';
import { claudeAgent } from '@/brain/agent/claude';
import { readSnapshot, readTurns } from '@/brain/agent/snapshot';
import { claudeModel, claudeResearch } from '@/brain/claude';

/**
 * Oasis agent: the conversation and a small snapshot of what is on this phone in; an answer,
 * ticks of what Oasis did, buttons for changes (nothing changes until the person taps) and sources out.
 */
export const maxDuration = 60;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'bad json' }, { status: 400 }); }
  const res = await runAgent(readTurns(body?.turns), readSnapshot(body?.snapshot), claudeAgent(), claudeModel(), claudeResearch());
  return res.ok ? NextResponse.json({ reply: res.reply }) : NextResponse.json({ error: res.message }, { status: 400 });
}
