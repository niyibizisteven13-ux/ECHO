'use client';
import { mine, stats } from '@/contributors/work';
import { useMe, useWork } from '@/contrib/hooks';
import { Tick } from '@/ui/Tick';
import { roleLabel } from '@/contributors/types';

export default function Impact() {
  const { items } = useWork();
  const me = useMe();
  const s = stats(items);
  const done = items.filter((w) => mine(w) && w.a.status === 'done');
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.03em', display: 'flex', gap: 8, alignItems: 'center' }}>Impact {me?.verified && <Tick size={24} />}</h1>
      <p className="c-muted" style={{ marginTop: 6 }}>Your record. It counts only work a solver accepted.</p>
      <div className="c-stats" style={{ marginTop: 20, color: 'var(--ink)' }}>
        <div className="c-panel" style={{ minWidth: 150 }}><b style={{ fontSize: 30 }}>{s.done}</b><br /><span className="c-muted">assignments accepted</span></div>
        <div className="c-panel" style={{ minWidth: 150 }}><b style={{ fontSize: 30 }}>{s.hours}h</b><br /><span className="c-muted">contributed</span></div>
        <div className="c-panel" style={{ minWidth: 150 }}><b style={{ fontSize: 30 }}>{s.active}</b><br /><span className="c-muted">in progress</span></div>
      </div>
      <div className="c-panel" style={{ marginTop: 20 }}>
        <h2>Completed work</h2>
        {done.length ? <ul style={{ margin: '12px 0 0', padding: 0, listStyle: 'none', display: 'grid', gap: 12 }}>{done.map((w) => <li key={w.a.id}><b>{w.a.title}</b><div className="c-muted">{roleLabel(w.a.role)} · {w.project} · {w.a.hours}h</div></li>)}</ul> : <p className="c-muted" style={{ marginTop: 8 }}>Nothing yet. When a solver accepts your work it appears here.</p>}
      </div>
      <div className="c-panel" style={{ marginTop: 16 }}>
        <h2>Ratings</h2>
        <p className="c-muted">Ratings come from solvers after real assignments. None are shown until you have completed work, so nobody can invent one.</p>
      </div>
    </>
  );
}
