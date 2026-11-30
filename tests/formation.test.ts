import { describe, expect, it } from 'vitest';
import { entryAnchor, layout } from '../src/systems/FormationSystem';
import { FORMATIONS, FORMATION_LIST } from '../src/data/formations';
import { makeRng } from '../src/core/rng';
import { GAME_W } from '../src/config/gameConfig';

describe('编队布局与入场', () => {
  it('菱形 / 交错队形生成正确数量', () => {
    for (const shape of ['diamond', 'stagger'] as const) {
      const def = { ...FORMATIONS['scout-line5'], shape, count: 5 };
      expect(layout(def, makeRng(1))).toHaveLength(5);
    }
  });

  it('随机顶部入口落在画面宽度内，且每次位置不同', () => {
    const rng = makeRng(3);
    const xs = Array.from({ length: 12 }, () => entryAnchor('topRandom', rng).x);
    for (const x of xs) {
      expect(x).toBeGreaterThan(GAME_W * 0.15);
      expect(x).toBeLessThan(GAME_W * 0.85);
    }
    expect(new Set(xs.map((x) => Math.round(x))).size).toBeGreaterThan(1);
  });

  it('普通 top 编队也会在顶部左右随机入场', () => {
    const rng = makeRng(5);
    const xs = Array.from({ length: 12 }, () => entryAnchor('top', rng).x);
    for (const x of xs) {
      expect(x).toBeGreaterThan(GAME_W * 0.19);
      expect(x).toBeLessThan(GAME_W * 0.81);
    }
    const spread = Math.max(...xs) - Math.min(...xs);
    expect(spread).toBeGreaterThan(GAME_W * 0.3);
  });

  it('编队池包含多个入场方向', () => {
    const entries = new Set(FORMATION_LIST.map((f) => f.entry));
    expect(entries.has('topRandom')).toBe(true);
    expect(entries.has('left')).toBe(true);
    expect(entries.has('right')).toBe(true);
    expect(entries.has('topLeft')).toBe(true);
    expect(entries.has('topRight')).toBe(true);
  });
});
