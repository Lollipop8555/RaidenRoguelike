import type { ItemCategory, Rarity, WeaponId } from '../types/game';
import { ITEMS } from '../data/items';

const G = {
  hp: '<g fill="currentColor"><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="4" y="10" width="16" height="4" rx="1"/></g>',
  damage: '<g fill="currentColor"><path d="M12 3l7 8h-4.5v10h-5V11H5z"/></g>',
  rate: '<g fill="currentColor"><rect x="4" y="7" width="3" height="10" rx="1"/><rect x="10.5" y="3" width="3" height="16" rx="1"/><rect x="17" y="9" width="3" height="8" rx="1"/></g>',
  move: '<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h13"/><path d="M11 6l6 6-6 6"/></g>',
  pickup: '<g fill="none" stroke="currentColor" stroke-width="3"><path d="M5 5v7a7 7 0 0 0 14 0V5"/></g>',
  crit: '<g fill="currentColor"><path d="M12 3l7 9-7 9-7-9z"/></g><g fill="#0b1020"><circle cx="12" cy="12" r="2"/></g>',
  multishot: '<g fill="currentColor"><rect x="4" y="4" width="2.6" height="16" rx="1"/><rect x="10.7" y="4" width="2.6" height="16" rx="1"/><rect x="17.4" y="4" width="2.6" height="16" rx="1"/></g>',
  luck: '<g fill="currentColor"><path d="M12 3l2.6 5.6 6.4.8-4.7 4.3 1.3 6.2-5.6-3-5.6 3 1.3-6.2L3 9.4l6.4-.8z"/></g>',
  coin: '<g fill="currentColor"><path d="M12 2l8 5v10l-8 5-8-5V7z"/></g><g fill="#0b1020"><path d="M12 7.5l4 4.5-4 4.5-4-4.5z"/></g>',
  crate: '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/></g>',
  recycle: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9a8 8 0 0 1 13-2"/><path d="M19 15a8 8 0 0 1-13 2"/><path d="M18 4v4h-4"/><path d="M6 20v-4h4"/></g>',
  pierce: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M2 12h14"/><path d="M13 7l5 5-5 5"/><path d="M7 5v14"/><path d="M17 5v14"/></g>',
  chain: '<g fill="currentColor"><circle cx="5.5" cy="12" r="2.4"/><circle cx="12" cy="12" r="2.4"/><circle cx="18.5" cy="12" r="2.4"/></g><g stroke="currentColor" stroke-width="1.6"><path d="M7.9 12h1.7M14.4 12h1.7"/></g>',
  shield: '<g fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/></g>',
  thorns: '<g fill="currentColor"><path d="M12 2l2.1 5.6 5.9-1.7-3 5 4.9 3.4-5.9 1 1 5.9-5-3.4-5 3.4 1-5.9-5.9-1L5 10.9 2 5.9l5.9 1.7z"/></g>',
  split: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 21v-9"/><path d="M12 12L5 4"/><path d="M12 12l7-8"/></g>',
  vampiric: '<g fill="currentColor"><path d="M12 2c4 6 7 9 7 12a7 7 0 0 1-14 0c0-3 3-6 7-12z"/></g>',
  echo: '<g fill="none" stroke="currentColor" stroke-width="2"><path d="M6 4a9 9 0 0 1 0 16"/><path d="M11 7a5.5 5.5 0 0 1 0 10"/></g><g fill="currentColor"><circle cx="17.5" cy="12" r="1.9"/></g>',
  drone: '<g fill="currentColor"><path d="M12 3l5 7H7z"/><circle cx="5" cy="17" r="2"/><circle cx="19" cy="17" r="2"/></g>',
  blackhole: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8.5"/></g>',
  berserk: '<g fill="currentColor"><path d="M12 2l4 7-2 2 4 3-6 8 1-8-3 2z"/></g>',
  slow: '<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 3h12M6 21h12"/><path d="M8 3c0 4 8 5 8 9s-8 5-8 9"/></g>',
  curse: '<g fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20L3 5h18z"/><path d="M8 9l8 7"/></g>',
} as const;

