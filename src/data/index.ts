import { ATTACKS } from './attacks';
import { BOSSES, BOSS_ORDER } from './bosses';
import { CRATES } from './crates';
import { ENEMIES, ENEMY_IDS } from './enemies';
import { FORMATIONS, FORMATION_LIST } from './formations';
import { ITEM_LIST } from './items';
import { PATHS } from './paths';
import { REWARD_MUL } from './rewards';
import { SHIPS, SHIP_ORDER } from './ships';
import { STAGES, stageAt } from './stages';
import { WEAPONS, WEAPON_IDS } from './weapons';

export { SHIPS, SHIP_ORDER } from './ships';
export { WEAPONS, WEAPON_IDS, AIM_CLASS } from './weapons';
export { ITEMS, ITEM_LIST } from './items';
export { ENEMIES, ENEMY_IDS } from './enemies';
export { ATTACKS, ATTACK_LIST } from './attacks';
export { PATHS, PATH_LIST } from './paths';
export { FORMATIONS, FORMATION_LIST } from './formations';
export { STAGES, stageAt } from './stages';
export { BOSSES, BOSS_ORDER } from './bosses';
export { CRATES } from './crates';
export { REWARD_MUL, rewardMulOf, sectionIndexOf } from './rewards';
export { RARITY_WEIGHTS, rarityWeightsOf, tierCapOf, tierWeightsOf, SLOT_TYPE, WEAPON_SUBPOOL } from './shop';

export const KNOWN_EFFECTS = new Set<string>([
  'pierce',
  'chain',
  'magnet-field',
  'shield',
  'thorns',
  'split',
  'vampiric',
  'echo',
  'drone',
  'blackhole',
  'berserk',
  'slow',
  'crate-guarantee',
  'blood-pact',
  'overclock',
  'kill-heal',
  'impact-blast',
  'orbital',
  'reactive',
  'section-heal',
  'interest',
  'bounty',
]);

export function validateData(): string[] {
  const errors: string[] = [];

  for (const id of SHIP_ORDER) {
    if (!SHIPS[id]) errors.push(`ship 缺失: ${id}`);
  }
  for (const id of WEAPON_IDS) {
    const w = WEAPONS[id];
    if (!w) errors.push(`weapon 缺失: ${id}`);
    else if (w.damage <= 0 || w.cooldownMs <= 0) errors.push(`weapon 数值非法: ${id}`);
  }

  const itemIds = new Set<string>();
  for (const item of ITEM_LIST) {
    if (itemIds.has(item.id)) errors.push(`item id 重复: ${item.id}`);
    itemIds.add(item.id);
    if (item.price < 0) errors.push(`item 价格为负: ${item.id}`);
    if (item.maxStacks <= 0) errors.push(`item 层数非法: ${item.id}`);
    for (const eff of item.effects ?? []) {
      if (!KNOWN_EFFECTS.has(eff.id)) errors.push(`item 引用了未知效果: ${item.id} → ${eff.id}`);
    }
  }

  for (const id of ENEMY_IDS) {
    const e = ENEMIES[id];
    if (!e) {
      errors.push(`enemy 缺失: ${id}`);
      continue;
    }
    if (e.attackId && !ATTACKS[e.attackId]) errors.push(`enemy 攻击缺失: ${id} → ${e.attackId}`);
    if (!PATHS[e.pathId]) errors.push(`enemy 路径缺失: ${id} → ${e.pathId}`);
  }

  for (const f of FORMATION_LIST) {
    if (f.count <= 0) errors.push(`编队人数非法: ${f.id}`);
    if (f.weight <= 0) errors.push(`编队权重非法: ${f.id}`);
    if (!PATHS[f.pathId]) errors.push(`编队路径缺失: ${f.id} → ${f.pathId}`);
    for (const w of f.enemyWeights) {
      if (!ENEMIES[w.enemyId]) errors.push(`编队引用了不存在的敌机: ${f.id} → ${w.enemyId}`);
      if (w.weight <= 0) errors.push(`编队成员权重非法: ${f.id}`);
    }
  }

  for (const stage of STAGES) {
    for (const section of stage.sections) {
      if (section.quota <= 0) errors.push(`配额非法: 第 ${stage.id} 关`);
      if (section.spawnDurationMs <= 0) errors.push(`段时长非法: 第 ${stage.id} 关`);
      for (const p of section.formationPool) {
        if (!FORMATIONS[p.formationId]) errors.push(`关卡引用不存在的编队: ${stage.id} → ${p.formationId}`);
        if (p.weight <= 0) errors.push(`关卡编队权重非法: ${stage.id}`);
      }
      if (section.bossId && !BOSSES[section.bossId]) errors.push(`Boss 缺失: ${stage.id}`);
    }
  }

  for (let stageIndex = STAGES.length + 1; stageIndex <= 40; stageIndex += 1) {
    const stage = stageAt(stageIndex, 'endless');
    for (const section of stage.sections) {
      if (section.quota <= 0) errors.push(`无尽配额非法: 第 ${stageIndex} 关`);
      if (section.spawnDurationMs <= 0) errors.push(`无尽段时长非法: 第 ${stageIndex} 关`);
      for (const p of section.formationPool) {
        if (!FORMATIONS[p.formationId]) errors.push(`无尽关卡引用不存在的编队: ${stageIndex} → ${p.formationId}`);
      }
      if (section.bossId && !BOSSES[section.bossId]) errors.push(`无尽 Boss 缺失: ${stageIndex}`);
    }
  }

  for (const id of BOSS_ORDER) {
    const boss = BOSSES[id];
    if (!boss) {
      errors.push(`boss 缺失: ${id}`);
      continue;
    }
    if (boss.hp <= 0) errors.push(`boss hp 非法: ${id}`);
    for (const phase of boss.phases) {
      for (const step of phase.script) {
        if (!ATTACKS[step.attackId]) errors.push(`boss 攻击缺失: ${id} → ${step.attackId}`);
      }
    }
    if (!PATHS[boss.enterPathId]) errors.push(`boss 路径缺失: ${id}`);
    if (boss.motion && (boss.motion.amp <= 0 || boss.motion.speed <= 0)) errors.push(`boss 悬停参数非法: ${id}`);
  }

  if (REWARD_MUL.length !== 15) errors.push(`rewardMul 表长度应为 15，实际 ${REWARD_MUL.length}`);
  for (let i = 1; i < REWARD_MUL.length; i += 1) {
    if (REWARD_MUL[i] < REWARD_MUL[i - 1]) errors.push('rewardMul 表必须单调不减');
  }

  if (CRATES.reduce((s, c) => s + c.weight, 0) <= 0) errors.push('道具箱权重总和必须大于 0');

  return errors;
}

export function assertData(): void {
  const errors = validateData();
  if (errors.length > 0) {
    throw new Error(`数据自检失败:\n- ${errors.join('\n- ')}`);
  }
}
