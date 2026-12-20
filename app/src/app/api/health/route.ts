import { NextResponse } from 'next/server';
import { integrations } from '@/server/env';

/** For uptime checks and the owner: is Echo up, and what is connected (yes/no, never a secret). */
export function GET() {
  return NextResponse.json({ ok: true, integrations: integrations() }, { headers: { 'cache-control': 'no-store' } });
}
