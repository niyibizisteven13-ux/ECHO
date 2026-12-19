import { NextResponse } from 'next/server';
import { getStore, sender } from '@/automation/runtime';
import { processDue } from '@/automation/store';

/** Called every few minutes by a scheduler (Vercel Cron, Supabase cron, or any pinger) with the secret. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  return NextResponse.json(await processDue(getStore(), sender()));
}
