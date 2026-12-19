import { roleLabel, type Contributor } from '@/contributors/types';
import { Icon } from './Icon';

const AV = { now: 'Available now', 'this-week': 'Free this week', later: 'Later' } as const;
const initials = (n: string) => n.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

export function ContributorCard({ c, action }: { c: Contributor; action?: React.ReactNode }) {
  return (
    <div className="e-con">
      <span className="e-av" aria-hidden="true">{initials(c.name)}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3>{c.name}{c.verified ? <span className="e-pill ac" title="Documents reviewed by a person"><Icon name="shield" size={12} />Verified</span> : <span className="e-pill">Not verified</span>}{c.sample && <span className="e-pill">Sample</span>}</h3>
        <p>{c.headline} · {c.location}</p>
        <p style={{ marginTop: 6 }}>{c.about}</p>
        <div className="e-tags">{c.roles.map((r) => <span key={r}>{roleLabel(r)}</span>)}</div>
        <div className="e-kv"><span><b>{c.completed}</b> assignments</span><span><b>{c.outcomes}</b> with confirmed outcomes</span><span>{AV[c.availability]}</span><span>{c.languages.join(', ')}</span></div>
        {action && <div style={{ marginTop: 12 }}>{action}</div>}
      </div>
    </div>
  );
}
