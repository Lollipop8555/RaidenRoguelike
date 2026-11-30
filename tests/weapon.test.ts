import { describe, expect, it } from 'vitest';
import { AIM_CLASS, WEAPON_IDS, WEAPONS } from '../src/data/weapons';
import { solveAngles } from '../src/systems/AimSystem';
import { computeStats } from '../src/core/Stats';
import { WeaponSystem } from '../src/systems/WeaponSystem';
import { createRun } from '../src/core/RunState';
import { SHIPS } from '../src/data/ships';

const stats = computeStats(
  { maxHp: 5, moveSpeed: 320, pickupRange: 60, critChance: 0.05, critMult: 1.5, recyclePct: 0.25 },
  [],
);

describe('武器阵容', () => {
  it('至少 11 种且都有合法瞄准方式', () => {
    expect(WEAPON_IDS.length).toBeGreaterThanOrEqual(11);
    expect(new Set(WEAPON_IDS).size).toBe(WEAPON_IDS.length);
    for (const id of WEAPON_IDS) {
      const def = WEAPONS[id];
      expect(def, `武器缺失: ${id}`).toBeTruthy();
      expect(def.damage).toBeGreaterThan(0);
      expect(def.cooldownMs).toBeGreaterThan(0);
      expect(AIM_CLASS[id]).toBe(def.aim);
    }
  });

  it('环射均匀铺满一圈', () => {
    const angles = solveAngles(
      { aim: 'radial', projectiles: 8, spreadDeg: 0, multiShot: false, range: 400, phase: 0 },
      0,
      0,
      [],
      stats,
    );
    expect(angles).toHaveLength(8);
    for (let i = 1; i < angles.length; i += 1) {
      expect(angles[i] - angles[i - 1]).toBeCloseTo((Math.PI * 2) / 8);
    }
  });

  it('螺旋会随相位左右摆动', () => {
    const spec = { aim: 'sweep' as const, projectiles: 1, spreadDeg: 0, multiShot: false, range: 500 };
    const a = solveAngles({ ...spec, phase: 0 }, 0, 0, [], stats)[0];
    const b = solveAngles({ ...spec, phase: Math.PI / 2 }, 0, 0, [], stats)[0];
    expect(a).not.toBeCloseTo(b);
  });

  it('损坏的武器停止开火；护盾武器只提供环绕护盾', () => {
    const run = createRun('dart', 1);
    run.weapons = [
      { id: 'vulcan', tier: 1 },
      { id: 'aegis', tier: 2 },
    ];
    const system = new WeaponSystem(SHIPS.dart);
    system.sync(run);
    const ctx = { px: 100, py: 100, targets: [], stats, pierceBonus: 0, stageIndex: 1 };

    const textures: string[] = [];
    system.update(1000, ctx, (req) => textures.push(req.texture));
    const activeShots = textures.length;
    expect(activeShots).toBeGreaterThan(0);
    expect(textures.every((t) => t === 'bullet-player')).toBe(true);
    expect(system.getShieldPods(100, 100)).toHaveLength(2);

    system.setBroken([true, false]);
    textures.length = 0;
    system.update(1000, ctx, (req) => textures.push(req.texture));
    expect(textures.length).toBeLessThan(activeShots);
  });
});
