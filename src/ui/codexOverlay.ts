import type { BossId, EnemyId, ItemCategory, Rarity, ShipId, WeaponId } from '../types/game';
import { ITEM_LIST } from '../data/items';
import { WEAPONS } from '../data/weapons';
import { SHIPS, SHIP_ORDER } from '../data/ships';
import { ENEMIES, ENEMY_IDS } from '../data/enemies';
import { BOSSES, BOSS_ORDER } from '../data/bosses';
import { BOSS_CODEX, ENEMY_CODEX, ITEM_CODEX, SHIP_CODEX, WEAPON_CODEX, type CodexCopy } from '../data/codex';
import { itemIcon, rarityGem, weaponIcon } from './marks';
import { el } from './dom';

export interface CodexPreviews {
  ships: Partial<Record<ShipId, string>>;
  enemies: Partial<Record<EnemyId, string>>;
  bosses: Partial<Record<BossId, string>>;
}

type TabKey = 'item' | 'weapon' | 'ship' | 'enemy' | 'boss';

const CATEGORY_LABEL: Record<ItemCategory, string> = {
  stat: '数值',
  mechanic: '机制',
  econ: '经济',
  curse: '诅咒',
};

const RARITY_LABEL: Record<Rarity, string> = {
  common: '普通',
  rare: '稀有',
  epic: '史诗',
};

const AIM_LABEL: Record<string, string> = {
  forward: '前向',
  track: '追踪',
  orbit: '环绕',
  radial: '环射',
  sweep: '螺旋',
  shield: '护盾',
};

const ENEMY_TAG: Record<EnemyId, string> = {
  scout: '直线',
  interceptor: '弧线',
  ufo: '正弦漂移',
  gunner: '悬停射击',
  diver: '俯冲',
  bomber: '重装环弹',
  sniper: '远程狙击',
  weaver: '8 字穿梭',
  orbiter: '环形巡航',
  darter: '高速俯冲',
  crusher: '横向扫场',
  mortar: '悬停连发',
  shard: '弧线快攻',
  warden: '扇形封锁',
  hauler: '运输补给',
};

let root: HTMLElement | null = null;

function ensureRoot(): HTMLElement {
  if (root) return root;
  root = el('div', 'overlay codex-overlay');
  document.body.appendChild(root);
  return root;
}

function bodyHtml(copy: CodexCopy): string {
  return `<div class="codex-body-text">
      <p class="codex-lead">${copy.lead}</p>
      <ul class="codex-lines">${copy.lines.map((line) => `<li>${line}</li>`).join('')}</ul>
    </div>`;
}

function textCard(art: string, title: string, tags: string[], copy: CodexCopy): string {
  return `<div class="codex-card">
    <div class="codex-art">${art}</div>
    <div class="codex-info">
      <div class="codex-title"><b>${title}</b>${tags.map((t) => `<span class="codex-tag">${t}</span>`).join('')}</div>
      ${bodyHtml(copy)}
    </div>
  </div>`;
}

function imageCard(src: string | undefined, title: string, tags: string[], copy: CodexCopy): string {
  const art = src
    ? `<img class="codex-img" src="${src}" alt="${title}" loading="lazy">`
    : '<span class="codex-img codex-img-empty"></span>';
  return `<div class="codex-card big">
    <div class="codex-art">${art}</div>
    <div class="codex-info">
      <div class="codex-title"><b>${title}</b>${tags.map((t) => `<span class="codex-tag">${t}</span>`).join('')}</div>
      ${bodyHtml(copy)}
    </div>
  </div>`;
}

function itemsPane(): string {
  const cards = ITEM_LIST.map((it) => {
    const copy = ITEM_CODEX[it.id];
    if (!copy) return '';
    const tags = [`<span class="codex-rarity">${rarityGem(it.rarity)}${RARITY_LABEL[it.rarity]}</span>`, CATEGORY_LABEL[it.category]];
    return textCard(
      `<span class="codex-glyph c-${it.category}">${itemIcon(it.id, 26)}</span>`,
      it.name,
      tags,
      copy,
    );
  }).join('');
  return `<div class="codex-grid">${cards}</div>`;
}

