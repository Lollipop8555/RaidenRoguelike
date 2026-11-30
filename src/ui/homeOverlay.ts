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
  /** 局内机体贴图（data URL），用于首页偶尔飞过的战机 */
  shipArt?: string[];
  soundOn: boolean;
  onToggleSound(): boolean;
}

export function openHome(save: SaveData, handlers: HomeHandlers): void {
  startBackdrop(handlers.shipArt ?? []);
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
  stopBackdrop();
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

// ---------------------------------------------------------------- 首页星空背景

interface BgShip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  scale: number;
  alpha: number;
  img: HTMLImageElement | null;
}

let bgCanvas: HTMLCanvasElement | null = null;
let bgCtx: CanvasRenderingContext2D | null = null;
let bgRaf = 0;
let bgRunning = false;
let bgLast = 0;
let bgSpawnIn = 1600;
let bgStars: { x: number; y: number; r: number; a: number; speed: number }[] = [];
let bgShips: BgShip[] = [];
let bgArt: HTMLImageElement[] = [];
const bgReduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function ensureBackdrop(): void {
  if (bgCanvas) return;
  bgCanvas = document.createElement('canvas');
  bgCanvas.className = 'home-bg';
  document.body.appendChild(bgCanvas);
  bgCtx = bgCanvas.getContext('2d');
  window.addEventListener('resize', resizeBackdrop);
  resizeBackdrop();
}

function resizeBackdrop(): void {
  if (!bgCanvas || !bgCtx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  bgCanvas.width = Math.round(w * dpr);
  bgCanvas.height = Math.round(h * dpr);
  bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const count = Math.min(160, Math.max(60, Math.round((w * h) / 12000)));
  bgStars = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.6 + Math.random() * 1.5,
    a: 0.22 + Math.random() * 0.62,
    speed: 0.006 + Math.random() * 0.03,
  }));
}

function spawnShips(): void {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const fromLeft = Math.random() < 0.5;
  const dir = fromLeft ? 1 : -1;
  const speed = 0.08 + Math.random() * 0.07;
  const vy = (Math.random() - 0.5) * 0.02;
  const y = h * (0.12 + Math.random() * 0.55);
  const count = Math.random() < 0.22 ? 2 : 1;
  const pick = bgArt.length > 0 ? bgArt[Math.floor(Math.random() * bgArt.length)] : null;
  const scale = 0.5 + Math.random() * 0.35;

  for (let i = 0; i < count; i += 1) {
    bgShips.push({
      x: (fromLeft ? -90 : w + 90) - dir * i * 82,
      y: y + i * 18,
      vx: dir * speed,
      vy,
      rot: Math.atan2(vy, dir * speed) + Math.PI / 2,
      scale: scale * (i === 0 ? 1 : 0.8),
      alpha: 0.62 + Math.random() * 0.22,
      img: pick,
    });
  }
}

function drawShip(ctx: CanvasRenderingContext2D, ship: BgShip, size: number): void {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.rot);
  ctx.globalAlpha = ship.alpha;

  // 尾焰
  ctx.globalCompositeOperation = 'lighter';
  const flame = ctx.createRadialGradient(0, size * 0.34, 0, 0, size * 0.34, size * 0.3);
  flame.addColorStop(0, 'rgba(111,227,255,0.34)');
  flame.addColorStop(1, 'rgba(111,227,255,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.4, size * 0.16, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  if (ship.img && ship.img.complete && ship.img.naturalWidth > 0) {
    ctx.drawImage(ship.img, -size / 2, -size / 2, size, size);
  } else {
    ctx.fillStyle = 'rgba(111,227,255,0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -size * 0.32);
    ctx.lineTo(size * 0.18, size * 0.22);
    ctx.lineTo(0, size * 0.1);
    ctx.lineTo(-size * 0.18, size * 0.22);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function bgFrame(now: number): void {
  if (!bgRunning || !bgCtx) return;
  const ctx = bgCtx;
  const dt = Math.min(40, now - (bgLast || now));
  bgLast = now;
  const w = window.innerWidth;
  const h = window.innerHeight;

  ctx.clearRect(0, 0, w, h);
  const base = ctx.createLinearGradient(0, 0, w * 0.3, h);
  base.addColorStop(0, '#060a14');
  base.addColorStop(0.55, '#070d1a');
  base.addColorStop(1, '#04060d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.36, Math.max(w, h) * 0.72);
  glow.addColorStop(0, 'rgba(44,104,160,0.16)');
  glow.addColorStop(1, 'rgba(4,7,14,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  for (const star of bgStars) {
    if (!bgReduced) {
      star.y += star.speed * dt;
      if (star.y > h + 4) {
        star.y = -4;
        star.x = Math.random() * w;
      }
    }
    ctx.globalAlpha = star.a;
    ctx.fillStyle = '#bfe0ff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (!bgReduced) {
    bgSpawnIn -= dt;
    if (bgSpawnIn <= 0) {
      spawnShips();
      bgSpawnIn = 4500 + Math.random() * 5000;
    }
    for (const ship of bgShips) {
      ship.x += ship.vx * dt;
      ship.y += ship.vy * dt;
      drawShip(ctx, ship, 96 * ship.scale);
    }
    bgShips = bgShips.filter((s) => s.x > -180 && s.x < w + 180);
  }

  bgRaf = requestAnimationFrame(bgFrame);
}

export function startBackdrop(shipArt: string[]): void {
  ensureBackdrop();
  if (shipArt.length > 0) {
    bgArt = shipArt.map((url) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      return img;
    });
  }
  if (!bgCanvas) return;
  bgCanvas.style.display = 'block';
  bgRunning = true;
  bgLast = 0;
  bgSpawnIn = 1400;
  bgShips = [];
  resizeBackdrop();
  cancelAnimationFrame(bgRaf);
  bgRaf = requestAnimationFrame(bgFrame);
}

export function stopBackdrop(): void {
  bgRunning = false;
  cancelAnimationFrame(bgRaf);
  bgShips = [];
  if (bgCanvas) bgCanvas.style.display = 'none';
}
