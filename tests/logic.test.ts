import { describe, expect, it, vi } from 'vitest';
import { computeStats } from '../src/core/Stats';
import { manualMerge, tryMerge } from '../src/core/merge';
import { makeRng } from '../src/core/rng';
import { motionOf } from '../src/systems/PathSystem';
import { buySlot, priceOf, rerollCost, rerollShop, rollShop, sellPriceOf } from '../src/systems/ShopSystem';
import { rollCrateKind } from '../src/systems/CrateSystem';
import type { CrateKind } from '../src/types/game';
import { validateData } from '../src/data';
import { REWARD_MUL } from '../src/data/rewards';
import { SHIP_ORDER, SHIPS } from '../src/data/ships';
import { addItem, createRun } from '../src/core/RunState';
import { DEFAULT_SAVE, clearRunSave, loadRunSave, normalizeRunSave, normalizeSave, writeRunSave } from '../src/core/save';
import { crateDropChance } from '../src/systems/CrateSystem';
import type { WeaponInstance } from '../src/types/game';

const base = { maxHp: 5, moveSpeed: 320, pickupRange: 60, critChance: 0.05, critMult: 1.5, recyclePct: 0.25 };

describe('数据自检', () => {
  it('全部数据表通过校验', () => {
    expect(validateData()).toEqual([]);
  });

  it('收益倍率表长度为 15 且单调不减', () => {
    expect(REWARD_MUL.length).toBe(15);
    for (let i = 1; i < REWARD_MUL.length; i += 1) {
      expect(REWARD_MUL[i]).toBeGreaterThanOrEqual(REWARD_MUL[i - 1]);
    }
  });
});

describe('定价 / 刷新 / 回收', () => {
  it('价格与土豆兄弟同构', () => {
    expect(priceOf(24, 1)).toBe(27);
    expect(priceOf(24, 15)).toBe(75);
    expect(priceOf(18, 5)).toBe(32);
  });

  it('刷新价随段与次数增长', () => {
    expect([0, 1, 2].map((n) => rerollCost(5, n))).toEqual([5, 7, 9]);
    expect([0, 1, 2].map((n) => rerollCost(15, n))).toEqual([17, 23, 29]);
  });

  it('武器回收 25% / 回收站 60%', () => {
    expect(sellPriceOf(41, 0.25)).toBe(10);
    expect(sellPriceOf(41, 0.6)).toBe(24);
    expect(sellPriceOf(1, 0.25)).toBe(1);
  });
});

describe('武器合成', () => {
  const t1 = (id: WeaponInstance['id']): WeaponInstance => ({ id, tier: 1 });

  it('有空槽时同名不合并，直接多一把', () => {
    const res = tryMerge([t1('vulcan')], t1('vulcan'));
    expect(res.added).toBe(true);
    expect(res.merged).toBe(false);
    expect(res.weapons).toHaveLength(2);
    expect(res.weapons.every((w) => w.tier === 1)).toBe(true);
  });

  it('满 6 槽时同名合成升阶，槽位仍为 6', () => {
    const list: WeaponInstance[] = [
      t1('vulcan'),
      t1('vulcan'),
      t1('spread'),
      t1('laser'),
      t1('homing'),
      t1('orbit'),
    ];
    const res = tryMerge(list, t1('vulcan'));
    expect(res.added).toBe(true);
    expect(res.merged).toBe(true);
    expect(res.weapons).toHaveLength(6);
    expect(res.weapons.filter((w) => w.id === 'vulcan' && w.tier === 2)).toHaveLength(1);
  });

  it('满 6 槽且无同名时拒绝', () => {
    const list: WeaponInstance[] = [
      t1('vulcan'),
      t1('spread'),
      t1('laser'),
      t1('homing'),
      t1('orbit'),
      { id: 'vulcan', tier: 2 },
    ];
    const res = tryMerge(list, { id: 'spread', tier: 2 });
    expect(res.added).toBe(false);
    expect(res.weapons).toHaveLength(6);
  });

  it('4 阶封顶后无法再合成', () => {
    const list: WeaponInstance[] = [
      { id: 'vulcan', tier: 4 },
      { id: 'vulcan', tier: 4 },
      t1('spread'),
      t1('laser'),
      t1('homing'),
      t1('orbit'),
    ];
    const res = tryMerge(list, { id: 'vulcan', tier: 4 });
    expect(res.added).toBe(false);
  });
});

