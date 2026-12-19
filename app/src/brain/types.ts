export type Way = 'Give information' | 'Bring it closer' | 'Connect people' | 'Cut the cost' | 'Make it easy';
export type Mode = 'community' | 'business';

export interface Problem {
  title: string;
  body?: string;
  category?: string;
  area?: string;
}

export interface ProblemModel {
  mode: Mode;
  way: Way;
  label: string;
  who: string;
}

export interface Kit {
  who: string;
  cope: string;
  idea: { title: string; how: string };
  name: string;
  price: number;
  cost: number;
  say: string;
  needs: string[];
  week: string[];
  earn: string;
  risk: string;
  fallback?: boolean;
}

export type MissionKind =
  | 'auto' | 'share' | 'share2' | 'rethink' | 'talk' | 'talk2' | 'pivot' | 'verdict'
  | 'test' | 'test2' | 'build' | 'idea' | 'name' | 'ask10' | 'need' | 'try' | 'fixfirst' | 'price' | 'sell' | 'sell2'
  | 'earn' | 'fix' | 'grow';
