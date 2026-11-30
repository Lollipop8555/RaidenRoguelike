import { describe, expect, it } from 'vitest';
import { ENEMIES, ENEMY_IDS } from '../src/data/enemies';
import { SHIP_ORDER } from '../src/data/ships';
import { BOSS_ORDER } from '../src/data/bosses';
import { ATTACKS } from '../src/data/attacks';
import { PATHS } from '../src/data/paths';
import { FORMATION_LIST } from '../src/data/formations';

describe('敌机阵容', () => {
  it('数量多于战机与 Boss，且 id 不重复', () => {
    expect(ENEMY_IDS.length).toBeGreaterThan(SHIP_ORDER.length);
    expect(ENEMY_IDS.length).toBeGreaterThan(BOSS_ORDER.length);
    expect(new Set(ENEMY_IDS).size).toBe(ENEMY_IDS.length);
  });

  it('每种敌机都有合法路径/攻击，并至少出现在一个编队里', () => {
    const used = new Set(FORMATION_LIST.flatMap((f) => f.enemyWeights.map((w) => w.enemyId)));
    for (const id of ENEMY_IDS) {
      const def = ENEMIES[id];
      expect(def, `敌机缺失: ${id}`).toBeTruthy();
      expect(PATHS[def.pathId], `路径缺失: ${id} → ${def.pathId}`).toBeTruthy();
      if (def.attackId) expect(ATTACKS[def.attackId], `攻击缺失: ${id} → ${def.attackId}`).toBeTruthy();
      expect(used.has(id), `敌机没有出场编队: ${id}`).toBe(true);
    }
  });
});
