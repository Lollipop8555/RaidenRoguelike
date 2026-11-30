import { describe, expect, it } from 'vitest';
import { StageSystem, type StageEvent } from '../src/systems/StageSystem';
import { stageAt } from '../src/data/stages';
import { makeRng } from '../src/core/rng';
import { MAX_ALIVE, SECTION_CLEANUP_MS } from '../src/config/gameConfig';

function section(stage: number, idx: number) {
  return stageAt(stage).sections[idx - 1];
}

function spawned(ev: StageEvent | null): number {
  if (!ev) return 0;
  if (ev.kind === 'spawn') return 1;
  if (ev.kind === 'spawnWave') return ev.formations.length;
  return 0;
}

describe('权重驱动的刷怪', () => {
  it('总权重越高，同样时长内出怪越多', () => {
    const base = section(1, 1);
    const run = (quota: number) => {
      const sys = new StageSystem({ ...base, quota }, makeRng(3));
      let count = 0;
      for (let t = 0; t < base.spawnDurationMs; t += 100) count += spawned(sys.update(100, 0));
      return count;
    };
    const low = run(30);
    const high = run(120);
    expect(low).toBeGreaterThan(0);
    expect(high).toBeGreaterThan(low);
  });

  it('未满员时刷完权重才结算', () => {
    const base = section(1, 1);
    const sys = new StageSystem({ ...base, quota: 60 }, makeRng(7));
    for (let t = 0; t < base.spawnDurationMs + 10000 && sys.phase === 'spawn'; t += 100) sys.update(100, 0);
    expect(sys.quota).toBe(0);
    expect(sys.phase).not.toBe('spawn');
    expect(sys.progress).toBe(1);
  });

  it('同屏打满时保留权重，解封后继续刷，战斗时间被拉长', () => {
    const base = section(1, 1);
    const sys = new StageSystem(base, makeRng(5));
    for (let i = 0; i < 300; i += 1) sys.update(100, MAX_ALIVE);
    expect(sys.phase).toBe('spawn');
    expect(sys.quota).toBe(base.quota);

    let t = 0;
    while (sys.phase === 'spawn' && t < 60000) {
      sys.update(100, 0);
      t += 100;
    }
    expect(sys.quota).toBe(0);
    expect(sys.elapsedMs).toBeGreaterThan(base.spawnDurationMs);
  });

  it('同屏满员时不再刷怪', () => {
    const sys = new StageSystem(section(1, 1), makeRng(3));
    let count = 0;
    for (let i = 0; i < 200; i += 1) count += spawned(sys.update(100, MAX_ALIVE));
    expect(count).toBe(0);
    expect(sys.quota).toBe(section(1, 1).quota);
  });

  it('刷怪阶段结束且场上清空后正常收尾', () => {
    const sys = new StageSystem(section(1, 1), makeRng(11));
    let ended = false;
    for (let i = 0; i < 400 && !ended; i += 1) {
      const ev = sys.update(100, 0);
      if (ev?.kind === 'end') ended = true;
    }
    expect(ended).toBe(true);
  });

  it('清不完时 20s 兜底结束', () => {
    const sys = new StageSystem(section(1, 1), makeRng(5));
    for (let i = 0; i < 300; i += 1) sys.update(100, 4);
    expect(sys.phase).toBe('cleanup');

    let result: StageEvent | null = null;
    for (let t = 0; t <= SECTION_CLEANUP_MS + 500; t += 100) {
      const ev = sys.update(100, 4);
      if (ev?.kind === 'end') {
        result = ev;
        break;
      }
    }
    expect(result?.kind).toBe('end');
    if (result && result.kind === 'end') expect(result.escaped).toBe(4);
  });

  it('Boss 段只召唤一次', () => {
    const sys = new StageSystem(section(1, 3), makeRng(9));
    let bossCount = 0;
    for (let i = 0; i < 4000; i += 1) {
      const ev = sys.update(100, 0);
      if (ev?.kind === 'boss') bossCount += 1;
      if (sys.phase === 'boss') break;
    }
    expect(bossCount).toBe(1);
    expect(sys.update(100, 0)).toBeNull();
    expect(sys.bossDefeated().kind).toBe('end');
  });
});

describe('后期密度', () => {
  it('第 5 关总权重更高、参考窗口更短', () => {
    const s1 = stageAt(1).sections[0];
    const s5 = stageAt(5).sections[2];
    expect(s5.quota).toBeGreaterThan(s1.quota * 4);
    expect(s5.spawnDurationMs).toBeLessThanOrEqual(s1.spawnDurationMs);
  });

  it('无尽模式总权重随关卡提升，时长不变', () => {
    const s6 = stageAt(6, 'endless').sections[0];
    const s20 = stageAt(20, 'endless').sections[0];
    expect(s20.quota).toBeGreaterThan(s6.quota);
    expect(s20.spawnDurationMs).toBe(s6.spawnDurationMs);
  });
});
