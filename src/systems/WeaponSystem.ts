import type { AimMode, EffectiveStats, RunState, ShipDef } from '../types/game';
import { WEAPONS } from '../data/weapons';
import { cooldownOf } from '../core/Stats';
import { tierCooldownMul, tierDamageMul } from '../core/merge';
import { nearestTarget, solveAngles, type AimTarget } from './AimSystem';

export interface BulletRequest {
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  pierce: number;
  homing: boolean;
  color: number;
  radius: number;
}

export interface WeaponCtx {
  px: number;
  py: number;
  targets: AimTarget[];
  stats: EffectiveStats;
  pierceBonus: number;
  stageIndex: number;
}

interface Channel {
  kind: 'main' | 'aux';
  aim: AimMode;
  damage: number;
  baseCooldown: number;
  speed: number;
  range: number;
  projectiles: number;
  spreadDeg: number;
  pierce: number;
  multiShot: boolean;
  color: number;
  cd: number;
  orbitPhase: number;
}

const ORBIT_RADIUS = 72;
const MUZZLE_OFFSET = 20;

function mainChannel(ship: ShipDef): Channel {
  const m = ship.mainWeapon;
  return {
    kind: 'main',
    aim: 'forward',
    damage: m.damage,
    baseCooldown: m.cooldownMs,
    speed: m.projectileSpeed,
    range: 900,
    projectiles: m.count,
    spreadDeg: m.spreadDeg,
    pierce: m.pierce,
    multiShot: false,
    color: m.color,
    cd: 300,
    orbitPhase: 0,
  };
}

export class WeaponSystem {
  private channels: Channel[] = [];
  private ship: ShipDef;

  constructor(ship: ShipDef) {
    this.ship = ship;
    this.channels = [mainChannel(ship)];
  }

  sync(run: RunState): void {
    const next: Channel[] = [mainChannel(this.ship)];
    for (const inst of run.weapons) {
      const def = WEAPONS[inst.id];
      if (!def) continue;
      const dmgMul = tierDamageMul(inst.tier);
      const cdMul = tierCooldownMul(inst.tier);
      next.push({
        kind: 'aux',
        aim: def.aim,
        damage: def.damage * dmgMul,
        baseCooldown: def.cooldownMs * cdMul,
        speed: def.speed,
        range: def.range,
        projectiles: def.projectiles,
        spreadDeg: def.spreadDeg,
        pierce: def.pierce,
        multiShot: def.multiShot,
        color: def.color,
        cd: 120,
        orbitPhase: 0,
      });
    }
    this.channels = next;
  }

  /** 浮游炮的真实环绕位置（与开火完全同一套角度/半径）。 */
  getOrbitPods(px: number, py: number): { x: number; y: number; color: number }[] {
    const out: { x: number; y: number; color: number }[] = [];
    for (const ch of this.channels) {
      if (ch.aim !== 'orbit') continue;
      const total = Math.max(1, ch.projectiles);
      for (let i = 0; i < total; i += 1) {
        const a = ch.orbitPhase + (i * Math.PI * 2) / total;
        out.push({
          x: px + Math.cos(a) * ORBIT_RADIUS,
          y: py + Math.sin(a) * ORBIT_RADIUS,
          color: ch.color,
        });
      }
    }
    return out;
  }

  update(dtMs: number, ctx: WeaponCtx, fire: (req: BulletRequest) => void): number {
    let shots = 0;
    const stageMul = Math.pow(1.25, Math.max(0, ctx.stageIndex - 1));

    for (const ch of this.channels) {
      ch.cd -= dtMs;
      ch.orbitPhase += dtMs * 0.0016;

      if (ch.aim === 'orbit') {
        const total = Math.max(1, ch.projectiles);
        if (ch.cd > 0) continue;
        ch.cd = cooldownOf(ch.baseCooldown, ctx.stats);
        const target = nearestTarget(ctx.px, ctx.py, ctx.targets, 9999);
        const fireAngle = target ? Math.atan2(target.y - ctx.py, target.x - ctx.px) : -Math.PI / 2;
        for (let i = 0; i < total; i += 1) {
          const a = ch.orbitPhase + (i * Math.PI * 2) / total;
          fire({
            x: ctx.px + Math.cos(a) * ORBIT_RADIUS,
            y: ctx.py + Math.sin(a) * ORBIT_RADIUS,
            angle: fireAngle,
            speed: ch.speed,
            damage: ch.damage * (1 + ctx.stats.damagePct),
            pierce: ch.pierce + ctx.pierceBonus,
            homing: false,
            color: ch.color,
            radius: 7,
          });
          shots += 1;
        }
        continue;
      }

      if (ch.cd > 0) continue;
      ch.cd = cooldownOf(ch.baseCooldown, ctx.stats);

      const angles = solveAngles({ ...ch, phase: ch.orbitPhase }, ctx.px, ctx.py, ctx.targets, ctx.stats);
      for (const angle of angles) {
        fire({
          x: ctx.px + Math.cos(angle) * MUZZLE_OFFSET,
          y: ctx.py + Math.sin(angle) * MUZZLE_OFFSET,
          angle,
          speed: ch.speed,
          damage: ch.damage * stageMul * (1 + ctx.stats.damagePct),
          pierce: ch.pierce + ctx.pierceBonus,
          homing: ch.aim === 'track',
          color: ch.color,
          radius: 6,
        });
        shots += 1;
      }
    }

    return shots;
  }
}
