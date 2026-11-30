import { describe, expect, it } from 'vitest';
import { BOSSES, BOSS_ORDER } from '../src/data/bosses';
import { ATTACKS } from '../src/data/attacks';
import { fireAttack } from '../src/systems/AttackSystem';

describe('Boss 阵容', () => {
  it('原型数量与阶段脚本合法', () => {
    expect(BOSS_ORDER.length).toBeGreaterThanOrEqual(7);
    expect(new Set(BOSS_ORDER).size).toBe(BOSS_ORDER.length);
    for (const id of BOSS_ORDER) {
      const boss = BOSSES[id];
      expect(boss, `Boss 缺失: ${id}`).toBeTruthy();
      expect(boss.phases.length).toBe(3);
      for (const phase of boss.phases) {
        const times = phase.script.map((s) => s.atMs);
        expect([...times].sort((a, b) => a - b)).toEqual(times);
        for (const step of phase.script) expect(ATTACKS[step.attackId], `攻击缺失: ${id} → ${step.attackId}`).toBeTruthy();
      }
      const patterns = new Set(boss.phases.flatMap((p) => p.script.map((s) => s.attackId)));
      expect(patterns.size, `Boss 弹幕组合过于单一: ${id}`).toBeGreaterThanOrEqual(3);
    }
  });

  it('新原型有独立悬停轨迹', () => {
    for (const id of ['bastion', 'scythe', 'monolith', 'reactor'] as const) {
      const motion = BOSSES[id].motion;
      expect(motion, `缺少悬停轨迹: ${id}`).toBeTruthy();
      expect(motion!.amp).toBeGreaterThan(0);
      expect(motion!.speed).toBeGreaterThan(0);
    }
  });
});

describe('弹幕墙', () => {
  it('横向等距铺开、竖直下压', () => {
    const def = ATTACKS['b-wall'];
    const shots = fireAttack(def, 360, 330, 360, 1100, 0);
    expect(shots).toHaveLength(def.count);
    const half = (def.width ?? 0) / 2;
    expect(shots[0].x).toBeCloseTo(360 - half);
    expect(shots[shots.length - 1].x).toBeCloseTo(360 + half);
    for (let i = 0; i < shots.length; i += 1) {
      expect(shots[i].angle).toBeCloseTo(Math.PI / 2);
      if (i > 0) expect(shots[i].x).toBeGreaterThan(shots[i - 1].x);
    }
  });
});
