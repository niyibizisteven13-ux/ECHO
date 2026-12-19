import type { ReactNode } from 'react';

const P = (d: string) => <path d={d} />;
const PATHS: Record<string, ReactNode> = {
  home: P('M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z'),
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
  bolt: P('M13 2 4 14h7l-1 8 9-12h-7z'),
  users: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14c2.8 0 5 2.2 5 5" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8" /></>,
  plus: P('M12 5v14M5 12h14'),
  check: P('m5 12.5 4.5 4.5L19 7.5'),
  shield: <><path d="M12 3 4 6v6c0 4.5 3.2 8 8 9 4.8-1 8-4.5 8-9V6z" /><path d="m9 12 2.2 2.2L15.5 10" /></>,
  metoo: <><circle cx="9" cy="12" r="5" /><circle cx="15" cy="12" r="5" /></>,
  evidence: P('M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6'),
  pin: <><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  bookmark: P('M6 3h12v18l-6-4-6 4z'),
  chev: P('m9 6 6 6-6 6'),
  back: P('m15 6-6 6 6 6'),
  close: P('M6 6l12 12M18 6 6 18'),
  bell: P('M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 21h4'),
  flag: P('M5 21V4h11l-2 4 2 4H5'),
  spark: P('m12 3 2 6 6 2-6 2-2 6-2-6-6-2 6-2z'),
  chat: P('M4 5h16v11H9l-5 4z'),
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  link: P('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'),
  stop: <><circle cx="12" cy="12" r="9" /><path d="M8 8l8 8" /></>,
  money: <><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /></>,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, fill = false }: { name: IconName; size?: number; fill?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
