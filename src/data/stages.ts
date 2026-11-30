import type { RunMode, SectionDef, StageDef } from '../types/game';
import { ENDLESS_WEIGHT_BASE, ENDLESS_WEIGHT_GROWTH, SECTIONS_PER_STAGE, SECTION_SPAWN_WINDOW_MS, TOTAL_STAGES } from '../config/gameConfig';
import { BOSS_ORDER } from './bosses';

const pool = (entries: [string, number][]) => entries.map(([formationId, weight]) => ({ formationId, weight }));

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: '近地轨道',
    sections: [
      { quota: 50, spawnDurationMs: SECTION_SPAWN_WINDOW_MS, formationPool: pool([['scout-line5', 3], ['scout-v3', 2], ['scout-column4', 2], ['shard-arc4', 2], ['weaver-fig3', 2], ['weaver-side3', 1]]) },
      { quota: 55, spawnDurationMs: SECTION_SPAWN_WINDOW_MS, formationPool: pool([['scout-line5', 3], ['scout-v3', 3], ['scout-column4', 2], ['shard-arc4', 2], ['weaver-fig3', 2], ['interceptor-diamond4', 1]]) },
      {
        quota: 60,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-line5', 3], ['scout-v3', 3], ['scout-column4', 2], ['shard-arc4', 2], ['weaver-fig3', 2], ['shard-cross5', 1]]),
        bossId: 'fortress',
      },
    ],
  },
  {
    id: 2,
    name: '碎石带',
    sections: [
      {
        quota: 110,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-line5', 3], ['scout-v3', 3], ['interceptor-arc4', 2], ['shard-arc4', 2], ['ufo-pair', 1], ['interceptor-diamond4', 2]]),
      },
      {
        quota: 120,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-line5', 2], ['interceptor-arc4', 3], ['scout-column4', 2], ['weaver-fig3', 2], ['ufo-pair', 1], ['weaver-side3', 2], ['shard-cross5', 2]]),
      },
      {
        quota: 130,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-v3', 2], ['interceptor-arc4', 3], ['interceptor-cross6', 1], ['weaver-fig3', 2], ['ufo-pair', 1], ['ufo-edge2', 1]]),
        bossId: 'cruiser',
      },
    ],
  },
  {
    id: 3,
    name: '母舰残骸',
    sections: [
      {
        quota: 230,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-line5', 2], ['interceptor-arc4', 2], ['ufo-pair', 2], ['sniper-pair', 1], ['darter-cross4', 1], ['sniper-corners2', 1]]),
      },
      {
        quota: 250,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['interceptor-arc4', 2], ['ufo-pair', 2], ['gunner-pair', 2], ['sniper-pair', 2], ['hauler-solo', 1], ['ufo-edge2', 2], ['shard-cross5', 2]]),
      },
      {
        quota: 270,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['interceptor-cross6', 1], ['ufo-loop3', 2], ['gunner-pair', 2], ['ufo-pair', 1], ['bomber-pair', 2], ['bomber-stagger2', 2]]),
        bossId: 'hive',
      },
    ],
  },
  {
    id: 4,
    name: '深空防线',
    sections: [
      {
        quota: 440,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['scout-v3', 2], ['ufo-pair', 2], ['gunner-pair', 2], ['diver-solo', 1], ['bomber-pair', 2], ['orbiter-loop2', 1], ['mortar-diamond3', 1], ['darter-cross4', 2]]),
      },
      {
        quota: 470,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['interceptor-arc4', 2], ['ufo-loop3', 2], ['gunner-trio', 1], ['diver-pair', 1], ['darter-trio', 2], ['mortar-pair', 1], ['bomber-stagger2', 2], ['sniper-corners2', 1]]),
      },
      {
        quota: 500,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['ufo-loop3', 2], ['gunner-trio', 2], ['diver-pair', 2], ['mixed-assault', 1], ['orbiter-loop2', 2], ['mortar-pair', 2], ['mortar-diamond3', 2], ['darter-cross4', 2]]),
        bossId: 'fortress',
      },
    ],
  },
  {
    id: 5,
    name: '母巢',
    sections: [
      {
        quota: 620,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['interceptor-cross6', 2], ['ufo-loop3', 2], ['gunner-trio', 2], ['diver-pair', 1], ['warden-pair', 2], ['darter-trio', 1], ['bomber-stagger2', 2], ['mortar-diamond3', 2]]),
      },
      {
        quota: 660,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['ufo-loop3', 2], ['gunner-trio', 2], ['mixed-assault', 2], ['mixed-sweep', 1], ['mortar-pair', 2], ['crusher-solo', 1], ['sniper-corners2', 2], ['darter-cross4', 2]]),
      },
      {
        quota: 700,
        spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
        formationPool: pool([['mixed-assault', 2], ['mixed-sweep', 2], ['gunner-trio', 2], ['diver-pair', 2], ['late-mixed', 2], ['warden-pair', 2], ['mortar-diamond3', 2], ['bomber-stagger2', 2]]),
        bossId: 'cruiser',
      },
    ],
  },
];

/** 无尽模式第 6 关起的编队池：沿用后期的混合编队，按段递进加压。 */
const ENDLESS_POOLS: ReturnType<typeof pool>[] = [
  pool([
    ['ufo-loop3', 3],
    ['gunner-trio', 3],
    ['mixed-assault', 1],
    ['diver-pair', 1],
    ['late-mixed', 2],
    ['mortar-pair', 1],
    ['mortar-diamond3', 2],
    ['bomber-stagger2', 2],
    ['darter-cross4', 2],
  ]),
  pool([
    ['gunner-trio', 3],
    ['mixed-assault', 3],
    ['mixed-sweep', 2],
    ['diver-pair', 2],
    ['late-mixed', 2],
    ['warden-pair', 2],
    ['crusher-solo', 1],
    ['sniper-corners2', 2],
    ['mortar-diamond3', 2],
    ['darter-cross4', 2],
  ]),
  pool([
    ['mixed-assault', 3],
    ['mixed-sweep', 3],
    ['gunner-trio', 2],
    ['diver-pair', 2],
    ['late-mixed', 3],
    ['mortar-pair', 2],
    ['crusher-solo', 1],
    ['bomber-stagger2', 3],
    ['mortar-diamond3', 3],
    ['darter-cross4', 2],
    ['sniper-corners2', 2],
  ]),
];

function endlessStageDef(stage: number): StageDef {
  const extra = stage - TOTAL_STAGES;
  const sections: SectionDef[] = [];
  for (let i = 0; i < SECTIONS_PER_STAGE; i += 1) {
    sections.push({
      quota: Math.round(ENDLESS_WEIGHT_BASE * Math.pow(ENDLESS_WEIGHT_GROWTH, extra)) + i * 10,
      spawnDurationMs: SECTION_SPAWN_WINDOW_MS,
      formationPool: ENDLESS_POOLS[i] ?? ENDLESS_POOLS[ENDLESS_POOLS.length - 1],
      bossId: i === SECTIONS_PER_STAGE - 1 ? BOSS_ORDER[(stage - 1) % BOSS_ORDER.length] : undefined,
    });
  }
  return { id: stage, name: `深渊 ${stage}`, sections };
}

/**
 * 普通模式在 5 关封顶；无尽模式从第 6 关起按曲线生成新关卡（Boss 每关底都出现）。
 */
export function stageAt(index: number, mode: RunMode = 'normal'): StageDef {
  const stage = Math.max(1, Math.floor(index));
  if (mode === 'endless' && stage > STAGES.length) return endlessStageDef(stage);
  return STAGES[Math.min(stage, STAGES.length) - 1];
}
