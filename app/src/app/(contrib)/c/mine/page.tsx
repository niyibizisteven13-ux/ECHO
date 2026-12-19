'use client';
import { mine, STAGES } from '@/contributors/work';
import { AssignmentCard } from '@/contrib/AssignmentCard';
import { useMe, useWork } from '@/contrib/hooks';

export default function MyWork() {
  const { items, problems } = useWork();
  const me = useMe();
  const mineItems = items.filter(mine);
  return (
    <>
      <h1 style={{ margin: 0, fontSize: 30, letterSpacing: '-.03em' }}>My work</h1>
      <p className="c-muted" style={{ marginTop: 6 }}>Assignments you were invited to or accepted.</p>
      {mineItems.length === 0 ? <div className="c-empty" style={{ marginTop: 24 }}><b>No work yet</b>Accept an assignment from Find work and it appears here.</div> : (
        <div className="c-cols">
          {STAGES.map((s) => {
            const col = mineItems.filter((w) => w.a.status === s.key);
            return (
              <section key={s.key} className="c-col" aria-label={s.label}>
                <h4><span>{s.label}</span><span>{col.length}</span></h4>
                {col.map((w) => <AssignmentCard key={w.a.id} w={w} problems={problems} hasProfile={!!me} compact />)}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
