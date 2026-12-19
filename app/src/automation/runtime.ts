import { decrypt } from './crypto';
import { send, type ChannelEnv } from './channels';
import { MemoryStore, type Store } from './store';
import type { Action } from './types';

declare global { var __echoStore: Store | undefined }

/**
 * The store used by the routes. In-memory only: it resets when the server restarts, so this is for trying
 * the flow. Production replaces it with a Supabase-backed Store (tables wa_contacts, events in 0001_init.sql).
 */
export const getStore = (): Store => (globalThis.__echoStore ??= new MemoryStore());

export const channelEnv = (): ChannelEnv => ({
  WHATSAPP_TOKEN: process.env.WHATSAPP_TOKEN, WHATSAPP_PHONE_ID: process.env.WHATSAPP_PHONE_ID,
  RESEND_API_KEY: process.env.RESEND_API_KEY, EMAIL_FROM: process.env.EMAIL_FROM, TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
});

export const sender = () => (a: Action, to: string) => {
  const k = process.env.ECHO_DATA_KEY;
  return send(a, k && to.startsWith('enc:') ? decrypt(to, k) : to, channelEnv());
};
