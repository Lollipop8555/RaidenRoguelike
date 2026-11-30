import type { RunMode } from '../types/game';
import { ENDLESS_REWARD_STEP } from '../config/gameConfig';

/**
 * 收益倍率表（收益轴，独立于难度轴）。
 * 手填 15 项，改这里只会影响金币与分数，不影响刷怪、HP、弹幕。
 * 无尽模式段 15 之后按固定斜率继续外推，斜率见 ENDLESS_REWARD_STEP。
 */
export const REWARD_MUL: readonly number[] = [
  1.0, 1.15, 1.3, 1.45, 1.6, 1.75, 1.9, 2.05, 2.2, 2.35, 2.5, 2.65, 2.8, 2.95, 3.1,
];

export function sectionIndexOf(stage: number, section: number): number {
  return (stage - 1) * 3 + section;
}

export function rewardMulOf(stage: number, section: number, mode: RunMode = 'normal'): number {
  const idx = sectionIndexOf(stage, section) - 1;
  if (idx < 0) return REWARD_MUL[0];
  if (idx < REWARD_MUL.length) return REWARD_MUL[idx];
  if (mode !== 'endless') return REWARD_MUL[REWARD_MUL.length - 1];
  return REWARD_MUL[REWARD_MUL.length - 1] + ENDLESS_REWARD_STEP * (idx - (REWARD_MUL.length - 1));
}
