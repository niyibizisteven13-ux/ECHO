'use client';
import { useState } from 'react';
import { makeAccount, saveAccount } from '@/accounts/account';
import { needsOrg, ROLES, type Account, type Role } from '@/accounts/types';
import { syncProfile } from '@/auth/session';
import { Glyph } from './Glyph';
import { Icon } from './Icon';
import { Sheet } from './Sheet';

/** Edit profile: name, bio, and what you also are (each adds a tool). */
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
  return (
    <Sheet title="Edit profile" onClose={onClose}>
      <label className="pf-field"><small>Name</small><input value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setErr(''); }} /></label>
      <label className="pf-field"><small>Bio</small><textarea value={bio} maxLength={150} rows={2} onChange={(e) => { setBio(e.target.value); setErr(''); }} /></label>
      <p className="pf-h">Add to bio</p>
      <div className="pf-roles" role="group" aria-label="Add to bio">
        {ROLES.map((r) => (
          <button key={r.id} type="button" className="pf-role" aria-pressed={roles.includes(r.id)} onClick={() => toggle(r.id)}>
            <Glyph e={r.icon} size={18} />{r.label}
          </button>
        ))}
      </div>
      {needsOrg(roles) && (
        <label className="pf-field"><small>Organization</small><input value={org} maxLength={80} placeholder="Outlet, NGO, office…" onChange={(e) => { setOrg(e.target.value); setErr(''); }} /></label>
      )}
      {err && <p className="n-err" role="alert">{err}</p>}
      <button type="button" className="e-btn pri wide" style={{ marginTop: 16 }} onClick={save}><Icon name="check" size={18} />Save</button>
    </Sheet>
  );
}