function weaponsPane(): string {
  const cards = (Object.keys(WEAPONS) as WeaponId[])
    .map((id) => {
      const def = WEAPONS[id];
      const copy = WEAPON_CODEX[id];
      const tiers = [1, 2, 3, 4]
        .map(
          (tier) =>
            `<span class="codex-tier ${tier === 4 ? 'on' : ''}">
              <span class="codex-tier-art">${weaponIcon(id, 22, tier)}</span>
              <small>${tier} 阶</small>
            </span>`,
        )
        .join('');
      return `<div class="codex-card codex-weapon">
        <div class="codex-info">
          <div class="codex-title"><b>${def.name}</b><span class="codex-tag">${AIM_LABEL[def.aim] ?? '前向'}</span></div>
          <div class="codex-tiers">${tiers}</div>
          ${bodyHtml(copy)}
        </div>
      </div>`;
    })
    .join('');
  return `<div class="codex-grid">${cards}</div>`;
}

function shipsPane(previews: CodexPreviews): string {
  const cards = SHIP_ORDER.map((id) => {
    const def = SHIPS[id];
    return imageCard(previews.ships[id], def.name, [def.mainWeapon.name], SHIP_CODEX[id]);
  }).join('');
  return `<div class="codex-grid">${cards}</div>`;
}

function enemiesPane(previews: CodexPreviews): string {
  const cards = ENEMY_IDS.map((id) => {
    const def = ENEMIES[id];
    return imageCard(previews.enemies[id], def.name, [ENEMY_TAG[id]], ENEMY_CODEX[id]);
  }).join('');
  return `<div class="codex-grid">${cards}</div>`;
}

function bossesPane(previews: CodexPreviews): string {
  const cards = BOSS_ORDER.map((id) => {
    const def = BOSSES[id];
    return imageCard(previews.bosses[id], def.name, ['3 阶段'], BOSS_CODEX[id]);
  }).join('');
  return `<div class="codex-grid">${cards}</div>`;
}

export function openCodex(previews: CodexPreviews): void {
  const node = ensureRoot();
  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'item', label: '道具', count: ITEM_LIST.length },
    { key: 'weapon', label: '武器', count: Object.keys(WEAPONS).length },
    { key: 'ship', label: '战机', count: SHIP_ORDER.length },
    { key: 'enemy', label: '敌机', count: ENEMY_IDS.length },
    { key: 'boss', label: 'BOSS', count: BOSS_ORDER.length },
  ];

  node.innerHTML = `<div class="modal codex-modal">
    <div class="drawer-head codex-head">
      <h2>图鉴</h2>
      <button class="btn" data-codex-close>关闭</button>
    </div>
    <div class="codex-tabs" role="tablist">
      ${tabs
        .map(
          (t, i) =>
            `<button class="codex-tab ${i === 0 ? 'on' : ''}" data-tab="${t.key}" role="tab" aria-selected="${
              i === 0 ? 'true' : 'false'
            }">${t.label}<span class="codex-count">${t.count}</span></button>`,
        )
        .join('')}
    </div>
    <div class="codex-body">
      <section class="codex-pane" data-pane="item">${itemsPane()}</section>
      <section class="codex-pane" data-pane="weapon" hidden>${weaponsPane()}</section>
      <section class="codex-pane" data-pane="ship" hidden>${shipsPane(previews)}</section>
      <section class="codex-pane" data-pane="enemy" hidden>${enemiesPane(previews)}</section>
      <section class="codex-pane" data-pane="boss" hidden>${bossesPane(previews)}</section>
    </div>
  </div>`;
  node.classList.add('show');

  const tabEls = Array.from(node.querySelectorAll<HTMLElement>('[data-tab]'));
  const panes = Array.from(node.querySelectorAll<HTMLElement>('[data-pane]'));
  const body = node.querySelector<HTMLElement>('.codex-body');

  for (const tab of tabEls) {
    tab.addEventListener('click', () => {
      const key = tab.dataset.tab;
      for (const t of tabEls) {
        const on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      for (const pane of panes) pane.hidden = pane.dataset.pane !== key;
      if (body) body.scrollTop = 0;
    });
  }
  node
    .querySelector<HTMLElement>('[data-codex-close]')
    ?.addEventListener('click', () => node.classList.remove('show'));
}

export function closeCodex(): void {
  root?.classList.remove('show');
}