describe('属性叠算', () => {
  it('百分比加算', () => {
    const mods = Array.from({ length: 4 }, () => ({ damagePct: 0.15 }));
    const s = computeStats(base, [...mods, { attackSpeedPct: 0.5 }]);
    expect(s.damagePct).toBeCloseTo(0.6, 6);
    expect(s.attackSpeedPct).toBeCloseTo(0.5, 6);
  });

  it('攻速上限 200%', () => {
    const s = computeStats(base, [{ attackSpeedPct: 9 }]);
    expect(s.attackSpeedPct).toBe(2);
  });

  it('最大生命按整数收口', () => {
    const s = computeStats(base, [{ maxHp: 3.4 }]);
    expect(s.maxHp).toBe(8);
  });
});

describe('路径函数', () => {
  it('straight 从出生点到离场', () => {
    const a = motionOf('straight', { drop: 1300, durationMs: 6000 }, 0);
    const b = motionOf('straight', { drop: 1300, durationMs: 6000 }, 1);
    expect(a.x).toBe(0);
    expect(a.y).toBe(0);
    expect(b.y).toBe(1300);
  });

  it('所有路径在 t=0..1 内不产生 NaN', () => {
    for (const id of ['straight', 'sine', 'arc-left', 'crossing', 'loop', 'hover', 'dive', 'figure8']) {
      for (let i = 0; i <= 20; i += 1) {
        const m = motionOf(id, undefined, i / 20);
        expect(Number.isFinite(m.x)).toBe(true);
        expect(Number.isFinite(m.y)).toBe(true);
      }
    }
  });
});

describe('商店', () => {
  const rng = makeRng(12345);

  it('同种子抽取结果一致', () => {
    const runA = createRun('dart', 1);
    const runB = createRun('dart', 1);
    const a = rollShop(runA, makeRng(999), 1);
    const b = rollShop(runB, makeRng(999), 1);
    expect(a.slots.map((s) => s.id)).toEqual(b.slots.map((s) => s.id));
  });

  it('段 1 固定 2 武器 + 2 道具', () => {
    const run = createRun('dart', 1);
    const shop = rollShop(run, rng, 1);
    expect(shop.slots.filter((s) => s.kind === 'weapon')).toHaveLength(2);
  });

  it('金币不足拒绝购买且不扣费', () => {
    const run = createRun('dart', 1);
    run.coins = 0;
    run.shop = rollShop(run, rng, 1);
    const res = buySlot(run, 0);
    expect(res).toBe('coins');
    expect(run.coins).toBe(0);
    expect(run.weapons).toHaveLength(0);
  });

  it('购买武器后进入槽位并扣费', () => {
    const run = createRun('dart', 1);
    run.coins = 999;
    run.shop = rollShop(run, rng, 1);
    const weaponIndex = run.shop.slots.findIndex((s) => s.kind === 'weapon');
    const price = run.shop.slots[weaponIndex].price;
    expect(buySlot(run, weaponIndex)).toBe('ok');
    expect(run.weapons).toHaveLength(1);
    expect(run.coins).toBe(999 - price);
  });
});


