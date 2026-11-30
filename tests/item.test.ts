import { describe, expect, it } from 'vitest';
import { createRun } from '../src/core/RunState';
import {
  createEffectState,
  onBulletHit,
  onEnemyKilled,
  onPlayerHit,
  onSectionEnd,
  onSectionStart,
  tickEffects,
  type HookApi,
} from '../src/systems/ItemEffects';

function makeApi() {
  const calls = { area: [] as number[], byId: [] as number[], heal: 0, coins: 0, crate: 0 };
  const api: HookApi = {
    playerPos: () => ({ x: 100, y: 100 }),
    enemies: () => [{ id: 7, x: 100, y: 60, hp: 50 }],
    damageArea: (_x, _y, _r, damage) => {
      calls.area.push(damage);
    },
    damageById: (_id, damage) => {
      calls.byId.push(damage);
    },
    heal: (n) => {
      calls.heal += n;
    },
    addCoins: (n) => {
      calls.coins += n;
    },
    spawnSplit: () => {},
    spawnDrone: () => {},
    pullEnemies: () => {},
    guaranteeCrate: () => {
      calls.crate += 1;
    },
    roll: () => 0,
  };
  return { api, calls };
}

describe('新增道具机制', () => {
  it('冲击引信命中触发范围爆炸', () => {
    const run = createRun('dart');
    run.items['impact-fuse'] = 2;
    const { api, calls } = makeApi();
    onBulletHit(run, { x: 10, y: 20, damage: 5, crit: false }, api, createEffectState());
    expect(calls.area).toContain(8);
  });

  it('汲血弹击杀回血且受冷却限制', () => {
    const run = createRun('dart');
    run.items['leech-rounds'] = 1;
    const { api, calls } = makeApi();
    const state = createEffectState();

    onEnemyKilled(run, 0, 0, api, state);
    expect(calls.heal).toBe(1);
    onEnemyKilled(run, 0, 0, api, state);
    expect(calls.heal).toBe(1);

    state.killHealCd = 0;
    onEnemyKilled(run, 0, 0, api, state);
    expect(calls.heal).toBe(2);
  });

  it('悬赏扫描击杀额外给金币', () => {
    const run = createRun('dart');
    run.items['bounty-scanner'] = 2;
    const { api, calls } = makeApi();
    onEnemyKilled(run, 0, 0, api, createEffectState());
    expect(calls.coins).toBe(2);
  });

  it('轨道中继按冷却打击最近敌人', () => {
    const run = createRun('dart');
    run.items['orbital-relay'] = 1;
    const { api, calls } = makeApi();
    const state = createEffectState();
    state.orbitalCd = 0;

    tickEffects(run, 16, api, state);
    expect(calls.byId).toEqual([12]);
    tickEffects(run, 16, api, state);
    expect(calls.byId).toEqual([12]);
  });

  it('反应装甲受击时范围反击', () => {
    const run = createRun('dart');
    run.items['reactive-armor'] = 1;
    const { api, calls } = makeApi();
    onPlayerHit(run, api);
    expect(calls.area).toContain(6);
  });

  it('战地维修开场回血，玻璃护盾开场给盾', () => {
    const run = createRun('dart');
    run.hp = 1;
    run.items['field-repair'] = 1;
    run.items['glass-shield'] = 1;
    const { api, calls } = makeApi();
    onSectionStart(run, api);
    expect(calls.heal).toBe(1);
    expect(run.shield).toBe(2);
  });

  it('利息核心按当前金币生息', () => {
    const run = createRun('dart');
    run.coins = 1000;
    run.items['interest-core'] = 2;
    onSectionEnd(run);
    expect(run.coins).toBe(1060);
  });
});
