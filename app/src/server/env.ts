/**
 * What this server is connected to, as yes/no only (never a value). Shown by /api/health
 * so the owner can see at a glance what is still in practice mode before launch.
 */
const has = (...k: string[]) => k.every((x) => !!process.env[x]);

export function integrations() {
  return {
    database: has('NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'),
    login: has('NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    oasisAI: has('ANTHROPIC_API_KEY') && process.env.OASIS_MOCK !== '1',
    whatsapp: has('WHATSAPP_TOKEN', 'WHATSAPP_PHONE_ID', 'WHATSAPP_APP_SECRET', 'WHATSAPP_VERIFY_TOKEN'),
    email: has('RESEND_API_KEY', 'EMAIL_FROM'),
    inboundEmail: has('INBOUND_EMAIL_SECRET'),
    privacyKeys: has('PHONE_SALT', 'ECHO_DATA_KEY'),
    scheduler: has('CRON_SECRET'),
    siteAddress: has('NEXT_PUBLIC_MAIN_URL'),
    youtubeComments: has('YOUTUBE_API_KEY'),
    admin: has('ADMIN_EMAILS', 'NEXT_PUBLIC_SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'),
    payments: false, // Practice mode until the owner connects a licensed payment company.
  };
}
