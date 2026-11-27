import type { SaveData } from '../types/game';
import { el } from './dom';

const LOGO = `<svg viewBox="0 0 96 96" width="72" height="72" aria-hidden="true">
  <g fill="none" stroke="#6fe3ff" stroke-width="3">
    <polygon points="48,6 82,27 82,69 48,90 14,69 14,27"/>
    <polygon points="48,24 68,36 68,60 48,72 28,60 28,36" stroke-opacity="0.55"/>
  </g>
  <g fill="#6fe3ff">
    <polygon points="48,34 58,48 48,62 38,48"/>
    <circle cx="48" cy="6" r="3.2"/>
    <circle cx="82" cy="69" r="2.4"/>
    <circle cx="14" cy="69" r="2.4"/>
  </g>
</svg>`;

let home: HTMLElement | null = null;
let records: HTMLElement | null = null;
let settings: HTMLElement | null = null;

function ensureHome(): HTMLElement {
  if (home) return home;
  home = el('div', 'overlay home-overlay');
  document.body.appendChild(home);
  return home;
}

export interface HomeHandlers {
  onStart(): void;
  soundOn: boolean;
  onToggleSound(): boolean;
}

export function openHome(save: SaveData, handlers: HomeHandlers): void {
  const node = ensureHome();
  node.innerHTML = `<div class="home">
    <div class="home-logo">
      ${LOGO}
      <div class="home-title">
        <h1>深空突袭</h1>
        <p>DEEP SPACE RAID</p>
      </div>
    </div>
    <div class="home-menu">
      <button class="btn btn-primary home-btn" data-start>开始游戏</button>
      <button class="btn home-btn" data-records>历史战绩</button>
      <button class="btn home-btn" data-settings>设置</button>
    </div>
    <div class="home-foot">
      最佳 ${Math.round(save.bestScore).toLocaleString('en-US')} 分 ·
      最远第 ${save.bestStage} 关 · 已进行 ${save.totalRuns} 局
    </div>
  </div>`;
  node.classList.add('show');

  node.querySelector<HTMLElement>('[data-start]')?.addEventListener('click', () => handlers.onStart());
  node.querySelector<HTMLElement>('[data-records]')?.addEventListener('click', () => openRecords(save));
  node.querySelector<HTMLElement>('[data-settings]')?.addEventListener('click', () =>
    openSettings(handlers.soundOn, handlers.onToggleSound),
  );
}

export function closeHome(): void {
  home?.classList.remove('show');
}

function ensurePanel(kind: 'records' | 'settings'): HTMLElement {
  const existing = kind === 'records' ? records : settings;
  if (existing) return existing;
  const node = el('div', 'overlay panel-overlay');
  document.body.appendChild(node);
  if (kind === 'records') records = node;
  else settings = node;
  return node;
}

export function openRecords(save: SaveData): void {
  const node = ensurePanel('records');
  node.innerHTML = `<div class="modal" style="max-width:420px">
    <div class="drawer-head"><h2>历史战绩</h2><button class="btn" data-close>关闭</button></div>
    <div class="result-grid">
      <div class="cell"><span>最佳得分</span><b>${Math.round(save.bestScore).toLocaleString('en-US')}</b></div>
      <div class="cell"><span>最远关卡</span><b>第 ${save.bestStage} 关</b></div>
      <div class="cell"><span>最多击杀</span><b>${save.bestKills}</b></div>
      <div class="cell"><span>总局数</span><b>${save.totalRuns}</b></div>
    </div>
  </div>`;
  node.classList.add('show');
  node.querySelector<HTMLElement>('[data-close]')?.addEventListener('click', () => node.classList.remove('show'));
}

export function openSettings(soundOn: boolean, onToggleSound: () => boolean): void {
  const node = ensurePanel('settings');
  node.innerHTML = `<div class="modal" style="max-width:420px">
    <div class="drawer-head"><h2>设置</h2><button class="btn" data-close>关闭</button></div>
    <div class="settings-row">
      <span>音效</span>
      <button class="btn" data-sound>${soundOn ? '开' : '关'}</button>
    </div>
    <p class="muted small">减少动效会跟随系统设置自动开启。</p>
  </div>`;
  node.classList.add('show');
  node.querySelector<HTMLElement>('[data-close]')?.addEventListener('click', () => node.classList.remove('show'));
  node.querySelector<HTMLElement>('[data-sound]')?.addEventListener('click', (ev) => {
    const on = onToggleSound();
    (ev.currentTarget as HTMLElement).textContent = on ? '开' : '关';
  });
}

export function closePanels(): void {
  records?.classList.remove('show');
  settings?.classList.remove('show');
}
