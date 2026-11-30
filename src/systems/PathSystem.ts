import type { PathParams } from '../types/game';
import { PATHS } from '../data/paths';

export interface Motion {
  x: number;
  y: number;
  rot: number;
}

const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);

export function motion(kind: string, params: PathParams, t: number): Motion {
  const tt = clamp01(t);
  const drop = params.drop ?? 1360;

  switch (kind) {
    case 'sine': {
      const amp = params.amp ?? 110;
      const freq = params.freq ?? 1.2;
      return { x: Math.sin(tt * Math.PI * 2 * freq) * amp, y: drop * tt, rot: 0 };
    }
    case 'arc': {
      const dir = params.dir ?? 1;
      const curve = params.curve ?? 220;
      return { x: dir * curve * 4 * tt * (1 - tt), y: drop * tt, rot: 0 };
    }
    case 'crossing': {
      const dir = params.dir ?? 1;
      const sweep = params.sweep ?? 900;
      return { x: dir * sweep * tt, y: drop * tt, rot: 0 };
    }
    case 'loop': {
      const radius = params.radius ?? 120;
      const turns = params.turns ?? 1;
      const ang = tt * Math.PI * 2 * turns;
      return {
        x: radius * Math.sin(ang),
        y: radius * (1 - Math.cos(ang)) + drop * 0.8 * tt,
        rot: 0,
      };
    }
    case 'hover': {
      const targetY = params.targetY ?? 300;
      const durationMs = params.durationMs ?? 15000;
      const holdMs = params.holdMs ?? 10000;
      const descend = Math.min(0.3, 1200 / durationMs);
      const holdEnd = Math.min(0.92, descend + holdMs / durationMs);
      if (tt < descend) return { x: 0, y: targetY * (tt / descend), rot: 0 };
      if (tt < holdEnd) return { x: 0, y: targetY, rot: 0 };
      const k = (tt - holdEnd) / Math.max(0.0001, 1 - holdEnd);
      return { x: 0, y: targetY + k * 1200, rot: 0 };
    }
    case 'dive': {
      const targetY = params.targetY ?? 200;
      const durationMs = params.durationMs ?? 5000;
      const holdMs = params.holdMs ?? 600;
      const descend = Math.min(0.32, 900 / durationMs);
      const holdEnd = Math.min(0.94, descend + holdMs / durationMs);
      const sweep = params.sweep ?? 0;
      const dir = params.dir ?? 1;
      const lateral = dir * sweep * tt;
      if (tt < descend) return { x: lateral, y: targetY * (tt / descend), rot: 0 };
      if (tt < holdEnd) return { x: lateral, y: targetY, rot: 0 };
      const k = (tt - holdEnd) / Math.max(0.0001, 1 - holdEnd);
      return { x: lateral, y: targetY + k * (1400 - targetY), rot: 0 };
    }
    case 'figure8': {
      const amp = params.amp ?? 140;
      return {
        x: amp * Math.sin(tt * Math.PI * 2),
        y: drop * 0.6 * tt + amp * 0.5 * Math.sin(tt * Math.PI * 4),
        rot: 0,
      };
    }
    case 'straight':
    default:
      return { x: 0, y: drop * tt, rot: 0 };
  }
}

export function motionOf(pathId: string, override: PathParams | undefined, t: number): Motion {
  const base = PATHS[pathId];
  const kind = base ? base.kind : 'straight';
  const params: PathParams = { ...(base ? base.params : {}), ...(override ?? {}) };
  return motion(kind, params, t);
}

export function durationOf(pathId: string, override: PathParams | undefined): number {
  const base = PATHS[pathId];
  return override?.durationMs ?? base?.params.durationMs ?? 6000;
}
