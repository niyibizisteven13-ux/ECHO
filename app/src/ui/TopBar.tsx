'use client';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

/**
 * The top bar of every inner screen: Back on the left, a short title. Back returns to where the person came from,
 * or to `home` when the screen was opened straight from a link.
 */
export function TopBar({ title, home = '/', children }: { title?: string; home?: string; children?: React.ReactNode }) {
  const r = useRouter();
  const back = () => (window.history.length > 1 ? r.back() : r.push(home));
  return (
    <header className="t-bar">
      <button type="button" className="t-back" aria-label="Back" onClick={back}><Icon name="back" size={24} /></button>
      {title && <h1 className="t-title">{title}</h1>}
      <span className="t-end">{children}</span>
    </header>
  );
}

/** An empty screen: one icon in a ring, a short line, one way on. */
export function Empty({ icon, title, text, children }: { icon: React.ComponentProps<typeof Icon>['name']; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="s-empty y-empty">
      <span className="y-ring" aria-hidden="true"><Icon name={icon} size={36} /></span>
      <b>{title}</b>
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}
