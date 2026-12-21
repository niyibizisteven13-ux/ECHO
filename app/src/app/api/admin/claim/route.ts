import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { adminList, isAdminEmail } from '@/admin/emails';

/**
 * A signed-in person whose confirmed email is in ADMIN_EMAILS becomes an admin (grant_admin, 0010_admin.sql).
 * Safe to call every time the admin page opens. Everyone else gets admin: false.
 */
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const list = adminList(process.env.ADMIN_EMAILS);
  if (!url || !key || !list.length) return NextResponse.json({ admin: false, error: 'not configured' }, { status: 503 });
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return NextResponse.json({ admin: false, error: 'sign in' }, { status: 401 });
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return NextResponse.json({ admin: false, error: 'sign in' }, { status: 401 });
  const u = data.user;
  if (!isAdminEmail(u.email, !!u.email_confirmed_at, list)) return NextResponse.json({ admin: false }, { status: 403 });
  const r = await sb.rpc('grant_admin', { addr: u.email });
  return NextResponse.json({ admin: r.data === true });
}
