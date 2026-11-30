import type { EffectiveStats, RunState, ShopSlot, WeaponId } from '../types/game';
import { ITEMS } from '../data/items';
import { WEAPONS } from '../data/weapons';
import { rerollCost, sellPriceOf, weaponPriceOf } from '../systems/ShopSystem';
import { statsMarkup } from './panels';
import { el } from './dom';
import { itemIcon, rarityGem, tierPips, weaponIcon } from './marks';
import { hidePopover, showPopover } from './popover';

export interface ShopHandlers {
  onBuy(index: number): void;
  onSell(index: number): void;
  onMerge(index: number): void;
  onLock(index: number): void;
  onReroll(): void;
  onNext(): void;
}

let root: HTMLElement | null = null;
let handlers: ShopHandlers | null = null;
let runRef: RunState | null = null;
let statsRef: EffectiveStats | null = null;
let sectionK = 1;

const AIM_LABEL: Record<string, string> = {
  forward: '前向',
  track: '追踪',
  orbit: '环绕',
  radial: '环射',
  sweep: '螺旋',
  shield: '护盾',
};

const LOCK_ICON = `<svg viewBox="0 0 16 18" width="12" height="14" aria-hidden="true">
  <path class="shackle" d="M4 8V5.4a4 4 0 0 1 8 0V8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>
  <rect x="1.6" y="8" width="12.8" height="8.6" rx="2.2" fill="currentColor"/>
</svg>`;

function ensureRoot(): HTMLElement {
  if (root) return root;
  root = el('div', 'overlay shop');
  const modal = el('div', 'modal shop-modal');
  root.appendChild(modal);
  document.body.appendChild(root);
  return root;
}

// ---------------------------------------------------------------- 气泡内容

function weaponBody(id: WeaponId, tier: number, run: RunState): string {
  const def = WEAPONS[id];
  const owned = run.weapons
    .filter((w) => w.id === id)
    .map((w) => w.tier)
    .sort((a, b) => a - b);
  const ownedRow = owned.length > 0 ? `<div class="pop-row"><span>已持有</span><b>${owned.map((t) => `阶${t}`).join(' · ')}</b></div>` : '';
  if (def.aim === 'shield') {
    return `<div class="pop-title">${weaponIcon(id, 20, tier)}<span>${def.name}</span></div>
      <div class="pop-stats">
        <div><span>护盾面</span><b>${def.projectiles}</b></div>
        <div><span>单面耐久</span><b>${tier}</b></div>
        <div><span>撞击伤害</span><b>${Math.round(def.damage * tier)}</b></div>
        <div><span>恢复</span><b>每段</b></div>
      </div>
      <div class="pop-desc">环绕机体拦截敌弹与敌机，破碎后本段不再恢复</div>${ownedRow}`;
  }
  const dmg = def.damage * Math.pow(1.6, tier - 1);
  const cd = def.cooldownMs * Math.pow(0.9, tier - 1);
  const dps = (dmg * def.projectiles) / (cd / 1000);
  const pierce = def.pierce + (def.aim === 'forward' ? (run.items['pierce-mod'] ?? 0) : 0);
  const dmgText = def.projectiles > 1 ? `${dmg.toFixed(1)}×${def.projectiles}` : dmg.toFixed(1);
  const tag = [
    AIM_LABEL[def.aim] ?? '',
    def.projectiles > 1 ? `${def.spreadDeg}° 扇形` : '',
    def.aim === 'track' ? '自动转向' : '',
  ]
    .filter(Boolean)
    .join(' · ');

  return `<div class="pop-title">${weaponIcon(id, 20, tier)}<span>${def.name}</span></div>
    <div class="pop-stats">
      <div><span>伤害</span><b>${dmgText}</b></div>
      <div><span>冷却</span><b>${(cd / 1000).toFixed(2)}s</b></div>
      <div><span>DPS</span><b>${dps.toFixed(1)}</b></div>
      <div><span>射程</span><b>${def.range}</b></div>
      <div><span>弹速</span><b>${def.speed}</b></div>
      <div><span>穿透</span><b>${pierce}</b></div>
    </div>
    <div class="pop-desc">${tag}</div>${ownedRow}`;
}

