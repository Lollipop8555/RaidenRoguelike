import type { RunMode, WeaponId } from '../types/game';
import { WEAPONS, WEAPON_IDS } from '../data/weapons';
import { weaponIcon } from '../ui/marks';

export interface GmState {
  active: boolean;
  weapons: { id: WeaponId; tier: number }[];
  invincible: boolean;
  noBreak: boolean;
  stage: number;
  section: number;
  mode: RunMode;
}

export interface GmHooks {
  state(): GmState;
  grant(id: WeaponId, tier: number): void;
  trial(id: WeaponId, tier: number): void;
  clear(): void;
  addCoins(amount: number): void;
  setInvincible(on: boolean): void;
  setNoBreak(on: boolean): void;
  jump(stage: number, section: number): void;
}

let hooks: GmHooks | null = null;
let root: HTMLElement | null = null;
let toggleBtn: HTMLButtonElement | null = null;
let tier = 4;
let visible = false;

function ensureDom(): void {
  if (root && toggleBtn) return;

  root = document.createElement('div');
  root.className = 'gm-panel';
  root.style.display = 'none';
  document.body.appendChild(root);

  toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'gm-toggle';
  toggleBtn.textContent = 'GM';
  toggleBtn.title = 'GM 模式（F2）';
  toggleBtn.addEventListener('click', () => toggle());
  document.body.appendChild(toggleBtn);

  window.addEventListener('keydown', (event) => {
    if (event.key === 'F2') {
      event.preventDefault();
      toggle();
    }
  });
}

function render(): void {
  if (!root || !hooks) return;
  const state = hooks.state();
  const equipped = state.weapons.length
    ? state.weapons
        .map(
          (w, i) =>
            `<span class="gm-chip">${weaponIcon(w.id, 16, w.tier)}<span>${WEAPONS[w.id].name}</span><b>${w.tier} 阶</b><button data-drop="${i}" title="移除">×</button></span>`,
        )
        .join('')
    : '<span class="gm-muted">当前没有武器</span>';

  const rows = WEAPON_IDS.map((id) => {
    const def = WEAPONS[id];
    return `<div class="gm-row">
      <span class="gm-icon">${weaponIcon(id, 20, tier)}</span>
      <span class="gm-name">${def.name}</span>
      <span class="gm-tag">${def.aim === 'shield' ? '护盾' : ''}</span>
      <button data-trial="${id}">试射</button>
      <button data-add="${id}">追加</button>
    </div>`;
  }).join('');

  root.innerHTML = `<div class="gm-head">
      <b>GM · 武器测试</b>
      <button data-close>收起</button>
    </div>
    <div class="gm-tiers">
      <span>外观/试射阶级</span>
      ${[1, 2, 3, 4].map((n) => `<button data-tier="${n}" class="${n === tier ? 'on' : ''}">${n} 阶</button>`).join('')}
    </div>
    <div class="gm-tip">${state.active ? '试射 = 清空武器并只装这一把；追加 = 加进空槽（满槽替换最后一格）。' : '先开始一局，GM 的修改才会生效。'}</div>
    <div class="gm-jump">
      <span>跳到</span>
      <input data-stage type="number" min="1" max="999" value="${state.stage}">
      <span>关</span>
      <input data-section type="number" min="1" max="3" value="${state.section}">
      <span>段</span>
      <button data-jump>跳转</button>
      <span class="gm-muted">${state.mode === 'endless' ? '无尽' : '普通'}</span>
    </div>
    <div class="gm-presets">
      ${[5, 10, 20].map((n) => `<button data-preset="${n}">第 ${n} 关</button>`).join('')}
      <span class="gm-muted">5 关以上自动切无尽内容</span>
    </div>
    <div class="gm-list">${rows}</div>
    <div class="gm-equip">${equipped}</div>
    <div class="gm-foot">
      <button data-clear>清空武器</button>
      <button data-coins>+1000 金币</button>
      <button data-inv class="${state.invincible ? 'on' : ''}">无敌：${state.invincible ? '开' : '关'}</button>
      <button data-nobreak class="${state.noBreak ? 'on' : ''}">武器不坏：${state.noBreak ? '开' : '关'}</button>
    </div>`;

  root.querySelectorAll<HTMLElement>('[data-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      tier = Number(btn.dataset.tier);
      render();
    });
  });
  root.querySelectorAll<HTMLElement>('[data-trial]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks?.trial(btn.dataset.trial as WeaponId, tier);
      render();
    });
  });
  root.querySelectorAll<HTMLElement>('[data-add]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks?.grant(btn.dataset.add as WeaponId, tier);
      render();
    });
  });
  root.querySelectorAll<HTMLElement>('[data-drop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const st = hooks?.state();
      if (!st) return;
      const next = st.weapons.filter((_, i) => String(i) !== btn.dataset.drop);
      hooks?.clear();
      for (const w of next) hooks?.grant(w.id, w.tier);
      render();
    });
  });
  root.querySelector<HTMLElement>('[data-jump]')?.addEventListener('click', () => {
    const stageInput = root?.querySelector<HTMLInputElement>('[data-stage]');
    const sectionInput = root?.querySelector<HTMLInputElement>('[data-section]');
    hooks?.jump(Number(stageInput?.value ?? 1), Number(sectionInput?.value ?? 1));
    render();
  });
  root.querySelectorAll<HTMLElement>('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hooks?.jump(Number(btn.dataset.preset), 1);
      render();
    });
  });
  root.querySelector<HTMLElement>('[data-clear]')?.addEventListener('click', () => {
    hooks?.clear();
    render();
  });
  root.querySelector<HTMLElement>('[data-coins]')?.addEventListener('click', () => {
    hooks?.addCoins(1000);
    render();
  });
  root.querySelector<HTMLElement>('[data-inv]')?.addEventListener('click', () => {
    const on = hooks ? !hooks.state().invincible : false;
    hooks?.setInvincible(on);
    render();
  });
  root.querySelector<HTMLElement>('[data-nobreak]')?.addEventListener('click', () => {
    const on = hooks ? !hooks.state().noBreak : false;
    hooks?.setNoBreak(on);
    render();
  });
  root.querySelector<HTMLElement>('[data-close]')?.addEventListener('click', () => toggle(false));
}

export function mount(h: GmHooks): void {
  ensureDom();
  hooks = h;
  render();
}

export function toggle(force?: boolean): void {
  if (!root || !toggleBtn) return;
  visible = force ?? !visible;
  root.style.display = visible ? 'block' : 'none';
  toggleBtn.classList.toggle('on', visible);
  if (visible) render();
}

export function refresh(): void {
  if (visible) render();
}
