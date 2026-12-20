'use client';
import { useEffect, useRef, useState } from 'react';
import { makeAccount, saveAccount } from '@/accounts/account';
import { needsOrg, ROLES, type Account, type Role } from '@/accounts/types';
import { syncProfile } from '@/auth/session';
import { Glyph } from './Glyph';
import { Icon } from './Icon';

/** Edit profile, full screen like Instagram: Cancel and Save on top, then photo, name, bio, and what you also are (each adds a tool). */
export function ProfileSheet({ account, onClose }: { account: Account; onClose: () => void }) {
  const [name, setName] = useState(account.name);
  const [bio, setBio] = useState(account.bio ?? '');
  const [roles, setRoles] = useState<Role[]>(account.roles);
  const [org, setOrg] = useState(account.org ?? '');
  const [err, setErr] = useState('');
  const toggle = (r: Role) => setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));
  const save = () => {
    const res = makeAccount({ ...account, name, bio, roles, org }, account.createdAt, account.id);
    if (!res.ok) { setErr(res.message); return; }
    const a = { ...res.account, userId: account.userId };
    saveAccount(a);
    void syncProfile(a);
    onClose();
  };
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('input')?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); };
  }, [onClose]);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();
  return (
    <div className="pf-page" role="dialog" aria-modal="true" aria-labelledby="pf-title" ref={ref}>
      <header className="pf-top">
        <button type="button" className="pf-txt" onClick={onClose}>Cancel</button>
        <h2 id="pf-title">Edit profile</h2>
        <button type="button" className="pf-txt pri" onClick={save}>Save</button>
      </header>
      <div className="pf-body">
        <span className="y-av pf-av" aria-hidden="true">{initials || <Icon name="user" size={40} />}</span>
        <label className="pf-field"><small>Name</small><input value={name} maxLength={40} autoComplete="name" onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
        <label className="pf-field"><small>Bio</small><textarea value={bio} maxLength={150} rows={3} placeholder="What you work on, where" onChange={(e) => { setBio(e.target.value); setErr(''); }} />
          <span className="pf-count" aria-hidden="true">{bio.length}/150</span></label>
        <p className="pf-h">Add to bio</p>
        <div className="pf-roles" role="group" aria-label="Add to bio">
          {ROLES.map((r) => (
            <button key={r.id} type="button" className="pf-role" aria-pressed={roles.includes(r.id)} onClick={() => toggle(r.id)}>
              <Glyph e={r.icon} size={18} />{r.label}
            </button>
          ))}
        </div>
        <p className="pf-hint"><Icon name="shield" size={16} />Roles add tools. They never let you change other people&apos;s posts.</p>
        {needsOrg(roles) && (
          <label className="pf-field"><small>Organization</small><input value={org} maxLength={80} placeholder="Outlet, NGO, office…" onChange={(e) => { setOrg(e.target.value); setErr(''); }} /></label>
        )}
        {err && <p className="n-err" role="alert">{err}</p>}
      </div>
    </div>
  );
}
