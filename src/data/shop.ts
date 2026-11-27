import type { Rarity } from '../types/game';

export const RARITY_WEIGHTS: Record<'early' | 'mid' | 'late', Record<Rarity, number>> = {
  early: { common: 65, rare: 30, epic: 5 },
  mid: { common: 45, rare: 38, epic: 17 },
  late: { common: 30, rare: 40, epic: 30 },
};

/** 段序号 1..15 → 稀有度权重。 */
export function rarityWeightsOf(sectionIndex: number): Record<Rarity, number> {
  if (sectionIndex <= 5) return RARITY_WEIGHTS.early;
  if (sectionIndex <= 10) return RARITY_WEIGHTS.mid;
  return RARITY_WEIGHTS.late;
}

/** 段序号 → 可出现的最高武器阶数。 */
export function tierCapOf(sectionIndex: number): number {
  if (sectionIndex <= 1) return 1;
  if (sectionIndex <= 3) return 2;
  if (sectionIndex <= 7) return 3;
  return 4;
}

/** 武器类型权重：段序号越靠后，越容易出现高阶。 */
export function tierWeightsOf(sectionIndex: number): { tier: number; weight: number }[] {
  const cap = tierCapOf(sectionIndex);
  const table =
    sectionIndex <= 5
      ? [90, 10, 0, 0]
      : sectionIndex <= 10
        ? [70, 25, 5, 0]
        : [55, 30, 13, 2];
  const out: { tier: number; weight: number }[] = [];
  for (let t = 1; t <= cap; t += 1) {
    const w = table[t - 1] ?? 0;
    if (w > 0) out.push({ tier: t, weight: w });
  }
  return out;
}

export const SLOT_TYPE = { weapon: 0.35, item: 0.65 } as const;
export const WEAPON_SUBPOOL = { sameId: 0.2, sameAim: 0.15, all: 0.65 } as const;
