import type { PathParams } from '../types/game';

export interface PathDef {
  id: string;
  kind: 'straight' | 'sine' | 'arc' | 'loop' | 'hover' | 'dive' | 'crossing' | 'figure8';
  params: PathParams;
}

export const PATHS: Record<string, PathDef> = {
  straight: { id: 'straight', kind: 'straight', params: { drop: 1360, durationMs: 6000 } },
  sine: { id: 'sine', kind: 'sine', params: { drop: 1060, amp: 120, freq: 1.4, durationMs: 6200 } },
  'arc-left': { id: 'arc-left', kind: 'arc', params: { drop: 920, curve: 260, dir: -1, durationMs: 4200 } },
  crossing: { id: 'crossing', kind: 'crossing', params: { drop: 240, sweep: 900, dir: 1, durationMs: 3800 } },
  loop: { id: 'loop', kind: 'loop', params: { drop: 900, radius: 120, turns: 1, durationMs: 7000 } },
  hover: { id: 'hover', kind: 'hover', params: { targetY: 300, holdMs: 14000, durationMs: 17000 } },
  dive: { id: 'dive', kind: 'dive', params: { targetY: 190, holdMs: 600, durationMs: 4800 } },
  figure8: { id: 'figure8', kind: 'figure8', params: { drop: 860, amp: 150, freq: 1, durationMs: 7200 } },
};

export const PATH_LIST: readonly PathDef[] = Object.values(PATHS);
