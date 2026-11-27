import type { EffectiveStats, RunState } from '../types/game';
import { itemsMarkup, statsMarkup, weaponsMarkup } from './panels';
import { el } from './dom';

let root: HTMLElement | null = null;
let onCloseCb: (() => void) | null = null;

export function openDrawer(run: RunState, stats: EffectiveStats, onClose?: () => void): void {
  onCloseCb = onClose ?? null;
  if (!root) {
    root = el('div', 'overlay drawer');
    document.body.appendChild(root);
  }
  root.innerHTML = `<div class="modal drawer-body">
    <div class="drawer-head">
      <h2>战况</h2>
      <button class="btn" data-close>关闭</button>
    </div>
    <div class="drawer-grid">
      ${statsMarkup(stats)}
      ${weaponsMarkup(run)}
      ${itemsMarkup(run)}
    </div>
  </div>`;
  root.classList.add('show');
  root.querySelector<HTMLElement>('[data-close]')?.addEventListener('click', closeDrawer);
}

export function closeDrawer(): void {
  root?.classList.remove('show');
  const cb = onCloseCb;
  onCloseCb = null;
  cb?.();
}

export function isDrawerOpen(): boolean {
  return root?.classList.contains('show') ?? false;
}
