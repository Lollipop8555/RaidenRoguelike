import type { AttackDef } from '../types/game';
import { ENEMY_BULLET_MAX_SPEED } from '../config/gameConfig';

export interface EnemyShot {
  x: number;
  y: number;
  angle: number;
  speed: number;
  damage: number;
  radius: number;
}

const deg = (d: number): number => (d * Math.PI) / 180;

export function fireAttack(
  def: AttackDef,
  ox: number,
  oy: number,
  px: number,
  py: number,
  rotRad: number,
  speedFactor = 1,
): EnemyShot[] {
  const speed = Math.min(ENEMY_BULLET_MAX_SPEED, Math.max(60, def.speed * speedFactor));
  const aim = Math.atan2(py - oy, px - ox);
  const out: EnemyShot[] = [];
  const radius = def.kind === 'laser' ? 9 : 8;

  switch (def.kind) {
    case 'aimed': {
      for (let i = 0; i < Math.max(1, def.count); i += 1) {
        out.push({ x: ox, y: oy, angle: aim, speed, damage: def.damage, radius });
      }
      break;
    }
    case 'spread': {
      const n = Math.max(1, def.count);
      const total = deg(def.spreadDeg || 40);
      const step = n > 1 ? total / (n - 1) : 0;
      const start = aim - total / 2;
      for (let i = 0; i < n; i += 1) {
        out.push({ x: ox, y: oy, angle: start + step * i, speed, damage: def.damage, radius });
      }
      break;
    }
    case 'ring': {
      const n = Math.max(4, def.count);
      for (let i = 0; i < n; i += 1) {
        out.push({ x: ox, y: oy, angle: rotRad + (Math.PI * 2 * i) / n, speed, damage: def.damage, radius });
      }
      break;
    }
    case 'burst': {
      const n = Math.max(1, def.count);
      for (let i = 0; i < n; i += 1) {
        out.push({ x: ox, y: oy, angle: aim + deg(def.spreadDeg) * (i - (n - 1) / 2), speed, damage: def.damage, radius });
      }
      break;
    }
    case 'laser': {
      out.push({ x: ox, y: oy, angle: aim, speed: ENEMY_BULLET_MAX_SPEED, damage: def.damage, radius });
      break;
    }
    case 'wall': {
      // 一整排等距子弹竖直下压，靠子弹间的缝隙走位
      const n = Math.max(2, def.count);
      const width = def.width ?? 480;
      for (let i = 0; i < n; i += 1) {
        out.push({
          x: ox - width / 2 + (width * i) / (n - 1),
          y: oy,
          angle: Math.PI / 2,
          speed,
          damage: def.damage,
          radius,
        });
      }
      break;
    }
    default:
      break;
  }

  return out;
}
