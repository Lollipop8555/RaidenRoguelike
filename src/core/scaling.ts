import type { RunMode } from '../types/game';
import { BOSS_HP_GROWTH, ENDLESS_BOSS_GROWTH, ENDLESS_MOB_GROWTH, TOTAL_STAGES } from '../config/gameConfig';

/**
 * 难度轴：普通模式沿用原曲线，无尽模式在第 5 关之后按配置的增长率继续外推。
 * 杂兵维持原成长（保留割草手感），Boss 用更高的独立成长，避免中期装备直接秒 Boss。
 */

/** 敌机血量倍率。 */
export function mobHpMul(stage: number, mode: RunMode): number {
  if (mode !== 'endless' || stage <= TOTAL_STAGES) return 1 + 0.35 * (stage - 1);
  const base = 1 + 0.35 * (TOTAL_STAGES - 1);
  return base * Math.pow(ENDLESS_MOB_GROWTH, stage - TOTAL_STAGES);
}

/** Boss 血量倍率与是否进入「最终形态」（全弹幕池）。 */
export function bossScale(stage: number, mode: RunMode): { mul: number; finalForm: boolean } {
  if (mode !== 'endless' || stage <= TOTAL_STAGES) {
    const finalForm = stage === TOTAL_STAGES;
    return { mul: Math.pow(BOSS_HP_GROWTH, stage - 1) * (finalForm ? 1.2 : 1), finalForm };
  }
  const base = Math.pow(BOSS_HP_GROWTH, TOTAL_STAGES - 1) * 1.2;
  return {
    mul: base * Math.pow(ENDLESS_BOSS_GROWTH, stage - TOTAL_STAGES),
    finalForm: stage % TOTAL_STAGES === 0,
  };
}
