import { CRATE } from '../config/gameConfig';
import type { CrateKind, EffectiveStats } from '../types/game';
import type { Rng } from '../core/rng';
import { CRATES } from '../data/crates';

export function crateDropChance(stats: EffectiveStats): number {
  return Math.min(0.5, CRATE.baseChance * (1 + stats.luck / 100 + stats.crateChancePct));
}

/**
 * 抽箱子类型；luck 每 50 点把一次 supply 上移一档（supply → upgrade → weapon），
 * 永不提升到 cursed。
 */
export function rollCrateKind(rng: Rng, luck = 0): CrateKind {
  let kind = rng.weighted(CRATES.map((c) => ({ item: c.kind, weight: c.weight }))) ?? 'supply';
  const steps = Math.min(2, Math.floor(Math.max(0, luck) / 50));
  for (let i = 0; i < steps; i += 1) {
    if (kind === 'supply') kind = 'upgrade';
    else if (kind === 'upgrade') kind = 'weapon';
  }
  return kind;
}

export function supplyCoins(rng: Rng, rewardMul: number): number {
  return Math.round(rng.range(8, 16) * rewardMul);
}
