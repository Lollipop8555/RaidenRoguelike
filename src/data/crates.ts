import type { CrateDef } from '../types/game';

export const CRATES: CrateDef[] = [
  { kind: 'supply', weight: 60 },
  { kind: 'upgrade', weight: 25 },
  { kind: 'weapon', weight: 12 },
  { kind: 'cursed', weight: 3 },
];