const WEAPON_ICONS: Record<WeaponId, string> = {
  vulcan: '<g fill="currentColor"><rect x="5" y="3" width="3" height="13" rx="1"/><rect x="16" y="3" width="3" height="13" rx="1"/><rect x="4" y="17" width="16" height="3" rx="1"/></g>',
  spread: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21V9"/><path d="M12 15 6 4"/><path d="M12 15l6-11"/></g>',
  laser: '<g fill="currentColor"><rect x="10.5" y="2" width="3" height="16" rx="1"/><circle cx="12" cy="21" r="2"/></g>',
  homing: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19c6 0 4-13 14-13"/><path d="M14 3l4 3-4 3"/></g><g fill="currentColor"><circle cx="4" cy="19" r="1.6"/></g>',
  orbit: '<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8.4" stroke-dasharray="2 3"/></g><g fill="currentColor"><circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="3.6" r="1.8"/><circle cx="12" cy="20.4" r="1.8"/></g>',
  gatling:
    '<g fill="currentColor"><rect x="7.6" y="2" width="2.4" height="15" rx="1"/><rect x="10.8" y="2" width="2.4" height="15" rx="1"/><rect x="14" y="2" width="2.4" height="15" rx="1"/><rect x="5.6" y="16.4" width="12.8" height="4" rx="1.6"/></g>',
  rail: '<g fill="currentColor"><rect x="10.6" y="1" width="2.8" height="20" rx="1.2"/><rect x="6.4" y="11" width="2" height="10" rx="1"/><rect x="15.6" y="11" width="2" height="10" rx="1"/><rect x="4.6" y="20.2" width="14.8" height="2.4" rx="1.2"/></g>',
  missile:
    '<g fill="currentColor"><path d="M6.6 4l1.8 3H4.8z"/><rect x="5.2" y="7" width="2.8" height="9" rx="1"/><path d="M12 1.6l2.2 3.6h-4.4z"/><rect x="10.6" y="5.2" width="2.8" height="10" rx="1"/><path d="M17.4 4l1.8 3h-3.6z"/><rect x="16" y="7" width="2.8" height="9" rx="1"/></g>',
  nova: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3.4M12 18.6V22M2 12h3.4M18.6 12H22M5.2 5.2l2.4 2.4M16.4 16.4l2.4 2.4M18.8 5.2l-2.4 2.4M7.6 16.4l-2.4 2.4"/></g>',
  helix:
    '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19c4 0 4-14 8-14s4 14 8 14"/></g><circle cx="4" cy="19" r="1.8" fill="currentColor"/>',
  sentinel:
    '<g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/></g><g fill="currentColor"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="4" r="1.7"/><circle cx="5" cy="16.5" r="1.7"/><circle cx="19" cy="16.5" r="1.7"/></g>',
  aegis:
    '<g fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2.5l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9v-6z"/></g><g fill="currentColor"><path d="M12 7l3.4 2v4L12 15l-3.4-2V9z"/></g>',
};

const ITEM_GLYPH: Record<string, keyof typeof G> = {
  plating: 'hp',
  'fuel-tank': 'hp',
  'hollow-armor': 'hp',
  bearing: 'rate',
  'cooling-fin': 'rate',
  gyro: 'rate',
  'blood-pact': 'rate',
  'ap-round': 'damage',
  'glass-cannon': 'damage',
  overclock: 'damage',
  turbo: 'move',
  magnet: 'pickup',
  'magnet-field': 'pickup',
  'crate-magnet': 'pickup',
  scope: 'crit',
  'overload-mag': 'multishot',
  'lucky-charm': 'luck',
  'coin-chip': 'coin',
  'golden-touch': 'coin',
  scavenger: 'crate',
  'crate-factory': 'crate',
  recycler: 'recycle',
  'pierce-mod': 'pierce',
  'chain-shot': 'chain',
  'shield-gen': 'shield',
  thorns: 'thorns',
  'split-shot': 'split',
  vampiric: 'vampiric',
  'echo-shot': 'echo',
  'drone-bay': 'drone',
  'black-hole': 'blackhole',
  berserker: 'berserk',
  'time-dilation': 'slow',
  'magnet-core': 'pickup',
  'light-frame': 'move',
  overcharge: 'rate',
  'heavy-slug': 'damage',
  'leech-rounds': 'vampiric',
  'impact-fuse': 'split',
  'orbital-relay': 'echo',
  'reactive-armor': 'thorns',
  'field-repair': 'hp',
  'glass-shield': 'shield',
  'bounty-scanner': 'coin',
  'interest-core': 'coin',
};

let weaponArt: Record<string, string> = {};

/** 战斗场景生成的真实子弹贴图（data URL，按武器:阶级），用于让商店/图鉴与实战所见一致。 */
export function setWeaponArt(art: Record<string, string>): void {
  weaponArt = art;
}

export function weaponIcon(id: WeaponId, size = 24, tier = 4): string {
  const art = weaponArt[`${id}:${tier}`];
  if (art) {
    return `<img class="weapon-art" src="${art}" width="${size}" height="${size}" alt="" draggable="false">`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${WEAPON_ICONS[id] ?? ''}</svg>`;
}

export function itemIcon(id: string, size = 22): string {
  const key = ITEM_GLYPH[id] ?? 'curse';
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${G[key]}</svg>`;
}

export function itemCategoryOf(id: string): ItemCategory {
  return ITEMS[id]?.category ?? 'stat';
}

export function tierPips(tier: number): string {
  return `<span class="pips" aria-label="阶级 ${tier}">${[1, 2, 3, 4]
    .map((i) => `<i class="${i <= tier ? 'on' : ''}"></i>`)
    .join('')}</span>`;
}

export function rarityGem(rarity: Rarity): string {
  return `<span class="gem r-${rarity}"></span>`;
}
