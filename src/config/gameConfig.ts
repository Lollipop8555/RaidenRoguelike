export const GAME_W = 720;
export const GAME_H = 1280;
export const MARGIN = 24;
export const HUD_DOCK_MIN = 112;

export const TOTAL_STAGES = 5;
export const SECTIONS_PER_STAGE = 3;

/**
 * 无尽模式曲线（第 5 关之后生效）：
 * - 玩家伤害每关 ×1.25（WeaponSystem），所以杂兵血量按 1.24 跟随，Boss 按 1.3 继续外推。
 * - 收益按 0.35/段 继续线性外推（段 15 之后），与商店随段序号线性通胀的价格同步。
 * - 刷怪参考窗口固定 22s；普通关靠逐关提高总权重、无尽靠权重曲线提升密度，
 *   阶段仍以总权重刷完结算，同屏满员会自然拉长战斗时间。
 */
export const ENDLESS_MAX_STAGE = 999;
export const ENDLESS_MOB_GROWTH = 1.24;
export const ENDLESS_BOSS_GROWTH = 1.3;
export const ENDLESS_REWARD_STEP = 0.35;

/**
 * 难度轴：Boss 每关血量增长。
 * 玩家在 6 槽内会通过合成和道具获得远高于主武器的成长，Boss 必须比杂兵更陡，
 * 否则中期装备会直接秒掉下一关 Boss。杂兵维持原曲线，保留割草手感。
 */
export const BOSS_HP_GROWTH = 2.2;

/**
 * 经济轴（与难度轴独立）：
 * - SHOP_PRICE_SCALE：商店基础价整体缩放。
 * - PRICE_GROWTH_PER_SECTION：价格每段按复利上行，与敌机数量/血量一起涨。
 *   这样前期不会因为太贵买不起，后期也不会钱多到花不完。
 * - ITEM_STACK_PRICE_GROWTH：同一种道具每多持有一层，下一次购买价格再乘一次系数。
 */
export const SHOP_PRICE_SCALE = 1.0;
export const PRICE_GROWTH_PER_SECTION = 1.12;
export const ITEM_STACK_PRICE_GROWTH = 0.3;

/** 无尽刷怪权重曲线：每段总权重 = base × growth^extra，窗口固定 */
export const ENDLESS_WEIGHT_BASE = 700;
export const ENDLESS_WEIGHT_GROWTH = 1.05;
/** 所有段共用的固定刷怪参考窗口（只决定密度，阶段仍以权重刷完结束） */
export const SECTION_SPAWN_WINDOW_MS = 22000;

export const MAX_ALIVE = 48;
export const SECTION_CLEANUP_MS = 20000;
export const SPAWN_INTERVAL_MS = 2600;

export const POOL = {
  playerBullets: 256,
  enemyBullets: 1024,
  enemies: 80,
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
