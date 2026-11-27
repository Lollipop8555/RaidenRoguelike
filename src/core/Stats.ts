import type { EffectiveStats, StatMod } from '../types/game';

export interface BaseStats {
  maxHp: number;
  moveSpeed: number;
  pickupRange: number;
  critChance: number;
  critMult: number;
  recyclePct: number;
}

export const ZERO_MODS: readonly StatMod[] = [];

export function flattenMods(mods: readonly StatMod[]): StatMod {
  const out: StatMod = {};
  for (const m of mods) {
    for (const key of Object.keys(m) as (keyof StatMod)[]) {
      const v = m[key];
      if (typeof v !== 'number') continue;
      out[key] = (out[key] ?? 0) + v;
    }
  }
  return out;
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));

export function computeStats(base: BaseStats, mods: readonly StatMod[]): EffectiveStats {
  const f = flattenMods(mods);
  const maxHp = Math.max(1, Math.round(base.maxHp + (f.maxHp ?? 0)));
  const moveSpeed = Math.max(120, base.moveSpeed * (1 + clamp(f.moveSpeedPct ?? 0, -0.6, 1)));
  const damagePct = clamp(f.damagePct ?? 0, -0.8, 5);
  const attackSpeedPct = clamp(f.attackSpeedPct ?? 0, -0.5, 2);
  const projectileCount = Math.max(0, Math.round(f.projectileCount ?? 0));
  const pickupRange = Math.max(30, base.pickupRange + (f.pickupRange ?? 0));
  const critChance = clamp(base.critChance + (f.critChance ?? 0), 0, 1);
  const critMult = Math.max(1, base.critMult + (f.critMult ?? 0));
  const luck = Math.max(0, f.luck ?? 0);
  const coinGainPct = clamp(f.coinGainPct ?? 0, 0, 3);
  const crateChancePct = clamp(f.crateChancePct ?? 0, 0, 3);
  const recyclePct = clamp(base.recyclePct + (f.recyclePct ?? 0), 0, 1);

  return {
    maxHp,
    moveSpeed,
    damagePct,
    attackSpeedPct,
    projectileCount,
    pickupRange,
    critChance,
    critMult,
    luck,
    coinGainPct,
    crateChancePct,
    recyclePct,
  };
}

export function cooldownOf(baseCooldownMs: number, stats: EffectiveStats): number {
  return Math.max(40, baseCooldownMs / (1 + stats.attackSpeedPct));
}

export function damageOf(baseDamage: number, stats: EffectiveStats): number {
  return baseDamage * (1 + stats.damagePct);
}
