export const GAME_W = 720;
export const GAME_H = 1280;
export const MARGIN = 24;
export const HUD_DOCK_MIN = 112;

export const TOTAL_STAGES = 5;
export const SECTIONS_PER_STAGE = 3;

/**
 * 无尽模式曲线（第 5 关之后生效）：
 * - 玩家伤害每关 ×1.25（WeaponSystem），所以杂兵血量按 1.24 跟随，Boss 按 1.3 略超，
 *   保证「打得动、但越来越抗揍」。
 * - 收益按 0.35/段 继续线性外推（段 15 之后），与商店随段序号线性通胀的价格同步。
 * - 配额继续涨、出怪间隔缩短到 1.7s 为止，段长最终由 SECTION_HARD_CAP_MS 收口。
 */
export const ENDLESS_MAX_STAGE = 999;
export const ENDLESS_MOB_GROWTH = 1.24;
export const ENDLESS_BOSS_GROWTH = 1.3;
export const ENDLESS_REWARD_STEP = 0.35;
export const ENDLESS_QUOTA_STEP = 3;
export const ENDLESS_SPAWN_STEP = 50;
export const ENDLESS_SPAWN_FLOOR = 1700;

export const MAX_ALIVE = 20;
export const SECTION_CLEANUP_MS = 20000;
export const SECTION_HARD_CAP_MS = 75000;
export const SPAWN_INTERVAL_MS = 2600;

export const POOL = {
  playerBullets: 256,
  enemyBullets: 512,
  enemies: 48,
  pickups: 64,
  crates: 8,
} as const;

export const PLAYER_HITBOX = 5;
/** 机体/敌机/Boss 纹理的超采样倍率（逻辑坐标 × 3 生成纹理，再缩回 1/3 显示） */
export const ART_SCALE = 3;
export const KNOCKBACK_DIST = 60;
export const PLAYER_SPEED_MIN = 280;

export const ENEMY_BULLET_MAX_SPEED = 300;
export const PICKUP_LIFE_MS = 6000;
export const PICKUP_ATTRACT_ACCEL = 900;

export const CRATE = {
  baseChance: 0.03,
  lifeMs: 12000,
  maxActive: 2,
  speedMin: 90,
  speedMax: 130,
  openAnimMs: 300,
  minDropY: -40,
} as const;

export const RELOAD_MS = 50;
export const DT_CLAMP_MS = 50;

export const SHOP_SLOTS = 4;
export const SHOP_REROLL_BASE = 0.75;
export const SHOP_REROLL_STEP = 0.4;
export const SELL_RATIO = 0.25;
export const RECYCLE_BONUS = 0.35;

export const SCORE_MULT_PER_STAGE = 0.15;
