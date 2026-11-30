import type { ItemDef, Rarity, RunState, ShopSlot, ShopState, WeaponId } from '../types/game';
import { ITEM_LIST, ITEMS } from '../data/items';
import { AIM_CLASS, WEAPONS, WEAPON_IDS } from '../data/weapons';
import { rarityWeightsOf, tierCapOf, tierWeightsOf, SLOT_TYPE, WEAPON_SUBPOOL } from '../data/shop';
import { tryMerge } from '../core/merge';
import type { Rng } from '../core/rng';
import { ITEM_STACK_PRICE_GROWTH, PRICE_GROWTH_PER_SECTION, SHOP_PRICE_SCALE, SHOP_SLOTS, SELL_RATIO } from '../config/gameConfig';

export type BuyResult = 'ok' | 'sold' | 'coins' | 'no-slot' | 'maxed' | 'invalid';

/**
 * 商店价格 = 基础价 × 每段复利 + 段序号。
 * 价格随段序号上行，和敌机数量/血量的增长一起抬：
 * 前期接近原始低价，后期逐步变贵，避免「前期买不起 / 后期钱花不完」。
 */
export function priceOf(base: number, k: number, shopMul = 1): number {
  const inflated = base * Math.pow(PRICE_GROWTH_PER_SECTION, k) + k;
  return Math.max(1, Math.floor(inflated * shopMul * SHOP_PRICE_SCALE));
}

export function rerollCost(k: number, rerolls: number): number {
  const inc = Math.max(Math.floor(0.6 * k), 1);
  return Math.floor(1.2 * k) + inc * (rerolls + 1);
}

/**
 * 道具下一层的实际价格：已有层数越多越贵。
 * 这样后期金币会被持续消耗，同时避免「同一件便宜属性无限叠」。
 */
export function itemPriceOf(def: ItemDef, run: RunState, k: number): number {
  const owned = run.items[def.id] ?? 0;
  const stackMul = 1 + ITEM_STACK_PRICE_GROWTH * owned;
  return Math.max(1, Math.floor(priceOf(def.price, k) * stackMul));
}

export function sellPriceOf(price: number, recyclePct: number): number {
  return Math.max(1, Math.floor(price * recyclePct));
}

export function weaponPriceOf(id: WeaponId, tier: number, k: number): number {
  const base = WEAPONS[id].basePrice * Math.pow(1.7, tier - 1);
  return priceOf(base, k);
}

interface Exclude {
  items: Set<string>;
  weapons: Set<string>;
}

function pickWeapon(run: RunState, rng: Rng, k: number, ex: Exclude): { id: WeaponId; tier: number } | null {
  const cap = tierCapOf(k);
  const ownedIds = new Set(run.weapons.map((w) => w.id));
  const aims = new Set(run.weapons.map((w) => AIM_CLASS[w.id]));

  let source: 'sameId' | 'sameAim' | 'all' = 'all';
  const roll = rng.next();
  if (roll < WEAPON_SUBPOOL.sameId && ownedIds.size > 0) source = 'sameId';
  else if (roll < WEAPON_SUBPOOL.sameId + WEAPON_SUBPOOL.sameAim && aims.size > 0) source = 'sameAim';

  let ids = WEAPON_IDS.filter((id) => {
    if (source === 'sameId') return ownedIds.has(id);
    if (source === 'sameAim') return aims.has(AIM_CLASS[id]);
    return true;
  });
  if (ids.length === 0) ids = WEAPON_IDS.slice();

  const tierPick = rng.weighted(tierWeightsOf(k).map((t) => ({ item: t.tier, weight: t.weight })));
  const tier = Math.min(cap, tierPick ?? 1);

  ids = ids.filter((id) => !ex.weapons.has(`${id}:${tier}`));
  if (ids.length === 0) return null;

  const id = rng.pick(ids);
  ex.weapons.add(`${id}:${tier}`);
  return { id, tier };
}

function pickItem(run: RunState, rng: Rng, k: number, ex: Exclude): ItemDef | null {
  const weights = rarityWeightsOf(k);
  const rarity =
    rng.weighted([
      { item: 'common' as Rarity, weight: weights.common },
      { item: 'rare' as Rarity, weight: weights.rare },
      { item: 'epic' as Rarity, weight: weights.epic },
    ]) ?? 'common';

  const usable = (it: ItemDef) => (run.items[it.id] ?? 0) < it.maxStacks && !ex.items.has(it.id);
  let pool = ITEM_LIST.filter((it) => it.rarity === rarity && usable(it));
  if (pool.length === 0) pool = ITEM_LIST.filter(usable);
  if (pool.length === 0) return null;

  const def = rng.pick(pool);
  ex.items.add(def.id);
  return def;
}