describe('道具箱品质（luck）', () => {
  const supplyRng = {
    next: () => 0,
    int: () => 0,
    pick: (arr: unknown[]) => arr[0],
    weighted: () => 'supply' as CrateKind,
    chance: () => true,
    range: (a: number) => a,
  };

  it('每 50 点 luck 上移一档，且不进诅咒箱', () => {
    expect(rollCrateKind(supplyRng as never, 0)).toBe('supply');
    expect(rollCrateKind(supplyRng as never, 50)).toBe('upgrade');
    expect(rollCrateKind(supplyRng as never, 150)).toBe('weapon');
    expect(rollCrateKind(supplyRng as never, 500)).toBe('weapon');
  });
});

describe('刷新不重复', () => {
  it('刷新后不会出现刷新前的商品', () => {
    const run = createRun('dart', 1);
    run.coins = 999;
    run.shop = rollShop(run, makeRng(21), 1);
    const before = run.shop.slots.filter((s) => !s.locked).map((s) => `${s.kind}:${s.id}:${s.tier}`);
    expect(rerollShop(run, makeRng(22), 1)).toBe(true);
    const after = (run.shop?.slots ?? []).map((s) => `${s.kind}:${s.id}:${s.tier}`);
    for (const key of after) expect(before).not.toContain(key);
  });

  it('买空 4 格后刷新免费', () => {
    const run = createRun('dart', 1);
    run.coins = 0;
    run.shop = rollShop(run, makeRng(31), 1);
    for (const slot of run.shop.slots) slot.sold = true;
    expect(rerollShop(run, makeRng(32), 1)).toBe(true);
    expect(run.coins).toBe(0);
    expect(run.shop?.rerolls).toBe(1);
  });
});


describe('存档健壮性', () => {
  it('空值 / 损坏 / 旧版本都回退默认值', () => {
    expect(normalizeSave(null)).toEqual(DEFAULT_SAVE);
    expect(normalizeSave('oops')).toEqual(DEFAULT_SAVE);
    expect(normalizeSave({ version: 0, bestScore: 999 })).toEqual(DEFAULT_SAVE);
    expect(normalizeSave({ version: 1, bestScore: 'x', totalRuns: 3 }).bestScore).toBe(0);
  });

  it('音效开关能正确读回', () => {
    expect(normalizeSave({ version: 1, settings: { sound: false } }).settings.sound).toBe(false);
    expect(normalizeSave({ version: 1, settings: {} }).settings.sound).toBe(true);
  });
});

describe('局内商店存档', () => {
  const makePayload = () => {
    const run = createRun('dart', 12345);
    run.stageIndex = 2;
    run.sectionIndex = 3;
    run.hp = 3;
    run.maxHp = 6;
    run.coins = 900;
    run.score = 4321;
    run.kills = 17;
    run.items['plating'] = 2;
    run.weapons = [{ id: 'vulcan', tier: 2 }];
    run.shop = rollShop(run, makeRng(7), 6);
    return { version: 1, savedAt: 1, run };
  };

  it('商店进度可完整往返，已购商品保持已售', () => {
    const payload = makePayload();
    const price = payload.run.shop!.slots[0].price;
    expect(buySlot(payload.run, 0)).toBe('ok');

    const restored = normalizeRunSave(payload);
    expect(restored).not.toBeNull();
    if (!restored) return;
    expect(restored.stageIndex).toBe(2);
    expect(restored.sectionIndex).toBe(3);
    expect(restored.hp).toBe(3);
    expect(restored.score).toBe(4321);
    expect(restored.kills).toBe(17);
    expect(restored.coins).toBe(900 - price);
    expect(restored.shop?.slots[0].sold).toBe(true);
    expect(restored.shop?.slots[0].price).toBe(price);
    expect(restored.items['plating']).toBe(2);
    expect(restored.weapons[0]).toEqual({ id: 'vulcan', tier: 2 });
    expect(restored.weapons.length).toBe(payload.run.weapons.length);
  });

  it('没有商店状态 / 越界 / 死亡 / 未知机体一律视为无存档', () => {
    const reject = (patch: (p: ReturnType<typeof makePayload>) => void) => {
      const payload = makePayload();
      patch(payload);
      return normalizeRunSave(payload);
    };

    expect(reject((p) => void (p.run.shop = null))).toBeNull();
    expect(reject((p) => void (p.run.stageIndex = 0))).toBeNull();
    expect(reject((p) => void (p.run.stageIndex = 6))).toBeNull();
    expect(reject((p) => void (p.run.sectionIndex = 4))).toBeNull();
    expect(reject((p) => void (p.run.hp = 0))).toBeNull();
    expect(reject((p) => void (p.run.shipId = 'ghost' as never))).toBeNull();
    expect(normalizeRunSave({ ...makePayload(), version: 2 })).toBeNull();
    expect(normalizeRunSave(null)).toBeNull();
  });

  it('脏字段被裁剪：未知道具、超阶武器、空槽补位', () => {
    const payload = makePayload();
    payload.run.items['not-an-item'] = 5;
    payload.run.items['plating'] = 99;
    payload.run.weapons = [
      { id: 'vulcan', tier: 99 },
      { id: 'nope' as never, tier: 1 },
    ];
    payload.run.shop!.slots[0] = { kind: 'weapon', id: 'nope' as never, tier: 1, price: 10, sold: false, locked: false };
    payload.run.shop!.slots.pop();
    payload.run.shop!.slots[1].locked = true;

    const restored = normalizeRunSave(payload);
    expect(restored).not.toBeNull();
    if (!restored) return;
    expect(restored.items['not-an-item']).toBeUndefined();
    expect(restored.items['plating']).toBe(3);
    expect(restored.weapons).toEqual([{ id: 'vulcan', tier: 4 }]);
    expect(restored.shop?.slots).toHaveLength(4);
    expect(restored.shop?.slots.some((s) => s.locked)).toBe(true);
  });
});

