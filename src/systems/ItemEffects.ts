import type { RunState } from '../types/game';

export interface EnemyRef {
  id: number;
  x: number;
  y: number;
  hp: number;
}

export interface HookApi {
  playerPos(): { x: number; y: number };
  enemies(): EnemyRef[];
  damageArea(x: number, y: number, radius: number, damage: number): void;
  damageById(id: number, damage: number): void;
  heal(amount: number): void;
  addCoins(amount: number): void;
  spawnSplit(x: number, y: number, damage: number): void;
  spawnDrone(lifeMs: number, damage: number, cdShot: number): void;
  pullEnemies(x: number, y: number, radius: number, strength: number): void;
  guaranteeCrate(): void;
  roll(): number;
}

export interface EffectState {
  vampiricCd: number;
  droneCd: number;
  blackholeCd: number;
  orbitalCd: number;
  killHealCd: number;
  shots: number;
}

export function createEffectState(): EffectState {
  return { vampiricCd: 0, droneCd: 6000, blackholeCd: 10000, orbitalCd: 8000, killHealCd: 0, shots: 0 };
}

export interface ShotResult {
  extraVolley: boolean;
}

function stacks(run: RunState, id: string): number {
  return run.items[id] ?? 0;
}

/** 每帧推进的持续型效果。 */
export function tickEffects(run: RunState, dtMs: number, api: HookApi, state: EffectState): void {
  state.vampiricCd = Math.max(0, state.vampiricCd - dtMs);
  state.killHealCd = Math.max(0, state.killHealCd - dtMs);

  const drones = stacks(run, 'drone-bay');
  if (drones > 0) {
    state.droneCd -= dtMs;
    if (state.droneCd <= 0) {
      state.droneCd = 12000;
      api.spawnDrone(6000, 2 + drones, 260);
    }
  }

  const holes = stacks(run, 'black-hole');
  if (holes > 0) {
    state.blackholeCd -= dtMs;
    if (state.blackholeCd <= 0) {
      state.blackholeCd = 20000;
      const list = api.enemies();
      if (list.length > 0) {
        const center = list[0];
        api.pullEnemies(center.x, center.y, 180, 260);
        api.damageArea(center.x, center.y, 180, 18 * holes);
      }
    }
  }

  const relay = stacks(run, 'orbital-relay');
  if (relay > 0) {
    state.orbitalCd -= dtMs;
    if (state.orbitalCd <= 0) {
      state.orbitalCd = 8000;
      const list = api.enemies();
      if (list.length > 0) {
        const player = api.playerPos();
        let best = list[0];
        let bestD = Number.POSITIVE_INFINITY;
        for (const e of list) {
          const d = (e.x - player.x) * (e.x - player.x) + (e.y - player.y) * (e.y - player.y);
          if (d < bestD) {
            bestD = d;
            best = e;
          }
        }
        api.damageById(best.id, 12 * relay);
      }
    }
  }
}

export interface HitInfo {
  x: number;
  y: number;
  damage: number;
  crit: boolean;
}

export function onShot(run: RunState, state: EffectState): ShotResult {
  state.shots += 1;
  const echo = stacks(run, 'echo-shot');
  if (echo > 0 && state.shots % 5 === 0) return { extraVolley: true };
  return { extraVolley: false };
}

export function onBulletHit(run: RunState, info: HitInfo, api: HookApi, state: EffectState): void {
  const split = stacks(run, 'split-shot');
  if (split > 0 && api.roll() < 0.15) {
    api.spawnSplit(info.x, info.y, info.damage * 0.5);
  }
  const fuse = stacks(run, 'impact-fuse');
  if (fuse > 0 && api.roll() < 0.2) {
    api.damageArea(info.x, info.y, 90, 4 * fuse);
  }
  const vampiric = stacks(run, 'vampiric');
  if (vampiric > 0 && info.crit && state.vampiricCd <= 0) {
    state.vampiricCd = 5000;
    api.heal(1);
  }
}

export function onEnemyKilled(run: RunState, x: number, y: number, api: HookApi, state: EffectState): void {
  const chain = stacks(run, 'chain-shot');
  if (chain > 0) api.damageArea(x, y, 120, 3 * chain);

  const bounty = stacks(run, 'bounty-scanner');
  if (bounty > 0) api.addCoins(bounty);

  const leech = stacks(run, 'leech-rounds');
  if (leech > 0 && state.killHealCd <= 0) {
    state.killHealCd = 6000;
    api.heal(leech);
  }
}

export function onCoinPickup(run: RunState, api: HookApi): void {
  const field = stacks(run, 'magnet-field');
  if (field > 0) {
    const p = api.playerPos();
    api.damageArea(p.x, p.y, 80, 2 * field);
  }
}

export function onPlayerHit(run: RunState, api: HookApi): void {
  const reactive = stacks(run, 'reactive-armor');
  if (reactive > 0) {
    const p = api.playerPos();
    api.damageArea(p.x, p.y, 140, 6 * reactive);
  }

  const thorns = stacks(run, 'thorns');
  if (thorns <= 0) return;
  const list = api.enemies();
  if (list.length === 0) return;
  const p = api.playerPos();
  let best = list[0];
  let bestD = Number.POSITIVE_INFINITY;
  for (const e of list) {
    const d = (e.x - p.x) * (e.x - p.x) + (e.y - p.y) * (e.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  api.damageById(best.id, 8 * thorns);
}

export function onSectionStart(run: RunState, api: HookApi): void {
  const shield = stacks(run, 'shield-gen');
  if (shield > 0) run.shield += shield;
  const glass = stacks(run, 'glass-shield');
  if (glass > 0) run.shield += glass * 2;
  if (stacks(run, 'crate-factory') > 0) api.guaranteeCrate();

  const repair = stacks(run, 'field-repair');
  if (repair > 0) api.heal(repair);
}

export function onSectionEnd(run: RunState): void {
  const pact = stacks(run, 'blood-pact');
  if (pact > 0) run.hp = Math.max(0, run.hp - 1);

  const interest = stacks(run, 'interest-core');
  if (interest > 0) {
    const gain = Math.floor(run.coins * 0.03 * interest);
    if (gain > 0) run.coins += gain;
  }
}
