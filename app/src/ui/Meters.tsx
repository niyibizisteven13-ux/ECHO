import { ladder, nextRung } from '@/evidence/score';
import type { Evidence, SolutionEvidence } from '@/evidence/types';
import { Icon, type IconName } from './Icon';

/** The three separate assessments. A popular post is not evidence, so each has its own bar. */
export function Meters({ conf, biz, sol }: { conf: number; biz: number; sol: number }) {
  const row = (cls: string, icon: IconName, label: string, full: string, v: number) => (
    <div className={'e-m ' + cls} role="img" aria-label={`${full}: ${v} out of 100`}>
      <span aria-hidden="true"><Icon name={icon} size={16} />{label}</span><i aria-hidden="true"><b style={{ width: v + '%' }} /></i><em aria-hidden="true">{v}</em>
    </div>
  );
  return <div className="e-meters">{row('', 'target', 'Real', 'Problem confidence', conf)}{row('b', 'money', 'Would pay', 'Business potential', biz)}{row('s', 'check', 'Fix works', 'Solution evidence', sol)}</div>;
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