export function rollShop(
  run: RunState,
  rng: Rng,
  k: number,
  exclude?: Partial<Exclude>,
): ShopState {
  const ex: Exclude = {
    items: new Set(exclude?.items ?? []),
    weapons: new Set(exclude?.weapons ?? []),
  };

  const kinds: ('weapon' | 'item')[] = [];
  if (k <= 2) {
    kinds.push('weapon', 'weapon', 'item', 'item');
  } else {
    for (let i = 0; i < SHOP_SLOTS; i += 1) {
      kinds.push(rng.chance(SLOT_TYPE.weapon) ? 'weapon' : 'item');
    }
    if (k <= 5 && !kinds.includes('weapon')) {
      kinds[rng.int(SHOP_SLOTS)] = 'weapon';
    }
  }

  const slots: ShopSlot[] = [];
  for (const kind of kinds) {
    if (kind === 'weapon') {
      const w = pickWeapon(run, rng, k, ex);
      if (w) {
        slots.push({
          kind: 'weapon',
          id: w.id,
          tier: w.tier,
          price: weaponPriceOf(w.id, w.tier, k),
          sold: false,
          locked: false,
        });
        continue;
      }
    }
    const it = pickItem(run, rng, k, ex);
    if (it) {
      slots.push({
        kind: 'item',
        id: it.id,
        tier: 1,
        price: itemPriceOf(it, run, k),
        sold: false,
        locked: false,
      });
    } else {
      slots.push({ kind: 'item', id: 'plating', tier: 1, price: itemPriceOf(ITEMS['plating'], run, k), sold: true, locked: false });
    }
  }

  while (slots.length < SHOP_SLOTS) {
    slots.push({ kind: 'item', id: 'plating', tier: 1, price: itemPriceOf(ITEMS['plating'], run, k), sold: true, locked: false });
  }

  return { slots, rerolls: 0 };
}

export function rerollShop(run: RunState, rng: Rng, k: number): boolean {
  const shop = run.shop;
  if (!shop) return false;

  const allSold = shop.slots.every((s) => s.sold);
  const cost = allSold ? 0 : rerollCost(k, shop.rerolls);
  if (run.coins < cost) return false;

  const ex: Exclude = { items: new Set(), weapons: new Set() };
  // 刷新出来的商品不能与本次刷新掉的相同（锁定槽也要排除，避免出现在别的格子里）
  for (const s of shop.slots) {
    if (s.kind === 'item') ex.items.add(s.id);
    else ex.weapons.add(`${s.id}:${s.tier}`);
  }

  run.coins -= cost;
  const fresh = rollShop(run, rng, k, ex);
  fresh.rerolls = shop.rerolls + 1;

  for (let i = 0; i < fresh.slots.length; i += 1) {
    const old = shop.slots[i];
    // 锁只保护「还没买」的商品；已售格子由本次刷新正常替换
    if (old?.locked && !old.sold) fresh.slots[i] = old;
  }

  run.shop = fresh;
  return true;
}

export function toggleLock(run: RunState, index: number): boolean {
  const shop = run.shop;
  if (!shop) return false;
  const slot = shop.slots[index];
  if (!slot || slot.sold) return false;
  slot.locked = !slot.locked;
  return true;
}

export function buySlot(run: RunState, index: number): BuyResult {
  const shop = run.shop;
  if (!shop) return 'invalid';
  const slot = shop.slots[index];
  if (!slot || slot.sold) return 'sold';
  if (run.coins < slot.price) return 'coins';

  if (slot.kind === 'weapon') {
    const merged = tryMerge(run.weapons, { id: slot.id as WeaponId, tier: slot.tier });
    if (!merged.added) return 'no-slot';
    run.coins -= slot.price;
    run.weapons = merged.weapons;
    run.statsDirty = true;
    slot.sold = true;
    slot.locked = false;
    return 'ok';
  }

  const def = ITEMS[slot.id];
  if (!def) return 'invalid';
  const cur = run.items[slot.id] ?? 0;
  if (cur >= def.maxStacks) return 'maxed';

  run.coins -= slot.price;
  run.items[slot.id] = cur + 1;
  run.statsDirty = true;
  slot.sold = true;
  slot.locked = false;
  return 'ok';
}

export function sellWeapon(run: RunState, index: number, k: number, recyclePct: number): number {
  const w = run.weapons[index];
  if (!w) return 0;
  const price = weaponPriceOf(w.id, w.tier, k);
  const refund = sellPriceOf(price, recyclePct ?? SELL_RATIO);
  run.weapons.splice(index, 1);
  run.coins += refund;
  run.statsDirty = true;
  return refund;
}
