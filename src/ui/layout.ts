import { GAME_H, GAME_W } from '../config/gameConfig';

export type LayoutMode = 'sidebars' | 'docks' | 'compact' | 'rotate';

export interface LayoutInfo {
  mode: LayoutMode;
  /** 画布显示比例对应的世界尺寸（逻辑像素） */
  worldW: number;
  worldH: number;
  /** 画布在页面上的 CSS 尺寸 */
  cssW: number;
  cssH: number;
  /** 可玩区中心相对世界原点的偏移 */
  offX: number;
  offY: number;
}

const PLAY_ASPECT = GAME_W / GAME_H;
/** 宽屏最多把可视区扩到 4:3（左右留星空） */
const MAX_WORLD_W = Math.round(GAME_H * (4 / 3));
/** 竖屏最多把可视区扩到 9:23 */
const MAX_WORLD_H = Math.round(GAME_W * (23 / 9));
const SIDE_RESERVE = 560;
const DOCK_RESERVE = 112;

function worldFor(aspect: number): { w: number; h: number } {
  if (aspect >= PLAY_ASPECT) {
    return { w: Math.min(MAX_WORLD_W, Math.max(GAME_W, Math.round(GAME_H * aspect))), h: GAME_H };
  }
  return { w: GAME_W, h: Math.min(MAX_WORLD_H, Math.max(GAME_H, Math.round(GAME_W / aspect))) };
}

export class Layout {
  readonly stage: HTMLElement;
  readonly gameEl: HTMLElement;
  readonly dockTop: HTMLElement;
  readonly dockBottom: HTMLElement;
  readonly sideLeft: HTMLElement;
  readonly sideRight: HTMLElement;
  readonly uiEl: HTMLElement;
  readonly rotateHint: HTMLElement;

  info: LayoutInfo = {
    mode: 'compact',
    worldW: GAME_W,
    worldH: GAME_H,
    cssW: GAME_W,
    cssH: GAME_H,
    offX: 0,
    offY: 0,
  };

  mode: LayoutMode = 'compact';
  private forceCompact = false;
  private listener: ((info: LayoutInfo) => void) | null = null;
  private observer: ResizeObserver | null = null;

  constructor() {
    this.stage = document.getElementById('stage') as HTMLElement;
    this.gameEl = document.getElementById('game') as HTMLElement;
    this.dockTop = document.getElementById('dock-top') as HTMLElement;
    this.dockBottom = document.getElementById('dock-bottom') as HTMLElement;
    this.sideLeft = document.getElementById('side-left') as HTMLElement;
    this.sideRight = document.getElementById('side-right') as HTMLElement;
    this.uiEl = document.getElementById('ui') as HTMLElement;
    this.rotateHint = document.getElementById('rotate-hint') as HTMLElement;

    document.getElementById('rotate-continue')?.addEventListener('click', () => {
      this.forceCompact = true;
      this.rotateHint.hidden = true;
      this.apply();
    });
  }

  onChange(fn: (info: LayoutInfo) => void): void {
    this.listener = fn;
    fn(this.info);
  }

  start(): void {
    this.observer = new ResizeObserver(() => this.apply());
    this.observer.observe(this.stage);
    window.addEventListener('orientationchange', () => this.apply());
    this.apply();
    window.setTimeout(() => this.apply(), 80);
  }

  private apply(): void {
    const cs = getComputedStyle(this.stage);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const W = Math.max(1, this.stage.clientWidth - padX);
    const H = Math.max(1, this.stage.clientHeight - padY);

    const fine = window.matchMedia('(pointer: fine)').matches;
    const coarse = !fine;
    const phoneSized = Math.min(W, H) < 700;

    let mode: LayoutMode = 'compact';
    if (coarse && W > H && phoneSized && !this.forceCompact) {
      mode = 'rotate';
    }

    let availW = W;
    let availH = H;
    let world = worldFor(availW / availH);
    let scale = Math.min(availW / world.w, availH / world.h);
    let cssW = world.w * scale;
    let cssH = world.h * scale;
    let slackX = W - cssW;
    let slackY = H - cssH;

    if (mode !== 'rotate') {
      if (fine && slackX >= 420) {
        mode = 'sidebars';
        availW = W - Math.min(SIDE_RESERVE, slackX);
        world = worldFor(availW / availH);
        scale = Math.min(availW / world.w, availH / world.h);
        cssW = world.w * scale;
        cssH = world.h * scale;
        slackY = H - cssH;
      } else if (slackY >= DOCK_RESERVE) {
        mode = 'docks';
        availH = H - DOCK_RESERVE;
        world = worldFor(availW / availH);
        scale = Math.min(availW / world.w, availH / world.h);
        cssW = world.w * scale;
        cssH = world.h * scale;
      }
    }

    const worldW = Math.round(world.w);
    const worldH = Math.round(world.h);
    const info: LayoutInfo = {
      mode,
      worldW,
      worldH,
      cssW: Math.round(cssW),
      cssH: Math.round(cssH),
      offX: Math.round((worldW - GAME_W) / 2),
      offY: Math.round((worldH - GAME_H) / 2),
    };

    this.info = info;
    this.gameEl.style.width = `${info.cssW}px`;
    this.gameEl.style.height = `${info.cssH}px`;

    const s = info.cssW / info.worldW;
    this.gameEl.style.setProperty('--play-x', `${Math.round(info.offX * s)}px`);
    this.gameEl.style.setProperty('--play-y', `${Math.round(info.offY * s)}px`);
    this.gameEl.style.setProperty('--play-w', `${Math.round(GAME_W * s)}px`);
    this.gameEl.style.setProperty('--play-h', `${Math.round(GAME_H * s)}px`);

    this.rotateHint.hidden = mode !== 'rotate';
    if (this.mode !== mode) {
      this.mode = mode;
      this.stage.dataset.layout = mode;
    }
    this.listener?.(info);
  }
}

export const layout = new Layout();
