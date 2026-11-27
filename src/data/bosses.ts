import type { BossDef, BossId } from '../types/game';

export const BOSSES: Record<BossId, BossDef> = {
  fortress: {
    id: 'fortress',
    name: '堡垒型 · 铁壁',
    hp: 1800,
    w: 220,
    h: 150,
    enterPathId: 'hover',
    color: 0xff8f6b,
    phases: [
      { hpPct: 1, script: [{ atMs: 0, attackId: 'b-ring' }, { atMs: 1600, attackId: 'b-aimed' }, { atMs: 3000, attackId: 'b-spread' }] },
      { hpPct: 0.65, script: [{ atMs: 0, attackId: 'b-aimed' }, { atMs: 800, attackId: 'b-aimed' }, { atMs: 2400, attackId: 'b-ring' }] },
      { hpPct: 0.3, script: [{ atMs: 0, attackId: 'b-ring' }, { atMs: 1400, attackId: 'b-burst' }, { atMs: 3000, attackId: 'b-aimed' }] },
    ],
  },
  cruiser: {
    id: 'cruiser',
    name: '巡洋型 · 游隼',
    hp: 1800,
    w: 260,
    h: 120,
    enterPathId: 'hover',
    color: 0x6bc8ff,
    phases: [
      { hpPct: 1, script: [{ atMs: 0, attackId: 'b-spread' }, { atMs: 1800, attackId: 'b-laser' }] },
      { hpPct: 0.6, script: [{ atMs: 0, attackId: 'b-burst' }, { atMs: 1200, attackId: 'b-spread' }, { atMs: 2800, attackId: 'b-laser' }] },
      { hpPct: 0.28, script: [{ atMs: 0, attackId: 'b-laser' }, { atMs: 1200, attackId: 'b-ring' }, { atMs: 3200, attackId: 'b-burst' }] },
    ],
  },
  hive: {
    id: 'hive',
    name: '蜂巢型 · 增殖',
    hp: 1800,
    w: 200,
    h: 200,
    enterPathId: 'hover',
    color: 0xb8ff9e,
    phases: [
      { hpPct: 1, script: [{ atMs: 0, attackId: 'b-ring' }, { atMs: 2000, attackId: 'b-burst' }] },
      { hpPct: 0.62, script: [{ atMs: 0, attackId: 'b-spread' }, { atMs: 1000, attackId: 'b-ring' }, { atMs: 3000, attackId: 'b-aimed' }] },
      { hpPct: 0.3, script: [{ atMs: 0, attackId: 'b-ring' }, { atMs: 900, attackId: 'b-burst' }, { atMs: 2200, attackId: 'b-spread' }] },
    ],
  },
};

export const BOSS_ORDER: BossId[] = ['fortress', 'cruiser', 'hive'];
