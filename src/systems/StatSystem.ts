import type { EffectiveStats, RunState, StatMod } from '../types/game';
import { SHIPS } from '../data/ships';
import { computeStats, type BaseStats } from '../core/Stats';
import { itemMods } from '../core/RunState';

/** 动态效果：按当前状态改写属性，必须是纯函数。 */
export function dynamicMods(run: RunState): StatMod[] {
  const out: StatMod[] = [];
  const berserk = run.items['berserker'] ?? 0;
  if (berserk > 0 && run.hp <= 2) out.push({ damagePct: 0.8 });
  return out;
}

/** 受击额外伤害（过载核心）。 */
export function damageTakenBonus(run: RunState): number {
  return (run.items['overclock'] ?? 0) > 0 ? 1 : 0;
}

/** 敌弹速度系数（时间缓滞）。 */
export function enemyBulletSpeedFactor(run: RunState): number {
  const n = run.items['time-dilation'] ?? 0;
  return n > 0 && run.hp <= 1 ? 0.6 : 1;
}

const BASE: Omit<BaseStats, 'maxHp' | 'moveSpeed'> = {
  pickupRange: 60,
  critChance: 0.05,
  critMult: 1.5,
  recyclePct: 0.25,
};

export function effectiveStats(run: RunState): EffectiveStats {
  const ship = SHIPS[run.shipId];
  const mods: StatMod[] = [ship.statMods, ...itemMods(run), ...dynamicMods(run)];
  const stats = computeStats({ ...BASE, maxHp: ship.maxHp, moveSpeed: ship.moveSpeed }, mods);

  if (stats.maxHp !== run.maxHp) {
    const delta = stats.maxHp - run.maxHp;
    run.maxHp = stats.maxHp;
    if (delta > 0) run.hp += delta;
    run.hp = Math.max(1, Math.min(run.maxHp, run.hp));
  }

  return stats;
}
