import type { RunMode, SaveData } from '../types/game';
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
let confirmNewRun: HTMLElement | null = null;

function ensureHome(): HTMLElement {
  if (home) return home;
  home = el('div', 'overlay home-overlay');
  document.body.appendChild(home);
  return home;
}

export interface HomeHandlers {
  onStart(mode: RunMode): void;
  onContinue?(): void;
  onCodex(): void;
  resumeLabel?: string;
  soundOn: boolean;
  onToggleSound(): boolean;
}

export function openHome(save: SaveData, handlers: HomeHandlers): void {
  const node = ensureHome();
  const hasRun = typeof handlers.onContinue === 'function';
  node.innerHTML = `<div class="home">
    <div class="home-logo">
      ${LOGO}
      <div class="home-title">
        <h1>深空突袭</h1>
        <p>DEEP SPACE RAID</p>
      </div>
    </div>
    <div class="home-menu">
      ${
        hasRun
          ? `<button class="btn btn-primary home-btn" data-continue>继续游戏${
              handlers.resumeLabel ? `<span class="home-btn-sub">${handlers.resumeLabel}</span>` : ''
            }</button>`
          : ''
      }
      <button class="btn ${hasRun ? '' : 'btn-primary'} home-btn" data-start>开始游戏</button>
      <button class="btn home-btn" data-endless>无尽模式</button>
      <button class="btn home-btn" data-codex>图鉴</button>
      <button class="btn home-btn" data-records>历史战绩</button>
      <button class="btn home-btn" data-settings>设置</button>
    </div>
    <div class="home-foot">
      <div>普通 · 最佳 ${Math.round(save.bestScore).toLocaleString('en-US')} 分 · 最远第 ${save.bestStage} 关 · ${save.totalRuns} 局</div>
      <div>无尽 · ${save.endlessBestStage > 0 ? `最远第 ${save.endlessBestStage} 关` : '未挑战'} · ${save.endlessTotalRuns} 局</div>
    </div>
  </div>`;
  node.classList.add('show');

  node.querySelector<HTMLElement>('[data-continue]')?.addEventListener('click', () => handlers.onContinue?.());
  node.querySelector<HTMLElement>('[data-start]')?.addEventListener('click', () => {
    if (hasRun) openNewRunConfirm(handlers, 'normal');
    else handlers.onStart('normal');
  });
  node.querySelector<HTMLElement>('[data-endless]')?.addEventListener('click', () => {
    if (hasRun) openNewRunConfirm(handlers, 'endless');
    else handlers.onStart('endless');
  });
  node.querySelector<HTMLElement>('[data-codex]')?.addEventListener('click', () => handlers.onCodex());
  node.querySelector<HTMLElement>('[data-records]')?.addEventListener('click', () => openRecords(save));
  node.querySelector<HTMLElement>('[data-settings]')?.addEventListener('click', () =>
    openSettings(handlers.soundOn, handlers.onToggleSound),
  );
}

export function closeHome(): void {
  home?.classList.remove('show');
  confirmNewRun?.classList.remove('show');
}

function ensurePanel(kind: 'records' | 'settings' | 'confirm'): HTMLElement {
  const existing = kind === 'records' ? records : kind === 'settings' ? settings : confirmNewRun;
  if (existing) return existing;
  const node = el('div', 'overlay panel-overlay');
  document.body.appendChild(node);
  if (kind === 'records') records = node;
  else if (kind === 'settings') settings = node;
  else confirmNewRun = node;
  return node;
}

/** 首页开始新局（普通 / 无尽）在存在未完成进度时的二次确认。 */
function openNewRunConfirm(handlers: HomeHandlers, mode: RunMode): void {
  const node = ensurePanel('confirm');
  const modeName = mode === 'endless' ? '无尽模式' : '普通模式';
  node.innerHTML = `<div class="modal" style="max-width:400px">
    <h2>开始新的一局？</h2>
    <p class="sub">模式：${modeName}</p>
    <p class="sub">当前进度：${handlers.resumeLabel ?? '商店结算中'}。开始新局会清除这份进度。</p>
    <div class="foot-actions" style="margin-top:8px">
      <button class="btn" data-cancel>取消</button>
      <button class="btn btn-warn" data-discard>放弃进度</button>
    </div>
  </div>`;
  node.classList.add('show');
  node.querySelector<HTMLElement>('[data-cancel]')?.addEventListener('click', () => node.classList.remove('show'));
  node.querySelector<HTMLElement>('[data-discard]')?.addEventListener('click', () => {
    node.classList.remove('show');
    handlers.onStart(mode);
  });
}

export function openRecords(save: SaveData): void {
  const node = ensurePanel('records');
  node.innerHTML = `<div class="modal" style="max-width:460px">
    <div class="drawer-head"><h2>历史战绩</h2><button class="btn" data-close>关闭</button></div>
    <h3 class="record-title">普通模式</h3>
    <div class="result-grid">
      <div class="cell"><span>最佳得分</span><b>${Math.round(save.bestScore).toLocaleString('en-US')}</b></div>
      <div class="cell"><span>最远关卡</span><b>第 ${save.bestStage} 关</b></div>
      <div class="cell"><span>最多击杀</span><b>${save.bestKills}</b></div>
      <div class="cell"><span>总局数</span><b>${save.totalRuns}</b></div>
    </div>
    <h3 class="record-title">无尽模式</h3>
    <div class="result-grid">
      <div class="cell"><span>最高关卡</span><b>${save.endlessBestStage > 0 ? `第 ${save.endlessBestStage} 关` : '—'}</b></div>
      <div class="cell"><span>最高得分</span><b>${Math.round(save.endlessBestScore).toLocaleString('en-US')}</b></div>
      <div class="cell"><span>总局数</span><b>${save.endlessTotalRuns}</b></div>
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
  confirmNewRun?.classList.remove('show');
}