function itemBody(id: string, run: RunState): string {
  const def = ITEMS[id];
  if (!def) return '';
  const owned = run.items[id] ?? 0;
  return `<div class="pop-title"><span>${def.name}</span>${rarityGem(def.rarity)}</div>
    <div class="pop-desc">${def.desc}</div>
    <div class="pop-row"><span>持有</span><b>${owned}/${def.maxStacks}</b></div>`;
}

function openWeaponPop(
  id: WeaponId,
  tier: number,
  anchor: HTMLElement,
  opts: { slotIndex?: number; sellIndex?: number; price?: number; mergeAble?: boolean },
): void {
  const run = runRef;
  const stats = statsRef;
  if (!run || !stats) return;

  let html = weaponBody(id, tier, run);
  if (opts.price !== undefined) {
    html += `<div class="pop-row"><span>售价</span><b class="price">◎ ${opts.price}</b></div>`;
  }

  const actions: string[] = [];
  if (opts.slotIndex !== undefined) {
    const poor = stats !== null && run.coins < (opts.price ?? 0);
    actions.push(`<button class="buy" data-pop-buy ${poor ? 'disabled' : ''}>购买</button>`);
  }
  if (opts.mergeAble) {
    actions.push(`<button class="buy btn-merge" data-pop-merge>合并 → 阶 ${tier + 1}</button>`);
  }
  if (opts.sellIndex !== undefined) {
    const refund = sellPriceOf(weaponPriceOf(id, tier, sectionK), stats.recyclePct);
    actions.push(`<button class="sell" data-pop-sell>卖出 +${refund}</button>`);
  }
  if (actions.length > 0) html += `<div class="pop-actions">${actions.join('')}</div>`;

  const node = showPopover(html, anchor);
  node.querySelector('[data-pop-buy]')?.addEventListener('click', () => {
    hidePopover();
    if (opts.slotIndex !== undefined) handlers?.onBuy(opts.slotIndex);
  });
  node.querySelector('[data-pop-merge]')?.addEventListener('click', () => {
    hidePopover();
    if (opts.sellIndex !== undefined) handlers?.onMerge(opts.sellIndex);
  });
  node.querySelector('[data-pop-sell]')?.addEventListener('click', () => {
    hidePopover();
    if (opts.sellIndex !== undefined) handlers?.onSell(opts.sellIndex);
  });
}

function openItemPop(id: string, anchor: HTMLElement, opts: { slotIndex?: number; price?: number }): void {
  const run = runRef;
  if (!run) return;
  let html = itemBody(id, run);
  if (opts.price !== undefined) {
    html += `<div class="pop-row"><span>售价</span><b class="price">◎ ${opts.price}</b></div>`;
  }
  if (opts.slotIndex !== undefined) {
    const poor = run.coins < (opts.price ?? 0);
    html += `<div class="pop-actions"><button class="buy" data-pop-buy ${poor ? 'disabled' : ''}>购买</button></div>`;
  }

  const node = showPopover(html, anchor);
  node.querySelector('[data-pop-buy]')?.addEventListener('click', () => {
    hidePopover();
    if (opts.slotIndex !== undefined) handlers?.onBuy(opts.slotIndex);
  });
}

// ---------------------------------------------------------------- 面板

