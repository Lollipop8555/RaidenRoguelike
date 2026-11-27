import type { StageDef } from '../types/game';

const pool = (entries: [string, number][]) => entries.map(([formationId, weight]) => ({ formationId, weight }));

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: '近地轨道',
    sections: [
      { quota: 28, spawnIntervalMs: 2600, formationPool: pool([['scout-line5', 4], ['scout-v3', 3], ['scout-column4', 3]]) },
      { quota: 30, spawnIntervalMs: 2600, formationPool: pool([['scout-line5', 4], ['scout-v3', 3], ['scout-column4', 2]]) },
      {
        quota: 32,
        spawnIntervalMs: 2500,
        formationPool: pool([['scout-line5', 3], ['scout-v3', 3], ['scout-column4', 2]]),
        bossId: 'fortress',
      },
    ],
  },
  {
    id: 2,
    name: '碎石带',
    sections: [
      {
        quota: 34,
        spawnIntervalMs: 2600,
        formationPool: pool([['scout-line5', 3], ['scout-v3', 3], ['interceptor-arc4', 2]]),
      },
      {
        quota: 36,
        spawnIntervalMs: 2500,
        formationPool: pool([['scout-line5', 2], ['interceptor-arc4', 3], ['scout-column4', 2]]),
      },
      {
        quota: 38,
        spawnIntervalMs: 2500,
        formationPool: pool([['scout-v3', 2], ['interceptor-arc4', 3], ['interceptor-cross6', 1]]),
        bossId: 'cruiser',
      },
    ],
  },
  {
    id: 3,
    name: '母舰残骸',
    sections: [
      {
        quota: 40,
        spawnIntervalMs: 2500,
        formationPool: pool([['scout-line5', 2], ['interceptor-arc4', 2], ['ufo-pair', 2]]),
      },
      {
        quota: 42,
        spawnIntervalMs: 2400,
        formationPool: pool([['interceptor-arc4', 2], ['ufo-pair', 2], ['gunner-pair', 2]]),
      },
      {
        quota: 44,
        spawnIntervalMs: 2400,
        formationPool: pool([['interceptor-cross6', 1], ['ufo-loop3', 2], ['gunner-pair', 2], ['ufo-pair', 1]]),
        bossId: 'hive',
      },
    ],
  },
  {
    id: 4,
    name: '深空防线',
    sections: [
      {
        quota: 46,
        spawnIntervalMs: 2400,
        formationPool: pool([['scout-v3', 2], ['ufo-pair', 2], ['gunner-pair', 2], ['diver-solo', 1]]),
      },
      {
        quota: 48,
        spawnIntervalMs: 2300,
        formationPool: pool([['interceptor-arc4', 2], ['ufo-loop3', 2], ['gunner-trio', 1], ['diver-pair', 1]]),
      },
      {
        quota: 50,
        spawnIntervalMs: 2300,
        formationPool: pool([['ufo-loop3', 2], ['gunner-trio', 2], ['diver-pair', 2], ['mixed-assault', 1]]),
        bossId: 'fortress',
      },
    ],
  },
  {
    id: 5,
    name: '母巢',
    sections: [
      {
        quota: 52,
        spawnIntervalMs: 2300,
        formationPool: pool([['interceptor-cross6', 2], ['ufo-loop3', 2], ['gunner-trio', 2], ['diver-pair', 1]]),
      },
      {
        quota: 54,
        spawnIntervalMs: 2200,
        formationPool: pool([['ufo-loop3', 2], ['gunner-trio', 2], ['mixed-assault', 2], ['mixed-sweep', 1]]),
      },
      {
        quota: 56,
        spawnIntervalMs: 2200,
        formationPool: pool([['mixed-assault', 2], ['mixed-sweep', 2], ['gunner-trio', 2], ['diver-pair', 2]]),
        bossId: 'cruiser',
      },
    ],
  },
];

export function stageAt(index: number): StageDef {
  return STAGES[Math.min(Math.max(1, index), STAGES.length) - 1];
}
