import type { AimMode, EffectiveStats } from '../types/game';

export interface AimTarget {
  x: number;
  y: number;
  hp: number;
}

export interface AimSpec {
  aim: AimMode;
  projectiles: number;
  spreadDeg: number;
  multiShot: boolean;
  range: number;
}

export function nearestTarget(px: number, py: number, targets: readonly AimTarget[], range: number): AimTarget | null {
  let best: AimTarget | null = null;
  let bestD = range * range;
  for (const t of targets) {
    const d = (t.x - px) * (t.x - px) + (t.y - py) * (t.y - py);
    if (d <= bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

export function solveAngles(
  spec: AimSpec,
  px: number,
  py: number,
  targets: readonly AimTarget[],
  stats: EffectiveStats,
): number[] {
  const extra = spec.multiShot ? stats.projectileCount : 0;
  const total = Math.max(1, spec.projectiles + extra);

  let base = -Math.PI / 2;
  if (spec.aim === 'track') {
    const t = nearestTarget(px, py, targets, spec.range);
    if (t) base = Math.atan2(t.y - py, t.x - px);
  }

  const spread = ((spec.spreadDeg + (extra > 0 ? 6 : 0)) * Math.PI) / 180;
  if (total === 1) return [base];

  const step = spread / (total - 1);
  const start = base - spread / 2;
  const out: number[] = [];
  for (let i = 0; i < total; i += 1) out.push(start + i * step);
  return out;
}