function cardsHtml(run: RunState): string {
  return (run.shop?.slots ?? [])
    .map((slot, i) => {
      const isWeapon = slot.kind === 'weapon';
      const name = isWeapon ? WEAPONS[slot.id as WeaponId]?.name : ITEMS[slot.id]?.name;
      const itemRarity = ITEMS[slot.id]?.rarity ?? 'common';
      const rarity = isWeapon ? 'weapon' : itemRarity;
      const maxed = !isWeapon && (run.items[slot.id] ?? 0) >= (ITEMS[slot.id]?.maxStacks ?? 1);
      const poor = run.coins < slot.price;
      const upgrade =
        isWeapon &&
        run.weapons.length >= 6 &&
        run.weapons.some((w) => w.id === slot.id && w.tier === slot.tier);
      const def = isWeapon ? WEAPONS[slot.id as WeaponId] : undefined;
      const mergeable =
        isWeapon && slot.tier < 4 && run.weapons.some((w) => w.id === slot.id && w.tier === slot.tier);
      const meta = isWeapon
        ? upgrade
          ? slot.tier >= 4
            ? '已满阶'
            : `合成 → 阶 ${slot.tier + 1}`
          : def?.aim === 'shield'
            ? '环绕拦截 · 每段恢复'
            : [AIM_LABEL[def?.aim ?? 'forward'], def && def.projectiles > 1 ? `${def.projectiles} 弹` : '']
                .filter(Boolean)
                .join(' · ')
        : (ITEMS[slot.id]?.desc ?? '');
      const cls = ['slot-card', `r-${rarity}`, slot.locked && !slot.sold ? 'locked' : '', slot.sold ? 'sold' : '']
        .filter(Boolean)
        .join(' ');

      return `<div class="${cls}" data-card="${i}">
        ${
          slot.sold
            ? ''
            : `<button class="lock ${slot.locked ? 'on' : ''}" data-lock="${i}" aria-label="${slot.locked ? '解锁' : '锁定'}">${LOCK_ICON}</button>`
        }
        <div class="slot-head">
          ${
            isWeapon
              ? `<span class="slot-icon ${mergeable ? 'mergeable' : ''}" title="${
                  mergeable ? `已持有同阶，可合成 → 阶 ${slot.tier + 1}` : `在售阶 ${slot.tier}`
                }">${weaponIcon(slot.id as WeaponId, 22, slot.tier)}${tierPips(slot.tier)}</span>`
              : ''
          }
          <span class="slot-name">${name ?? slot.id}</span>
          ${isWeapon ? '' : rarityGem(itemRarity)}
        </div>
        <div class="slot-meta">${meta}</div>
        <div class="slot-foot">
          <span class="price ${poor && !slot.sold ? 'poor' : ''}">◎ ${slot.price}</span>
          <button class="buy" data-buy="${i}" ${slot.sold || maxed || poor ? 'disabled' : ''}>${slot.sold ? '已售' : maxed ? '满层' : '购买'}</button>
        </div>
      </div>`;
    })
    .join('');
}

function ownedWeaponsHtml(run: RunState): string {
  if (run.weapons.length === 0) return `<div class="panel weapons-panel"><h4>武器</h4><p class="muted">—</p></div>`;
  const tiles = run.weapons
    .map(
      (w, i) => `<button class="wslot" data-own-weapon="${i}">
        <span class="wicon">${weaponIcon(w.id, 24, w.tier)}</span>
        <span class="wname">${WEAPONS[w.id].name}</span>
        ${tierPips(w.tier)}
      </button>`,
    )
    .join('');
  return `<div class="panel weapons-panel"><h4>武器 ${run.weapons.length}/6</h4><div class="weapon-grid">${tiles}</div></div>`;
}

function ownedItemsHtml(run: RunState): string {
  const entries = Object.entries(run.items).filter(([, n]) => n > 0);
  if (entries.length === 0) return `<div class="panel items-panel"><h4>道具</h4><p class="muted">—</p></div>`;
  const tiles = entries
    .map(([id, n]) => {
      const def = ITEMS[id];
      return `<div class="islot c-${def?.category ?? 'stat'}" data-own-item="${id}" title="${def?.name ?? id}">
        <span class="iicon">${itemIcon(id, 22)}</span>
        <span class="iname">${def?.name ?? id}</span>
        <b class="icount">${n}</b>
      </div>`;
    })
    .join('');
  return `<div class="panel items-panel"><h4>道具 ${entries.length}</h4><div class="item-grid">${tiles}</div></div>`;
}

function render(): void {
  const rootEl = ensureRoot();
  const run = runRef;
  const stats = statsRef;
  if (!run || !stats || !run.shop) return;

  hidePopover();

  const shop = run.shop;
  const allSold = shop.slots.every((s) => s.sold);
  const cost = allSold ? 0 : rerollCost(sectionK, shop.rerolls);

  rootEl.querySelector('.modal')!.innerHTML = `
    <div class="shop-head">
      <h2>商店</h2>
      <span class="shop-meta">${run.mode === 'endless' ? '无尽 · ' : ''}第 ${run.stageIndex} 关 · 段 ${run.sectionIndex}</span>
    </div>
    <div class="shop-body">
      <div class="shop-cards">${cardsHtml(run)}</div>
      ${ownedWeaponsHtml(run)}
      ${statsMarkup(stats, 'stats-panel')}
      ${ownedItemsHtml(run)}
    </div>
    <div class="shop-foot">
      <span class="coins">◎ ${run.coins}</span>
      <div class="foot-actions">
        <button class="btn" data-reroll ${run.coins < cost ? 'disabled' : ''}>刷新<span class="cost">${cost === 0 ? '免费' : `◎ ${cost}`}</span></button>
        <button class="btn btn-primary" data-next>下一段</button>
      </div>
    </div>
  `;

  rootEl.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
    card.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.closest('button')) return;
      const i = Number(card.dataset.card);
      const slot: ShopSlot | undefined = run.shop?.slots[i];
      if (!slot) return;
      if (slot.kind === 'weapon') {
        openWeaponPop(slot.id as WeaponId, slot.tier, card, { slotIndex: i, price: slot.price });
      } else {
        openItemPop(slot.id, card, { slotIndex: i, price: slot.price });
      }
    });
  });

  rootEl.querySelectorAll<HTMLElement>('[data-own-weapon]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const i = Number(tile.dataset.ownWeapon);
      const w = run.weapons[i];
      if (!w) return;
      const mergeAble =
        w.tier < 4 && run.weapons.some((x, j) => j !== i && x.id === w.id && x.tier === w.tier);
      openWeaponPop(w.id, w.tier, tile, { sellIndex: i, mergeAble });
    });
  });

  rootEl.querySelectorAll<HTMLElement>('[data-own-item]').forEach((tile) => {
    tile.addEventListener('click', () => {
      const id = tile.dataset.ownItem;
      if (id) openItemPop(id, tile, {});
    });
  });

  rootEl.querySelectorAll<HTMLElement>('[data-buy]').forEach((btn) => {
    btn.addEventListener('click', () => handlers?.onBuy(Number(btn.dataset.buy)));
  });
  rootEl.querySelectorAll<HTMLElement>('[data-lock]').forEach((btn) => {
    btn.addEventListener('click', () => handlers?.onLock(Number(btn.dataset.lock)));
  });
  rootEl.querySelector<HTMLElement>('[data-reroll]')?.addEventListener('click', () => handlers?.onReroll());
  rootEl.querySelector<HTMLElement>('[data-next]')?.addEventListener('click', () => handlers?.onNext());
}

export function openShop(run: RunState, stats: EffectiveStats, section: number, h: ShopHandlers): void {
  runRef = run;
  statsRef = stats;
  sectionK = section;
  handlers = h;
  ensureRoot().classList.add('show');
  render();
}

export function refreshShop(run: RunState, stats: EffectiveStats): void {
  runRef = run;
  statsRef = stats;
  render();
}

export function closeShop(): void {
  hidePopover();
  root?.classList.remove('show');
}
