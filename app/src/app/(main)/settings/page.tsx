'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { myRole } from '@/admin/role';
import { maskEmail } from '@/auth/email';
import { loginReady } from '@/auth/client';
import { signOut, useSession } from '@/auth/session';
import { emit, useLocal } from '@/lib/bus';
import { loadContact, maskContact } from '@/lib/contact';
import { AUTOPLAY_LABEL, loadAutoplay, nextAutoplay, saveAutoplay, type AutoplayPref } from '@/lib/autoplay';
import { LEGAL_VERSION } from '@/lib/legal';
import { loadNotes } from '@/lib/oasisNotes';
import { loadPro, localStats } from '@/pro/earn';
import { progress } from '@/pro/standard';
import { useAccount } from '@/ui/hooks';
import { Icon, type IconName } from '@/ui/Icon';
import { ProfileSheet } from '@/ui/ProfileSheet';

/** One row: icon, what it is, its value, and where a tap goes. A whole row is one target. */
function Row({ icon, label, value, href, onClick, danger, ext }: { icon: IconName; label: string; value?: string; href?: string; onClick?: () => void; danger?: boolean; ext?: boolean }) {
  const inner = <><span className="st-ic" aria-hidden="true"><Icon name={icon} size={22} /></span><span className="st-l">{label}</span>{value && <span className="st-v">{value}</span>}<Icon name="chev" size={18} /></>;
  const cls = 'st-row' + (danger ? ' danger' : '');
  if (href && ext) return <li><a className={cls} href={href}>{inner}</a></li>;
  if (href) return <li><Link className={cls} href={href}>{inner}</Link></li>;
  return <li><button type="button" className={cls} onClick={onClick}>{inner}</button></li>;
}

/** Settings, like Instagram's: grouped rows, few words, every privacy choice in one place. */
export default function Settings() {
  const r = useRouter();
  const account = useAccount();
  const session = useSession();
  const contact = useLocal(loadContact, null);
  const autoplay = useLocal(loadAutoplay, 'auto' as AutoplayPref);
  const pro = useLocal(loadPro, null);
  const notes = useLocal(() => loadNotes().length, 0);
  const pct = useLocal(() => Math.round(progress(localStats(account)) * 100), 0, [account]);
  const keys = useLocal(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches, false);
  const [admin, setAdmin] = useState(false);
  const [edit, setEdit] = useState(false);
  useEffect(() => { if (session.userId) void myRole().then((x) => setAdmin(x === 'admin')); }, [session.userId]);
  const mail = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

  const download = () => {
    const data: Record<string, unknown> = {};
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith('echo:') || k.startsWith('echo:auth')) continue;
      const v = localStorage.getItem(k) ?? '';
      try { data[k] = JSON.parse(v); } catch { data[k] = v; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'Tornship', saved: new Date().toISOString(), data }, null, 2)], { type: 'application/json' }));
    a.download = 'echo-my-data.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const clear = () => {
    if (!window.confirm('Delete everything Tornship saved on this phone?')) return;
    Object.keys(localStorage).filter((k) => k.startsWith('echo:')).forEach((k) => localStorage.removeItem(k));
    emit();
    r.push('/');
  };

  return (
    <div className="st-page">
      <header className="px-top">
        <Link href="/you" className="px-back" aria-label="Back to profile"><Icon name="back" size={22} /></Link>
        <span className="px-eyebrow">Settings</span>
        <span aria-hidden="true" />
      </header>
      <h1 className="e-sr">Settings and privacy</h1>

      <section aria-labelledby="st-a">
        <h2 id="st-a" className="st-h">Your account</h2>
        <ul className="st-list">
          {account ? <Row icon="user" label="Edit profile" value={account.name} onClick={() => setEdit(true)} /> : <Row icon="user" label="Create account" href="/join" />}
          <Row icon="chat" label="Reach me" value={contact ? maskContact(contact) : 'Not set'} href="/join?reach" />
          {session.email
            ? <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="mail" size={22} /></span><span className="st-l">Signed in</span><span className="st-v">{maskEmail(session.email)}</span></li>
            : loginReady() && <Row icon="mail" label="Sign in" href="/login" />}
          {account && <Row icon="star" label="Professional dashboard" value={pro ? 'Pro' : `${pct}%`} href="/pro" />}
          {admin && <Row icon="shield" label="Admin" href="/admin" />}
        </ul>
      </section>

      <section aria-labelledby="st-n">
        <h2 id="st-n" className="st-h">Messages</h2>
        <ul className="st-list">
          <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="bell" size={22} /></span><span className="st-l">Tornship&apos;s bot</span><span className="st-v">{contact ? (contact.kind === 'whatsapp' ? 'WhatsApp' : 'Email') : 'Off'}</span></li>
          <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="moon" size={22} /></span><span className="st-l">Quiet hours</span><span className="st-v">20:00 to 07:00</span></li>
          <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="stop" size={22} /></span><span className="st-l">Stop anytime</span><span className="st-v">Reply STOP</span></li>
        </ul>
      </section>

      <section aria-labelledby="st-c">
        <h2 id="st-c" className="st-h">App</h2>
        <ul className="st-list">
          <Row icon="play" label="Autoplay videos" value={AUTOPLAY_LABEL[autoplay]} onClick={() => saveAutoplay(nextAutoplay(autoplay))} />
          <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="globe" size={22} /></span><span className="st-l">Language</span><span className="st-v">English</span></li>
          {keys && <Row icon="grid" label="Keyboard shortcuts" value="?" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '?' }))} />}
        </ul>
      </section>

      <section aria-labelledby="st-p">
        <h2 id="st-p" className="st-h">Privacy</h2>
        <ul className="st-list">
          <li className="st-info"><span className="st-ic" aria-hidden="true"><Icon name="lock" size={22} /></span><span className="st-l">Your number</span><span className="st-v">Hidden from everyone</span></li>
          <Row icon="bulb" label="Oasis memory" value={notes ? `${notes} ${notes === 1 ? 'note' : 'notes'}` : 'Empty'} href="/settings/oasis" />
          <Row icon="download" label="Download my data" onClick={download} />
          <Row icon="trash" label="Delete my data" onClick={clear} danger />
        </ul>
      </section>

      <section aria-labelledby="st-h">
        <h2 id="st-h" className="st-h">Help</h2>
        <ul className="st-list">
          <Row icon="bulb" label="About Oasis" href="/oasis" />
          <Row icon="flag" label="Community rules" href="/rules" />
          <Row icon="book" label="Terms" href="/terms" />
          <Row icon="shield" label="Privacy" href="/privacy" />
          {mail && /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(mail) && <Row icon="question" label="Contact Tornship" value={mail} href={'mailto:' + mail} ext />}
        </ul>
      </section>

      {(account || session.userId) && <button type="button" className="st-out" onClick={() => { void signOut(); r.push('/'); }}><Icon name="logout" size={20} />Sign out</button>}
      <p className="st-foot">Tornship · made in Rwanda · terms of {LEGAL_VERSION}</p>
      {edit && account && <ProfileSheet account={account} onClose={() => setEdit(false)} />}
    </div>
  );
}
