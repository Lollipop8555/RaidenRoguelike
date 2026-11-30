import type { RunMode } from '../types/game';
import { ENDLESS_REWARD_STEP } from '../config/gameConfig';

/**
 * 收益倍率表（收益轴，独立于难度轴）。
 * 现在保持 1.0：金币增长完全来自「更多敌机 / 更高配额」，而不是额外乘倍率。
 * 这样后期不会出现金币指数膨胀；无尽模式段 15 之后仍按 ENDLESS_REWARD_STEP 外推。
 */
export const REWARD_MUL: readonly number[] = [
  1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0, 1.0,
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
