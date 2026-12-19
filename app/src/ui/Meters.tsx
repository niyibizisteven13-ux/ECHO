import { ladder, nextRung } from '@/evidence/score';
import type { Evidence, SolutionEvidence } from '@/evidence/types';
import { Icon } from './Icon';

/** The three separate assessments. A popular post is not evidence, so each has its own bar. */
export function Meters({ conf, biz, sol }: { conf: number; biz: number; sol: number }) {
  const row = (cls: string, label: string, v: number) => (
    <div className={'e-m ' + cls} role="group" aria-label={`${label} ${v} out of 100`}>
      <span>{label}</span><i><b style={{ width: v + '%' }} /></i><em>{v}</em>
    </div>
  );
  return <div className="e-meters">{row('', 'Problem confidence', conf)}{row('b', 'Business potential', biz)}{row('s', 'Solution evidence', sol)}</div>;
}

export function Ladder({ e, s }: { e: Evidence; s: SolutionEvidence }) {
  const l = ladder(e, s), n = nextRung(e, s);
  return (
    <ol className="e-lad">
      {l.map((r) => (
        <li key={r.key} className={r.done ? 'done' : n?.key === r.key ? 'next' : ''}>
          <span className="d">{r.done && <Icon name="check" size={14} />}</span>{r.label}
        </li>
      ))}
    </ol>
  );
}
