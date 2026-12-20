import { decrypt, unsubToken } from './crypto';
import { send, type ChannelEnv } from './channels';
import { MemoryStore, type Store } from './store';
import { supabaseStore } from './supabaseStore';
import type { Action } from './types';

declare global { var __echoStore: Store | undefined }

/**
 * The store used by the routes: Postgres (Supabase, 0006_bot_store.sql) when the server has
 * NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY; otherwise in memory, which resets on restart (for trying).
 */
export const getStore = (): Store => (globalThis.__echoStore ??= supabaseStore() ?? new MemoryStore());

export const channelEnv = (): ChannelEnv => ({
  WHATSAPP_TOKEN: process.env.WHATSAPP_TOKEN, WHATSAPP_PHONE_ID: process.env.WHATSAPP_PHONE_ID,
  RESEND_API_KEY: process.env.RESEND_API_KEY, EMAIL_FROM: process.env.EMAIL_FROM, TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
});

/** The https link that unsubscribes one contact from email, or undefined when the app address or salt is not set. */
export function unsubLink(contactId: string | undefined, env: Record<string, string | undefined> = process.env): string | undefined {
  const base = env.NEXT_PUBLIC_MAIN_URL, salt = env.PHONE_SALT;
  if (!contactId || !salt || !base || !/^https:\/\//.test(base)) return undefined;
  return `${base.replace(/\/$/, '')}/api/unsubscribe?c=${contactId}&t=${unsubToken(contactId, salt)}`;
}

export const sender = () => (a: Action, to: string) => {
  const k = process.env.ECHO_DATA_KEY;
  const contactId = (a as Action & { contactId?: string }).contactId;
  return send(a, k && to.startsWith('enc:') ? decrypt(to, k) : to, channelEnv(), fetch, a.channel === 'email' ? unsubLink(contactId) : undefined);
};
