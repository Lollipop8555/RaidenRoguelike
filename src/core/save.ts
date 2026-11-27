import type { SaveData } from '../types/game';

const KEY = 'rr.save.v1';
const VERSION = 1;

export const DEFAULT_SAVE: SaveData = {
  version: VERSION,
  bestStage: 0,
  bestSection: 0,
  bestKills: 0,
  bestScore: 0,
  totalRuns: 0,
  settings: { sound: true },
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

export function normalizeSave(raw: unknown): SaveData {
  if (!isRecord(raw)) return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SAVE.settings } };
  if (num(raw.version, 0) !== VERSION) {
    return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SAVE.settings } };
  }
  const settings = isRecord(raw.settings) ? raw.settings : {};
  return {
    version: VERSION,
    bestStage: num(raw.bestStage, 0),
    bestSection: num(raw.bestSection, 0),
    bestKills: num(raw.bestKills, 0),
    bestScore: num(raw.bestScore, 0),
    totalRuns: num(raw.totalRuns, 0),
    settings: { sound: settings.sound !== false },
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SAVE.settings } };
    return normalizeSave(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SAVE, settings: { ...DEFAULT_SAVE.settings } };
  }
}

export function writeSave(patch: Partial<SaveData>): SaveData {
  const next: SaveData = {
    ...loadSave(),
    ...patch,
    settings: { ...loadSave().settings, ...(patch.settings ?? {}) },
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* 隐私模式 / 配额满：静默降级为内存态 */
  }
  return next;
}
