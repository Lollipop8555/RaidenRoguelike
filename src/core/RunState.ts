import type { ItemDef, RunMode, RunState, ShipDef, ShipId, StatMod } from '../types/game';
import { SHIPS } from '../data/ships';
import { ITEMS } from '../data/items';
import { makeRng, randomSeed } from './rng';

export function shipOf(run: RunState): ShipDef {
  return SHIPS[run.shipId];
}

export function createRun(shipId: ShipId, seed: number = randomSeed(), mode: RunMode = 'normal'): RunState {
  const ship = SHIPS[shipId];
  return {
    seed,
    mode,
    shipId,
    stageIndex: 1,
    sectionIndex: 1,
    hp: ship.maxHp,
    maxHp: ship.maxHp,
    coins: 0,
    score: 0,
    kills: 0,
    elapsedMs: 0,
    weapons: [],
    items: {},
    lastBossId: null,
    shop: null,
    shield: 0,
    shotsFired: 0,
    statsDirty: true,
  };
}

export function itemMods(run: RunState): StatMod[] {
  const mods: StatMod[] = [];
  for (const [id, stacks] of Object.entries(run.items)) {
    const def: ItemDef | undefined = ITEMS[id];
    if (!def || !def.stats) continue;
    for (let i = 0; i < stacks; i += 1) mods.push(def.stats);
  }
  return mods;
}

export function addItem(run: RunState, id: string, stacks = 1): number {
  const def = ITEMS[id];
  if (!def) return 0;
  const cur = run.items[id] ?? 0;
  const next = Math.min(def.maxStacks, cur + stacks);
  run.items[id] = next;
  run.statsDirty = true;
  return next;
}

export function hasItem(run: RunState, id: string): boolean {
  return (run.items[id] ?? 0) > 0;
}

export function addCoins(run: RunState, amount: number): void {
  run.coins = Math.max(0, Math.round(run.coins + amount));
}

export function addScore(run: RunState, amount: number): void {
  run.score = Math.max(0, Math.round(run.score + amount));
}

export function healPlayer(run: RunState, amount: number): void {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function damagePlayer(run: RunState, amount: number): boolean {
  if (run.shield > 0) {
    run.shield -= 1;
    return false;
  }
  run.hp = Math.max(0, run.hp - amount);
  return true;
}

export function rewardMul(stageIndex: number): number {
  return 1 + 0.15 * (stageIndex - 1);
}

export function runElapsedAdd(run: RunState, dt: number): void {
  run.elapsedMs += dt;
}

export function newSeed(): number {
  return randomSeed();
}

export function rngOf(run: RunState) {
  return makeRng(run.seed);
}
