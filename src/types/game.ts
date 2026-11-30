export type ShipId =
  | 'dart'
  | 'bulwark'
  | 'wisp'
  | 'lancer'
  | 'swarm'
  | 'falcon'
  | 'sniper'
  | 'rampart'
  | 'fan'
  | 'magnet'
  | 'pulse'
  | 'sting';
export type WeaponId =
  | 'vulcan'
  | 'spread'
  | 'laser'
  | 'homing'
  | 'orbit'
  | 'gatling'
  | 'rail'
  | 'missile'
  | 'nova'
  | 'helix'
  | 'sentinel'
  | 'aegis';
export type EnemyId =
  | 'scout'
  | 'interceptor'
  | 'ufo'
  | 'gunner'
  | 'diver'
  | 'bomber'
  | 'sniper'
  | 'weaver'
  | 'orbiter'
  | 'darter'
  | 'crusher'
  | 'mortar'
  | 'shard'
  | 'warden'
  | 'hauler';
export type BossId = 'fortress' | 'cruiser' | 'hive' | 'bastion' | 'scythe' | 'monolith' | 'reactor';
export type ItemCategory = 'stat' | 'mechanic' | 'econ' | 'curse';
export type Rarity = 'common' | 'rare' | 'epic';
export type AimMode = 'forward' | 'track' | 'orbit' | 'radial' | 'sweep' | 'shield';
export type CrateKind = 'supply' | 'upgrade' | 'weapon' | 'cursed';
export type EffectKind = 'event' | 'tick' | 'dynamic' | 'weaponMod';
export type AttackKind = 'aimed' | 'spread' | 'ring' | 'burst' | 'laser' | 'wall';
export type FormationShape = 'line-h' | 'v' | 'column' | 'arc' | 'crossing' | 'scatter' | 'diamond' | 'stagger';
export type EntrySide = 'top' | 'topLeft' | 'topRight' | 'topRandom' | 'left' | 'right';
/** normal：5 关通关；endless：关卡无上限，阵亡结算。 */
export type RunMode = 'normal' | 'endless';

export interface StatMod {
  maxHp?: number;
  moveSpeedPct?: number;
  damagePct?: number;
  attackSpeedPct?: number;
  projectileCount?: number;
  pickupRange?: number;
  critChance?: number;
  critMult?: number;
  luck?: number;
  coinGainPct?: number;
  crateChancePct?: number;
  recyclePct?: number;
}

export interface EffectiveStats {
  maxHp: number;
  moveSpeed: number;
  damagePct: number;
  attackSpeedPct: number;
  projectileCount: number;
  pickupRange: number;
  critChance: number;
  critMult: number;
  luck: number;
  coinGainPct: number;
  crateChancePct: number;
  recyclePct: number;
}

export interface MainWeaponDef {
  name: string;
  damage: number;
  count: number;
  spreadDeg: number;
  cooldownMs: number;
  projectileSpeed: number;
  pierce: number;
  color: number;
}

export interface ShipDef {
  id: ShipId;
  name: string;
  tagline: string;
  color: number;
  accent: number;
  maxHp: number;
  moveSpeed: number;
  invulnMs: number;
  mainWeapon: MainWeaponDef;
  traitText: string;
  statMods: StatMod;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  aim: AimMode;
  basePrice: number;
  damage: number;
  cooldownMs: number;
  speed: number;
  range: number;
  projectiles: number;
  spreadDeg: number;
  pierce: number;
  multiShot: boolean;
  color: number;
}

export interface WeaponInstance {
  id: WeaponId;
  tier: number;
}

export interface EffectRef {
  kind: EffectKind;
  id: string;
  params?: Record<string, number>;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: Rarity;
  price: number;
  maxStacks: number;
  desc: string;
  stats?: StatMod;
  effects?: EffectRef[];
}

export interface PathParams {
  drop?: number;
  amp?: number;
  freq?: number;
  curve?: number;
  dir?: number;
  radius?: number;
  turns?: number;
  targetY?: number;
  holdMs?: number;
  sweep?: number;
  durationMs?: number;
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  hp: number;
  speed: number;
  coin: number;
  score: number;
  attackId?: string;
  pathId: string;
  pathParams: PathParams;
  size: number;
  color: number;
}

export interface AttackDef {
  id: string;
  kind: AttackKind;
  damage: number;
  speed: number;
  count: number;
  spreadDeg: number;
  cdMs: number;
  rotStepDeg?: number;
  /** wall 专用：弹幕墙的横向总宽度（逻辑像素） */
  width?: number;
}

export interface FormationDef {
  id: string;
  shape: FormationShape;
  count: number;
  spacing: number;
  entry: EntrySide;
  pathId: string;
  pathParams: PathParams;
  enemyWeights: { enemyId: EnemyId; weight: number }[];
  weight: number;
  cost?: number;
}

export interface SectionDef {
  /** 本段总刷怪权重（编队 cost 之和），刷完才结算本段 */
  quota: number;
  /** 参考刷怪窗口：quota 在此时长内匀速释放，只决定密度；满员导致的延长不算阶段结束 */
  spawnDurationMs: number;
  formationPool: { formationId: string; weight: number }[];
  bossId?: BossId;
}

export interface StageDef {
  id: number;
  name: string;
  sections: SectionDef[];
}

export interface BossPhase {
  hpPct: number;
  script: { atMs: number; attackId: string }[];
}

export interface BossDef {
  id: BossId;
  name: string;
  hp: number;
  w: number;
  h: number;
  enterPathId: string;
  phases: BossPhase[];
  color: number;
  /** 悬停轨迹：amp 为左右摆幅，speed 为角速度系数（默认沿用旧 Boss 的 150 / 0.0006） */
  motion?: { amp: number; speed: number };
}

export interface ShopSlot {
  kind: 'weapon' | 'item';
  id: string;
  tier: number;
  price: number;
  sold: boolean;
  locked: boolean;
}

export interface ShopState {
  slots: ShopSlot[];
  rerolls: number;
}

export interface CrateDef {
  kind: CrateKind;
  weight: number;
}

export interface RunState {
  seed: number;
  mode: RunMode;
  shipId: ShipId;
  stageIndex: number;
  sectionIndex: number;
  hp: number;
  maxHp: number;
  coins: number;
  score: number;
  kills: number;
  elapsedMs: number;
  weapons: WeaponInstance[];
  items: Record<string, number>;
  lastBossId: BossId | null;
  shop: ShopState | null;
  shield: number;
  shotsFired: number;
  statsDirty: boolean;
}

export interface SaveData {
  version: number;
  bestStage: number;
  bestSection: number;
  bestKills: number;
  bestScore: number;
  totalRuns: number;
  endlessBestStage: number;
  endlessBestScore: number;
  endlessTotalRuns: number;
  settings: { sound: boolean };
}

export interface SelectPayload {
  shipId: ShipId;
}

export interface ResultPayload {
  mode: RunMode;
  win: boolean;
  stage: number;
  section: number;
  kills: number;
  score: number;
  coins: number;
  timeMs: number;
  shipId: ShipId;
  /** 普通：历史最高分；无尽：无尽最高分 */
  bestScore: number;
  /** 无尽：历史最高关卡（普通模式不使用） */
  bestStage: number;
  isNewBest: boolean;
}
