import type { BossId, RunMode, RunState, SaveData, ShopSlot, ShipId, WeaponId, WeaponInstance } from '../types/game';
import { ITEMS } from '../data/items';
import { WEAPONS } from '../data/weapons';
import { SHIPS } from '../data/ships';
import { BOSSES } from '../data/bosses';
import { ENDLESS_MAX_STAGE, SECTIONS_PER_STAGE, SHOP_SLOTS, TOTAL_STAGES } from '../config/gameConfig';
import { MAX_WEAPON_SLOTS, MAX_WEAPON_TIER } from './merge';

const KEY = 'rr.save.v1';
const VERSION = 1;

/** 局内进度槽位：只在商店阶段写入，读取后必定回到商店。 */
const RUN_KEY = 'rr.run.v1';
const RUN_VERSION = 1;

export const DEFAULT_SAVE: SaveData = {
  version: VERSION,
  bestStage: 0,
  bestSection: 0,
  bestKills: 0,
  bestScore: 0,
  totalRuns: 0,
  endlessBestStage: 0,
  endlessBestScore: 0,
  endlessTotalRuns: 0,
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
    endlessBestStage: num(raw.endlessBestStage, 0),
    endlessBestScore: num(raw.endlessBestScore, 0),
    endlessTotalRuns: num(raw.endlessTotalRuns, 0),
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

// ---------------------------------------------------------------- 局内进度

export interface RunSave {
  version: number;
  savedAt: number;
  run: RunState;
}

function int(v: unknown, fallback = 0): number {
  const n = num(v, fallback);
  return Math.floor(n);
}

function validWeapon(raw: unknown): WeaponInstance | null {
  if (!isRecord(raw)) return null;
  const id = raw.id;
  if (typeof id !== 'string' || !(id in WEAPONS)) return null;
  const tier = int(raw.tier, 0);
  if (tier < 1) return null;
  return { id: id as WeaponId, tier: Math.min(MAX_WEAPON_TIER, tier) };
}

function validSlot(raw: unknown): ShopSlot | null {
  if (!isRecord(raw)) return null;
  const kind = raw.kind === 'weapon' || raw.kind === 'item' ? raw.kind : null;
  const id = raw.id;
  if (!kind || typeof id !== 'string') return null;
  if (kind === 'weapon' ? !(id in WEAPONS) : !(id in ITEMS)) return null;
  const sold = raw.sold === true;
  return {
    kind,
    id,
    tier: kind === 'weapon' ? Math.min(MAX_WEAPON_TIER, Math.max(1, int(raw.tier, 1))) : 1,
    price: Math.max(0, int(raw.price, 0)),
    sold,
    locked: !sold && raw.locked === true,
  };
}

/**
 * 校验并规范化落盘的局内进度：
 * 任何字段不可信、或没有商店状态时返回 null（视为无存档），宁可丢弃也不让开局崩在坏数据上。
 */
export function normalizeRunSave(raw: unknown): RunState | null {
  if (!isRecord(raw) || int(raw.version, 0) !== RUN_VERSION) return null;
  const run = raw.run;
  if (!isRecord(run)) return null;

  const shipId = run.shipId;
  if (typeof shipId !== 'string' || !(shipId in SHIPS)) return null;

  const mode: RunMode = run.mode === 'endless' ? 'endless' : 'normal';
  const stageIndex = int(run.stageIndex, 0);
  const sectionIndex = int(run.sectionIndex, 0);
  if (stageIndex < 1 || stageIndex > (mode === 'endless' ? ENDLESS_MAX_STAGE : TOTAL_STAGES)) return null;
  if (sectionIndex < 1 || sectionIndex > SECTIONS_PER_STAGE) return null;

  const maxHp = int(run.maxHp, 0);
  const hp = Math.min(maxHp, int(run.hp, 0));
  if (maxHp < 1 || hp < 1) return null;

  const shopRaw = run.shop;
  if (!isRecord(shopRaw) || !Array.isArray(shopRaw.slots)) return null;
  const slots = shopRaw.slots
    .map(validSlot)
    .filter((s): s is ShopSlot => s !== null)
    .slice(0, SHOP_SLOTS);
  if (slots.length === 0) return null;
  while (slots.length < SHOP_SLOTS) {
    slots.push({ kind: 'item', id: 'plating', tier: 1, price: 0, sold: true, locked: false });
  }

  const weapons: WeaponInstance[] = [];
  if (Array.isArray(run.weapons)) {
    for (const w of run.weapons) {
      const def = validWeapon(w);
      if (def) weapons.push(def);
      if (weapons.length >= MAX_WEAPON_SLOTS) break;
    }
  }

  const items: Record<string, number> = {};
  if (isRecord(run.items)) {
    for (const [id, stacks] of Object.entries(run.items)) {
      const def = ITEMS[id];
      const count = int(stacks, 0);
      if (!def || count <= 0) continue;
      items[id] = Math.min(def.maxStacks, count);
    }
  }

  const lastBossId = typeof run.lastBossId === 'string' && run.lastBossId in BOSSES ? (run.lastBossId as BossId) : null;
  const seed = int(run.seed, 0);

  return {
    seed: seed > 0 ? seed : 1,
    mode,
    shipId: shipId as ShipId,
    stageIndex,
    sectionIndex,
    hp,
    maxHp,
    coins: Math.max(0, int(run.coins, 0)),
    score: Math.max(0, int(run.score, 0)),
    kills: Math.max(0, int(run.kills, 0)),
    elapsedMs: Math.max(0, num(run.elapsedMs, 0)),
    weapons,
    items,
    lastBossId,
    shop: { slots, rerolls: Math.max(0, int(shopRaw.rerolls, 0)) },
    shield: Math.max(0, int(run.shield, 0)),
    shotsFired: Math.max(0, int(run.shotsFired, 0)),
    statsDirty: true,
  };
}

export function loadRunSave(): RunSave | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const run = normalizeRunSave(parsed);
    if (!run) return null;
    return { version: RUN_VERSION, savedAt: isRecord(parsed) ? num(parsed.savedAt, 0) : 0, run };
  } catch {
    return null;
  }
}

/** 只在商店阶段调用：写入的进度读取后一定是「商店 + 已结算的本段数据」。 */
export function writeRunSave(run: RunState): void {
  if (!run.shop) return;
  try {
    const payload: RunSave = { version: RUN_VERSION, savedAt: Date.now(), run };
    localStorage.setItem(RUN_KEY, JSON.stringify(payload));
  } catch {
    /* 隐私模式 / 配额满：静默降级为无存档 */
  }
}

export function clearRunSave(): void {
  try {
    localStorage.removeItem(RUN_KEY);
  } catch {
    /* 忽略 */
  }
}
