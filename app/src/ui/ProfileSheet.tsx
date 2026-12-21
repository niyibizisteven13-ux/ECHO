'use client';
/* eslint-disable @next/next/no-img-element -- profile pictures are local data URLs; next/image cannot optimise them */
import { useEffect, useRef, useState } from 'react';
import { makeAccount, saveAccount } from '@/accounts/account';
import { needsOrg, ROLES, type Account, type Role } from '@/accounts/types';
import { syncProfile } from '@/auth/session';
import { cropPhoto } from '@/lib/media';
import { loadPic, PIC, savePic, type PicKind } from '@/lib/profilePics';
import { Glyph } from './Glyph';
import { Icon } from './Icon';

/** Edit profile, full screen like Instagram: Cancel and Save on top, then photo, name, bio, and what you also are (each adds a tool). */
export function ProfileSheet({ account, onClose }: { account: Account; onClose: () => void }) {
  const [name, setName] = useState(account.name);
  const [bio, setBio] = useState(account.bio ?? '');
  const [roles, setRoles] = useState<Role[]>(account.roles);
  const [org, setOrg] = useState(account.org ?? '');
  // Pictures change on Save, not before: undefined = unchanged, null = removed.
  const [pics, setPics] = useState<Partial<Record<PicKind, string | null>>>({});
  const [now] = useState(() => ({ photo: loadPic('photo'), banner: loadPic('banner') }));
  const shown = (k: PicKind) => (pics[k] === undefined ? now[k] : pics[k]);
  const pick = async (k: PicKind, f?: File) => {
    if (!f) return;
    try { const url = await cropPhoto(f, PIC[k].w, PIC[k].h); setPics((x) => ({ ...x, [k]: url })); setErr(''); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Could not read the photo.'); }
  };
  const [err, setErr] = useState('');
  const toggle = (r: Role) => setRoles((x) => (x.includes(r) ? x.filter((y) => y !== r) : [...x, r]));
  const save = () => {
    const res = makeAccount({ ...account, name, bio, roles, org }, account.createdAt, account.id);
    if (!res.ok) { setErr(res.message); return; }
    for (const k of ['photo', 'banner'] as const) if (pics[k] !== undefined && !savePic(k, pics[k] ?? null)) { setErr('This phone is full. Use a smaller photo.'); return; }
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
        <div className="pf-pics">
          <div className="pf-cover">
            {shown('banner') ? <img src={shown('banner')!} alt="" /> : <span className="pf-cover-empty" aria-hidden="true" />}
            <label className="pf-pic-btn cover"><Icon name="camera" size={18} /><span>{shown('banner') ? 'Change cover' : 'Add cover'}</span>
              <input type="file" accept="image/*" className="e-sr" onChange={(e) => { void pick('banner', e.target.files?.[0]); e.target.value = ''; }} /></label>
          </div>
          <span className="y-av pf-av">{shown('photo') ? <img src={shown('photo')!} alt="" /> : (initials || <Icon name="user" size={40} />)}</span>
          <div className="pf-pic-row">
            <label className="pf-pic-btn"><span>{shown('photo') ? 'Change picture' : 'Add picture'}</span>
              <input type="file" accept="image/*" className="e-sr" onChange={(e) => { void pick('photo', e.target.files?.[0]); e.target.value = ''; }} /></label>
            {shown('photo') && <button type="button" className="pf-pic-btn quiet" onClick={() => setPics((x) => ({ ...x, photo: null }))}>Remove</button>}
            {shown('banner') && <button type="button" className="pf-pic-btn quiet" onClick={() => setPics((x) => ({ ...x, banner: null }))}>Remove cover</button>}
          </div>
        </div>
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