describe('局内进度读写', () => {
  const stubStorage = () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
  };

  it('只有停在商店时才落盘，清除后读不到', () => {
    stubStorage();
    try {
      const run = createRun('dart', 999);
      run.stageIndex = 3;
      run.sectionIndex = 2;
      run.shop = rollShop(run, makeRng(3), 8);

      writeRunSave(run);
      expect(loadRunSave()?.run.stageIndex).toBe(3);
      expect(loadRunSave()?.run.shop?.slots).toHaveLength(4);

      run.shop = null;
      writeRunSave(run);
      expect(loadRunSave()?.run.stageIndex).toBe(3);

      clearRunSave();
      expect(loadRunSave()).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('道具叠层上限', () => {
  it('超过 maxStacks 不再增加', () => {
    const run = createRun('dart', 1);
    const first = addItem(run, 'plating', 10);
    expect(first).toBe(3);
    expect(run.items['plating']).toBe(3);
    const again = addItem(run, 'plating', 1);
    expect(again).toBe(3);
  });
});

describe('道具箱出现率', () => {
  it('随 luck 单调递增且封顶', () => {
    const mk = (luck: number) => computeStats(base, [{ luck }]);
    const a = crateDropChance(mk(0));
    const b = crateDropChance(mk(50));
    const c = crateDropChance(mk(200));
    expect(a).toBeCloseTo(0.03, 6);
    expect(b).toBeGreaterThan(a);
    expect(c).toBeGreaterThan(b);
    expect(c).toBeLessThanOrEqual(0.5);
  });
});


describe('手动合并', () => {
  const t1 = (id: WeaponInstance['id']): WeaponInstance => ({ id, tier: 1 });

  it('同名同阶可以手动合并并腾出槽位', () => {
    const list = [t1('vulcan'), t1('spread'), t1('vulcan')];
    const res = manualMerge(list, 0);
    expect(res).not.toBeNull();
    expect(res!.weapons).toHaveLength(2);
    expect(res!.tier).toBe(2);
    expect(res!.weapons.some((w) => w.id === 'vulcan' && w.tier === 2)).toBe(true);
  });

  it('没有同名同阶时不可合并', () => {
    expect(manualMerge([t1('vulcan'), t1('spread')], 0)).toBeNull();
  });

  it('4 阶不可再合并', () => {
    const list: WeaponInstance[] = [
      { id: 'vulcan', tier: 4 },
      { id: 'vulcan', tier: 4 },
    ];
    expect(manualMerge(list, 0)).toBeNull();
  });
});


describe('机体表', () => {
  it('共 12 台且 id 唯一', () => {
    expect(SHIP_ORDER).toHaveLength(12);
    expect(new Set(SHIP_ORDER).size).toBe(12);
    for (const id of SHIP_ORDER) expect(SHIPS[id]).toBeTruthy();
  });

  it('数值落在设计区间内', () => {
    for (const id of SHIP_ORDER) {
      const s = SHIPS[id];
      expect(s.maxHp).toBeGreaterThanOrEqual(4);
      expect(s.maxHp).toBeLessThanOrEqual(9);
      expect(s.moveSpeed).toBeGreaterThanOrEqual(260);
      expect(s.moveSpeed).toBeLessThanOrEqual(380);
      expect(s.mainWeapon.damage).toBeGreaterThan(0);
      expect(s.mainWeapon.cooldownMs).toBeGreaterThan(0);
    }
  });

  it('没有同时拥有最高 HP、最高 DPS、最高移速的机体', () => {
    const dps = (id: (typeof SHIP_ORDER)[number]) => {
      const w = SHIPS[id].mainWeapon;
      return (w.damage * w.count) / (w.cooldownMs / 1000);
    };
    const maxHp = Math.max(...SHIP_ORDER.map((id) => SHIPS[id].maxHp));
    const maxDps = Math.max(...SHIP_ORDER.map(dps));
    const maxSpd = Math.max(...SHIP_ORDER.map((id) => SHIPS[id].moveSpeed));
    for (const id of SHIP_ORDER) {
      const s = SHIPS[id];
      const strong = [s.maxHp === maxHp, Math.abs(dps(id) - maxDps) < 0.01, s.moveSpeed === maxSpd].filter(Boolean).length;
      expect(strong).toBeLessThanOrEqual(1);
    }
  });
});


describe('机体三维平衡', () => {
  const hit = (spread: number): number =>
    spread <= 10 ? 1 : spread <= 20 ? 0.8 : spread <= 30 ? 0.7 : spread <= 45 ? 0.55 : 0.35;

  const rate = (id: (typeof SHIP_ORDER)[number]) => {
    const s = SHIPS[id];
    const w = s.mainWeapon;
    let a = (w.damage * w.count * hit(w.spreadDeg) * (1 + 0.15 * w.pierce)) / (w.cooldownMs / 1000);
    a *= 1 + (s.statMods.attackSpeedPct ?? 0) + (s.statMods.damagePct ?? 0);
    a *= 1 + (s.statMods.critChance ?? 0) * ((s.statMods.critMult ?? 0) + 0.5);
    const h = s.maxHp * (s.invulnMs / 1000);
    const v = s.moveSpeed * (1 + (s.statMods.moveSpeedPct ?? 0));
    return { a, h, v };
  };

  it('不存在被全面支配的机体（Pareto 最优集）', () => {
    const stats = SHIP_ORDER.map((id) => ({ id, ...rate(id) }));
    for (const x of stats) {
      for (const y of stats) {
        if (x.id === y.id) continue;
        const ge = x.a >= y.a - 1e-9 && x.h >= y.h - 1e-9 && x.v >= y.v - 1e-9;
        const gt = x.a > y.a + 1e-9 || x.h > y.h + 1e-9 || x.v > y.v + 1e-9;
        expect(ge && gt).toBe(false);
      }
    }
  });

  it('有效攻击差距不超过 2.2 倍', () => {
    const vals = SHIP_ORDER.map((id) => rate(id).a);
    expect(Math.max(...vals) / Math.min(...vals)).toBeLessThanOrEqual(2.2);
  });
});
