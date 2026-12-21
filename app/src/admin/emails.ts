/**
 * Who may become an admin: the emails in the server's ADMIN_EMAILS setting (comma separated), and only once
 * the person has signed in with that email's 6-digit code. No email or phone number is written in the code.
 */
export const adminList = (raw: string | undefined): string[] =>
  (raw ?? '').split(',').map((x) => x.trim().toLowerCase()).filter((x) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(x));

export const isAdminEmail = (email: string | null | undefined, confirmed: boolean, list: string[]) =>
  !!email && confirmed && list.includes(email.trim().toLowerCase());
