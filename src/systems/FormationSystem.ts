import { GAME_W, GAME_H } from '../config/gameConfig';
import type { FormationDef } from '../types/game';
import type { Rng } from '../core/rng';

export interface Offset {
  x: number;
  y: number;
}

export interface Anchor {
  x: number;
  y: number;
}

export function entryAnchor(entry: FormationDef['entry'], rng?: Rng): Anchor {
  switch (entry) {
    case 'topLeft':
      return { x: rng ? rng.range(GAME_W * 0.08, GAME_W * 0.34) : GAME_W * 0.2, y: -50 };
    case 'topRight':
      return { x: rng ? rng.range(GAME_W * 0.66, GAME_W * 0.92) : GAME_W * 0.8, y: -50 };
    case 'topRandom':
      return { x: rng ? rng.range(GAME_W * 0.14, GAME_W * 0.86) : GAME_W / 2, y: -50 };
    case 'left':
      return { x: -60, y: rng ? rng.range(GAME_H * 0.14, GAME_H * 0.42) : GAME_H * 0.22 };
    case 'right':
      return { x: GAME_W + 60, y: rng ? rng.range(GAME_H * 0.14, GAME_H * 0.42) : GAME_H * 0.22 };
    case 'top':
    default:
      // 即使是普通的 top 编队，也从顶部随机偏左/偏右进入，不再固定正中
      return { x: rng ? rng.range(GAME_W * 0.2, GAME_W * 0.8) : GAME_W / 2, y: -50 };
  }
}

export function layout(f: FormationDef, rng: Rng): Offset[] {
  const n = Math.max(1, f.count);
  const s = f.spacing;
  const out: Offset[] = [];

  switch (f.shape) {
    case 'line-h': {
      const start = -((n - 1) * s) / 2;
      for (let i = 0; i < n; i += 1) out.push({ x: start + i * s, y: 0 });
      break;
    }
    case 'v': {
      for (let i = 0; i < n; i += 1) {
        const k = i - (n - 1) / 2;
        out.push({ x: k * s, y: Math.abs(k) * s * 0.6 });
      }
      break;
    }
    case 'column': {
      const start = -((n - 1) * s) / 2;
      for (let i = 0; i < n; i += 1) out.push({ x: 0, y: start + i * s });
      break;
    }
    case 'arc': {
      for (let i = 0; i < n; i += 1) {
        const ang = Math.PI * (0.15 + (0.7 * i) / Math.max(1, n - 1));
        out.push({ x: Math.cos(ang) * s * n * 0.5 - s * n * 0.25, y: Math.sin(ang) * s * 0.8 });
      }
      break;
    }
    case 'crossing': {
      for (let i = 0; i < n; i += 1) out.push({ x: 0, y: i * s });
      break;
    }
    case 'diamond': {
      const r = s * Math.max(1, n * 0.5);
      for (let i = 0; i < n; i += 1) {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        out.push({ x: Math.cos(a) * r * 0.9, y: Math.sin(a) * r * 0.55 });
      }
      break;
    }
    case 'stagger': {
      const rows = Math.ceil(n / 2);
      for (let i = 0; i < n; i += 1) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        out.push({ x: (col === 0 ? -1 : 1) * s * 0.45, y: (row - (rows - 1) / 2) * s });
      }
      break;
    }
    case 'scatter':
    default: {
      for (let i = 0; i < n; i += 1) {
        out.push({ x: rng.range(-s * 1.6, s * 1.6), y: rng.range(-s * 0.6, s * 0.6) });
      }
      break;
    }
  }
  return out;
}

export interface PickedFormation {
  def: FormationDef;
  cost: number;
}

/** 权重既决定抽取概率，也决定配额消耗；剩余配额不足时退化为最便宜的一队，保证不卡死。 */
export function pickFormation(
  pool: readonly { formationId: string; weight: number }[],
  formations: Record<string, FormationDef>,
  remainingQuota: number,
  rng: Rng,
): PickedFormation | null {
  const candidates: { item: PickedFormation; weight: number }[] = [];
  let cheapest: PickedFormation | null = null;

  for (const entry of pool) {
    const def = formations[entry.formationId];
    if (!def) continue;
    const cost = def.cost ?? def.weight;
    if (cheapest === null || cost < cheapest.cost) cheapest = { def, cost };
    if (cost <= remainingQuota) candidates.push({ item: { def, cost }, weight: entry.weight });
  }

  if (candidates.length === 0) return cheapest;
  return rng.weighted(candidates);
}
