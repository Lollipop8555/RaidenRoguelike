import { el } from './dom';

export interface HudState {
  hp: number;
  maxHp: number;
  shield: number;
  coins: number;
  score: number;
  stage: number;
  section: number;
  progress: number;
  endless?: boolean;
}

export interface Hud {
  root: HTMLElement;
  update(state: HudState): void;
  /** 武器条 HTML（图标 + 阶数）；空串时隐藏 */
  setLoadout(html: string): void;
}

export function createHud(): Hud {
  const root = el('div', 'hud');

  const top = el('div', 'hud-top');
  const hpWrap = el('div', 'hud-hp');
  const pips: HTMLElement[] = [];
  for (let i = 0; i < 12; i += 1) {
    const pip = el('i', 'pip');
    pips.push(pip);
    hpWrap.appendChild(pip);
  }
  const shieldTag = el('span', 'hud-shield', '');
  hpWrap.appendChild(shieldTag);

  const meta = el('div', 'hud-meta');
  const waveText = el('span', 'hud-wave', '');
  meta.appendChild(waveText);

  top.appendChild(hpWrap);
  top.appendChild(meta);

  const bar = el('div', 'hud-bar');
  const fill = el('div', 'hud-bar-fill');
  bar.appendChild(fill);

  const bottom = el('div', 'hud-bottom');
  const coins = el('span', 'hud-coins', '');
  const score = el('span', 'hud-score', '');
  bottom.appendChild(coins);
  bottom.appendChild(score);

  const loadout = el('div', 'hud-loadout');
  loadout.style.display = 'none';

  root.appendChild(top);
  root.appendChild(bar);
  root.appendChild(loadout);
  root.appendChild(bottom);

  let lastKey = '';

  const update = (state: HudState): void => {
    const key = `${state.hp}|${state.maxHp}|${state.shield}|${state.coins}|${state.score}|${state.stage}|${state.section}|${state.progress.toFixed(2)}|${state.endless ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    for (let i = 0; i < pips.length; i += 1) {
      const pip = pips[i];
      pip.style.display = i < state.maxHp ? 'block' : 'none';
      pip.className = i < state.hp ? 'pip on' : 'pip';
    }
    shieldTag.textContent = state.shield > 0 ? `盾 ${state.shield}` : '';
    waveText.textContent = `${state.endless ? '无尽 · ' : ''}第 ${state.stage} 关 · 段 ${state.section}/3`;
    fill.style.width = `${Math.max(0, Math.min(1, state.progress)) * 100}%`;
    coins.textContent = `◎ ${Math.round(state.coins)}`;
    score.textContent = `${Math.round(state.score).toLocaleString('en-US')}`;
  };

  const setLoadout = (html: string): void => {
    if (loadout.innerHTML === html) return;
    loadout.innerHTML = html;
    loadout.style.display = html ? 'flex' : 'none';
  };

  return { root, update, setLoadout };
}
