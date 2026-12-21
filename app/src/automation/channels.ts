import { STOP_FOOTER } from './policy';
import { render } from './templates';
import type { Action, SendResult } from './types';

export interface ChannelEnv {
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_ID?: string;
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string;
  TELEGRAM_BOT_TOKEN?: string;
}

const T = 20_000;

/** Send one action. If the channel has no credentials this is a dry run: nothing leaves the server. */
/** unsub: a signed https link that ends email for this person in one click (required for email). */
export async function send(a: Action, to: string, env: ChannelEnv, fetcher: typeof fetch = fetch, unsub?: string): Promise<SendResult> {
  const text = render(a.template, a.vars);
  try {
    if (a.channel === 'whatsapp') {
      if (!env.WHATSAPP_TOKEN || !env.WHATSAPP_PHONE_ID) return { ok: true, dryRun: true };
      // Outside the 24-hour window WhatsApp only accepts an approved template. Template names are set up in Meta Business Manager.
      const body = a.needsTemplate
        ? { messaging_product: 'whatsapp', to, type: 'template', template: { name: `echo_${a.template}`, language: { code: 'en' }, components: [{ type: 'body', parameters: Object.values(a.vars).slice(0, 6).map((v) => ({ type: 'text', text: String(v) })) }] } }
        : { messaging_product: 'whatsapp', to, type: 'text', text: { body: `${text}\n\n${STOP_FOOTER}` } };
      const r = await fetcher(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST', headers: { authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'content-type': 'application/json' },
        body: JSON.stringify(body), signal: AbortSignal.timeout(T),
      });
      return r.ok ? { ok: true, dryRun: false } : { ok: false, dryRun: false, error: 'whatsapp ' + r.status };
    }
    if (a.channel === 'email') {
      if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return { ok: true, dryRun: true };
      const r = await fetcher('https://api.resend.com/emails', {
        method: 'POST', headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: env.EMAIL_FROM, to, subject: 'Tornship: ' + text.split('\n')[0].slice(0, 60),
          text: `${text}\n\nTo stop these emails, reply STOP${unsub ? ` or unsubscribe: ${unsub}` : '.'}`,
          ...(unsub ? { headers: { 'List-Unsubscribe': `<${unsub}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}),
        }),
        signal: AbortSignal.timeout(T),
      });
      return r.ok ? { ok: true, dryRun: false } : { ok: false, dryRun: false, error: 'email ' + r.status };
    }
    if (a.channel === 'telegram') {
      if (!env.TELEGRAM_BOT_TOKEN) return { ok: true, dryRun: true };
      const r = await fetcher(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: to, text: `${text}\n\n${STOP_FOOTER}` }), signal: AbortSignal.timeout(T),
      });
      return r.ok ? { ok: true, dryRun: false } : { ok: false, dryRun: false, error: 'telegram ' + r.status };
    }
    return { ok: true, dryRun: false }; // inapp: the app reads it from the log
  } catch (e) {
    return { ok: false, dryRun: false, error: e instanceof Error ? e.message : 'failed' };
  }
}
