import type { WeaponInstance } from '../types/game';

export const MAX_WEAPON_SLOTS = 6;
export const MAX_WEAPON_TIER = 4;

export interface MergeResult {
  weapons: WeaponInstance[];
  added: boolean;
  merged: boolean;
  tier: number;
}

/**
 * 商店购买 / 宝箱发放时调用。
 * 规则：同 id 同阶 ×2 → 合成升阶（可连锁）；满 6 槽且无法合成 → 拒绝。
 */
/**
 * 购买 / 宝箱发放时的武器入包规则（对齐土豆兄弟）：
 * - 还有空槽：直接放入，同名也不合并（可以靠多把提高容错）。
 * - 6 槽已满：只能通过「同 id 同阶」合成升阶腾出位置；找不到可合成的则拒绝。
 */
export function tryMerge(weapons: readonly WeaponInstance[], incoming: WeaponInstance): MergeResult {
  const list = weapons.map((w) => ({ ...w }));
  let cur: WeaponInstance = { ...incoming, tier: Math.min(MAX_WEAPON_TIER, incoming.tier) };

  if (list.length < MAX_WEAPON_SLOTS) {
    list.push(cur);
    return { weapons: list, added: true, merged: false, tier: cur.tier };
  }

  let merged = false;
  for (;;) {
    const idx = list.findIndex((w) => w.id === cur.id && w.tier === cur.tier);
    if (idx < 0 || cur.tier >= MAX_WEAPON_TIER) break;
    list.splice(idx, 1);
    cur = { id: cur.id, tier: cur.tier + 1 };
    merged = true;
    if (list.length < MAX_WEAPON_SLOTS) break;
  }

  if (merged && list.length < MAX_WEAPON_SLOTS) {
    list.push(cur);
    return { weapons: list, added: true, merged: true, tier: cur.tier };
  }
  return { weapons: list, added: false, merged: false, tier: cur.tier };
}

/**
 * 手动合并：把指定武器与另一把「同 id 同阶」合并，腾出 1 个槽位。
 * 失败（没有同名同阶 / 已到 4 阶）返回 null。
 */
export function manualMerge(
  weapons: readonly WeaponInstance[],
  index: number,
): { weapons: WeaponInstance[]; tier: number } | null {
  const target = weapons[index];
  if (!target || target.tier >= MAX_WEAPON_TIER) return null;

  let other = -1;
  for (let i = 0; i < weapons.length; i += 1) {
    const w = weapons[i];
    if (i !== index && w.id === target.id && w.tier === target.tier) {
      other = i;
      break;
    }
  }
  if (other < 0) return null;

  const list = weapons.filter((_, i) => i !== index && i !== other);
  const tier = target.tier + 1;
  list.push({ id: target.id, tier });
  return { weapons: list, tier };
}

export function tierDamageMul(tier: number): number {
  return Math.pow(1.6, Math.max(0, tier - 1));
}

export function tierCooldownMul(tier: number): number {
  return Math.pow(0.9, Math.max(0, tier - 1));
}
