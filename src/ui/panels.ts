import type { EffectiveStats, RunState } from '../types/game';
import { SHIPS } from '../data/ships';
import { ITEMS } from '../data/items';
import { WEAPONS } from '../data/weapons';
import { layout } from './layout';
import { clear, el, fmt, pct } from './dom';
import { itemIcon, tierPips, weaponIcon } from './marks';

const STAT_ROWS: { key: keyof EffectiveStats; label: string; kind: 'int' | 'pct' | 'num' }[] = [
  { key: 'maxHp', label: '生命上限', kind: 'int' },
  { key: 'moveSpeed', label: '移速', kind: 'int' },
  { key: 'damagePct', label: '伤害加成', kind: 'pct' },
  { key: 'attackSpeedPct', label: '攻速加成', kind: 'pct' },
  { key: 'projectileCount', label: '额外弹道', kind: 'int' },
  { key: 'pickupRange', label: '拾取范围', kind: 'int' },
  { key: 'critChance', label: '暴击率', kind: 'pct' },
  { key: 'critMult', label: '暴击伤害', kind: 'num' },
  { key: 'luck', label: '幸运', kind: 'int' },
  { key: 'coinGainPct', label: '金币加成', kind: 'pct' },
  { key: 'crateChancePct', label: '箱子概率', kind: 'pct' },
];

export function statsMarkup(stats: EffectiveStats, extraClass = ''): string {
  const rows = STAT_ROWS.map((row) => {
    const raw = stats[row.key];
    const value = row.kind === 'pct' ? pct(raw) : row.kind === 'num' ? raw.toFixed(2) : String(Math.round(raw));
    return `<div class="stat"><span>${row.label}</span><b>${value}</b></div>`;
  }).join('');
  return `<div class="panel ${extraClass}"><h4>属性</h4><div class="stat-grid">${rows}</div></div>`;
}

export function weaponsMarkup(run: RunState): string {
  const ship = SHIPS[run.shipId];
  const mainMul = Math.pow(1.25, Math.max(0, run.stageIndex - 1));
  const tiles = run.weapons
    .map((w) => {
      const def = WEAPONS[w.id];
      return `<div class="wslot"><span class="wicon">${weaponIcon(w.id, 24)}</span>
        <span class="wname">${def.name}</span>${tierPips(w.tier)}</div>`;
    })
    .join('');
  const empty = Array.from({ length: Math.max(0, 6 - run.weapons.length) }, () => '<div class="wslot empty"></div>').join('');

  return `<div class="panel">
    <h4>武器 ${run.weapons.length}/6</h4>
    <div class="weapon-grid static">${tiles}${empty}</div>
    <div class="main-weapon"><span>主武器 · ${ship.mainWeapon.name}</span><b>×${mainMul.toFixed(2)}</b></div>
  </div>`;
}

export function itemsMarkup(run: RunState): string {
  const entries = Object.entries(run.items).filter(([, n]) => n > 0);
  if (entries.length === 0) return `<div class="panel"><h4>道具</h4><p class="muted">—</p></div>`;

  const tiles = entries
    .map(([id, n]) => {
      const def = ITEMS[id];
      const cat = def?.category ?? 'stat';
      return `<div class="islot c-${cat}" title="${def?.name ?? id}：${def?.desc ?? ''}">
        <span class="iicon">${itemIcon(id, 22)}</span>
        <span class="iname">${def?.name ?? id}</span>
        <b class="icount">${n}</b>
      </div>`;
    })
    .join('');

  return `<div class="panel"><h4>道具 ${entries.length}</h4><div class="item-grid">${tiles}</div></div>`;
}

export function renderSidePanels(run: RunState, stats: EffectiveStats): void {
  const left = layout.sideLeft;
  const right = layout.sideRight;
  clear(left);
  clear(right);
  left.innerHTML = statsMarkup(stats) + itemsMarkup(run);
  right.innerHTML = weaponsMarkup(run);

  const scoreLine = el('div', 'panel');
  scoreLine.innerHTML = `<h4>本局</h4>
    <div class="stat"><span>得分</span><b>${fmt(run.score)}</b></div>
    <div class="stat"><span>击杀</span><b>${run.kills}</b></div>
    <div class="stat"><span>金币</span><b>${run.coins}</b></div>
    <p class="muted small">WASD / 方向键移动 · Esc 暂停</p>`;
  right.appendChild(scoreLine);
}
