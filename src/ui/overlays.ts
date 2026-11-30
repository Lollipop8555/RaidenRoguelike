import type { ResultPayload, RunMode, ShipId } from '../types/game';
import { SHIPS, SHIP_ORDER } from '../data/ships';
import { el } from './dom';

function overlay(id: string): HTMLElement {
  let node = document.getElementById(id);
  if (!node) {
    node = el('div', 'overlay');
    node.id = id;
    document.body.appendChild(node);
  }
  return node;
}

function show(id: string): HTMLElement {
  const node = overlay(id);
  node.classList.add('show');
  return node;
}

function hide(id: string): void {
  document.getElementById(id)?.classList.remove('show');
}

export function openSelect(
  onPick: (id: ShipId) => void,
  best?: { score: number; stage: number },
  previews?: Partial<Record<ShipId, string>>,
  mode: RunMode = 'normal',
): void {
  const node = show('select-overlay');
  const endless = mode === 'endless';
  const cards = SHIP_ORDER.map((id) => {
    const s = SHIPS[id];
    return `<div class="card" data-pick="${id}">
      ${previews?.[id] ? `<img class="ship-preview" src="${previews[id]}" alt="">` : ''}
      <h3>${s.name}</h3>
      <div class="tagline">${s.tagline}</div>
      <div class="kv"><span>生命</span><b>${s.maxHp}</b></div>
      <div class="kv"><span>移速</span><b>${s.moveSpeed}</b></div>
      <div class="kv"><span>主武器</span><b>${s.mainWeapon.name}</b></div>
      <div class="trait">${s.traitText}</div>
      <button class="btn btn-primary" data-pick-btn="${id}">选择</button>
    </div>`;
  }).join('');

  const recordLine = endless
    ? best && best.stage > 0
      ? `无尽最高：第 ${best.stage} 关`
      : ''
    : best && best.score > 0
      ? `历史最佳：${Math.round(best.score).toLocaleString('en-US')} 分 · 最远第 ${best.stage} 关`
      : '';

  node.innerHTML = `<div class="modal">
    <h2>选择机体${endless ? ' · 无尽' : ''}</h2>
    <p class="sub">主武器不占武器槽、不可更换，只随关卡自动增强。开局三选一决定你的最低攻击力。</p>
    ${endless ? '<p class="sub">无尽模式：难度与收益随关卡爬升，阵亡后结算。</p>' : ''}
    ${recordLine ? `<p class="sub">${recordLine}</p>` : ''}
    <div class="cards">${cards}</div>
  </div>`;

  node.querySelectorAll<HTMLElement>('[data-pick-btn]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.pickBtn as ShipId;
      hide('select-overlay');
      onPick(id);
    });
  });
  node.querySelectorAll<HTMLElement>('[data-pick]').forEach((card) => {
    card.addEventListener('click', (ev) => {
      const target = ev.target as HTMLElement;
      if (target.tagName === 'BUTTON') return;
      const id = card.dataset.pick as ShipId;
      hide('select-overlay');
      onPick(id);
    });
  });
}

export interface PauseHandlers {
  onResume(): void;
  onRestart(): void;
  onToggleSound(): boolean;
  onStats(): void;
}

export function openPause(handlers: PauseHandlers, soundOn: boolean): void {
  const node = show('pause-overlay');
  node.innerHTML = `<div class="modal" style="max-width:420px">
    <h2>已暂停</h2>
    <p class="sub">Esc / P 继续</p>
    <div class="cards" style="grid-template-columns:1fr">
      <button class="btn btn-primary" data-resume>继续</button>
      <button class="btn" data-stats>战况</button>
      <button class="btn" data-sound>音效：${soundOn ? '开' : '关'}</button>
      <button class="btn btn-warn" data-restart>重开本局</button>
    </div>
  </div>`;

  node.querySelector<HTMLElement>('[data-resume]')?.addEventListener('click', () => {
    hide('pause-overlay');
    handlers.onResume();
  });
  node.querySelector<HTMLElement>('[data-stats]')?.addEventListener('click', () => handlers.onStats());
  node.querySelector<HTMLElement>('[data-restart]')?.addEventListener('click', () => {
    hide('pause-overlay');
    handlers.onRestart();
  });
  node.querySelector<HTMLElement>('[data-sound]')?.addEventListener('click', (ev) => {
    const on = handlers.onToggleSound();
    (ev.currentTarget as HTMLElement).textContent = `音效：${on ? '开' : '关'}`;
  });
}

export function closePause(): void {
  hide('pause-overlay');
}

export function openResult(payload: ResultPayload, onRestart: () => void, onHome?: () => void): void {
  const node = show('result-overlay');
  const minutes = Math.floor(payload.timeMs / 60000);
  const seconds = Math.floor((payload.timeMs % 60000) / 1000);
  const endless = payload.mode === 'endless';
  const title = endless ? '无尽挑战结束' : payload.win ? '通关！' : '任务失败';
  const sub = endless
    ? `到达第 ${payload.stage} 关 · 段 ${payload.section}`
    : payload.win
      ? '你活过了全部 5 个关卡'
      : `倒在第 ${payload.stage} 关 · 段 ${payload.section}`;
  const cells = endless
    ? [
        ['最远关卡', `第 ${payload.stage} 关`],
        ['最高关卡', `第 ${payload.bestStage} 关`],
        ['得分', Math.round(payload.score).toLocaleString('en-US')],
        ['用时', `${minutes}:${String(seconds).padStart(2, '0')}`],
      ]
    : [
        ['得分', Math.round(payload.score).toLocaleString('en-US')],
        ['历史最高', Math.round(payload.bestScore).toLocaleString('en-US')],
        ['击杀', String(payload.kills)],
        ['用时', `${minutes}:${String(seconds).padStart(2, '0')}`],
      ];
  const beatText = endless ? '★ 最高关卡刷新' : '★ 新纪录';

  node.innerHTML = `<div class="modal" style="max-width:560px">
    <h2>${title}</h2>
    <p class="sub">${sub}</p>
    <div class="result-grid">
      ${cells.map(([label, value]) => `<div class="cell"><span>${label}</span><b>${value}</b></div>`).join('')}
    </div>
    ${payload.isNewBest ? `<p class="new-best">${beatText}</p>` : ''}
    <div class="foot-actions" style="margin-top:8px">
      <button class="btn btn-primary" data-again>再来一局</button>
      ${onHome ? '<button class="btn" data-home>返回主页</button>' : ''}
    </div>
  </div>`;

  node.querySelector<HTMLElement>('[data-again]')?.addEventListener('click', () => {
    hide('result-overlay');
    onRestart();
  });
  node.querySelector<HTMLElement>('[data-home]')?.addEventListener('click', () => {
    hide('result-overlay');
    onHome?.();
  });
}

export function closeResult(): void {
  hide('result-overlay');
}
