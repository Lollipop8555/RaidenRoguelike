import { describe, expect, it } from 'vitest';
import { StageSystem } from '../src/systems/StageSystem';
import { stageAt } from '../src/data/stages';
import { makeRng } from '../src/core/rng';
import { MAX_ALIVE, SECTION_CLEANUP_MS } from '../src/config/gameConfig';
import { FORMATIONS } from '../src/data/formations';

function section(stage: number, idx: number) {
  return stageAt(stage).sections[idx - 1];
}

describe('关卡配额', () => {
  it('配额必然耗尽且不超发太多', () => {
    const def = section(1, 1);
    const sys = new StageSystem(def, makeRng(7));
    let spawns = 0;
    for (let i = 0; i < 2000; i += 1) {
      const ev = sys.update(100, 0);
      if (ev?.kind === 'spawn') spawns += 1;
      if (sys.quota === 0) break;
    }
    expect(sys.quota).toBe(0);
    expect(spawns).toBeGreaterThan(0);
    const minCost = Math.min(...def.formationPool.map((p) => FORMATIONS[p.formationId].weight));
    expect(spawns).toBeLessThanOrEqual(Math.ceil(def.quota / minCost) + 2);
  });

  it('同屏满员时不再刷怪', () => {
    const sys = new StageSystem(section(1, 1), makeRng(3));
    let spawns = 0;
    for (let i = 0; i < 200; i += 1) {
      const ev = sys.update(100, MAX_ALIVE);
      if (ev?.kind === 'spawn') spawns += 1;
    }
    expect(spawns).toBe(0);
    expect(sys.quota).toBe(section(1, 1).quota);
  });

  it('清空后正常结束', () => {
    const def = section(1, 1);
    const sys = new StageSystem(def, makeRng(11));
    let ended = false;
    for (let i = 0; i < 3000 && !ended; i += 1) {
      const ev = sys.update(100, 0);
      if (ev?.kind === 'end') {
        ended = true;
        expect(ev.escaped).toBe(0);
      }
    }
    expect(ended).toBe(true);
  });

  it('清不完时 20s 兜底结束', () => {
    const sys = new StageSystem(section(1, 1), makeRng(5));
    let ev = null as ReturnType<StageSystem['update']> | null;
    for (let i = 0; i < 400; i += 1) {
      const e = sys.update(100, 0);
      if (sys.quota === 0) break;
      ev = e;
    }
    expect(sys.quota).toBe(0);
    let result = null as ReturnType<StageSystem['update']> | null;
    for (let t = 0; t <= SECTION_CLEANUP_MS + 500; t += 100) {
      const e = sys.update(100, 4);
      if (e?.kind === 'end') {
        result = e;
        break;
      }
    }
    expect(result?.kind).toBe('end');
    if (result && result.kind === 'end') expect(result.escaped).toBe(4);
    expect(ev).not.toBeUndefined();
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
    const after = sys.update(100, 0);
    expect(after).toBeNull();
    expect(sys.bossDefeated().kind).toBe('end');
  });
});
