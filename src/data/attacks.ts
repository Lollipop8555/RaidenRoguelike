import type { AttackDef } from '../types/game';

const defs: AttackDef[] = [
  {
    id: 'aimed-slow',
    kind: 'aimed',
    damage: 1,
    speed: 200,
    count: 1,
    spreadDeg: 0,
    cdMs: 1800,
  },
  {
    id: 'ufo-spread',
    kind: 'spread',
    damage: 1,
    speed: 180,
    count: 3,
    spreadDeg: 40,
    cdMs: 2200,
  },
  {
    id: 'b-ring',
    kind: 'ring',
    damage: 1,
    speed: 170,
    count: 14,
    spreadDeg: 360,
    cdMs: 2600,
    rotStepDeg: 9,
  },
  {
    id: 'b-aimed',
    kind: 'aimed',
    damage: 1,
    speed: 260,
    count: 1,
    spreadDeg: 0,
    cdMs: 1100,
  },
  {
    id: 'b-spread',
    kind: 'spread',
    damage: 1,
    speed: 210,
    count: 5,
    spreadDeg: 50,
    cdMs: 2000,
  },
  {
    id: 'b-burst',
    kind: 'burst',
    damage: 1,
    speed: 240,
    count: 4,
    spreadDeg: 8,
    cdMs: 2400,
  },
  {
    id: 'b-laser',
    kind: 'laser',
    damage: 2,
    speed: 0,
    count: 1,
    spreadDeg: 0,
    cdMs: 3200,
  },
];

export const ATTACKS: Record<string, AttackDef> = Object.fromEntries(defs.map((a) => [a.id, a]));
export const ATTACK_LIST: readonly AttackDef[] = defs;
