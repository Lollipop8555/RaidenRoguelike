let pop: HTMLElement | null = null;
let onOutside: ((e: MouseEvent) => void) | null = null;
let onKey: ((e: KeyboardEvent) => void) | null = null;

export function showPopover(html: string, anchor: HTMLElement): HTMLElement {
  hidePopover();
  if (!pop) {
    pop = document.createElement('div');
    pop.className = 'pop';
    document.body.appendChild(pop);
  }
  pop.innerHTML = html;
  pop.classList.add('show');
  place(anchor);

  onOutside = (e: MouseEvent) => {
    if (pop && !pop.contains(e.target as Node)) hidePopover();
  };
  onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') hidePopover();
  };
  window.setTimeout(() => {
    if (onOutside) document.addEventListener('mousedown', onOutside);
    if (onKey) document.addEventListener('keydown', onKey);
  }, 0);

  return pop;
}

export function hidePopover(): void {
  if (onOutside) document.removeEventListener('mousedown', onOutside);
  if (onKey) document.removeEventListener('keydown', onKey);
  onOutside = null;
  onKey = null;
  pop?.classList.remove('show');
}

export function isPopoverOpen(): boolean {
  return pop?.classList.contains('show') ?? false;
}

function place(anchor: HTMLElement): void {
  if (!pop) return;
  const a = anchor.getBoundingClientRect();
  const p = pop.getBoundingClientRect();
  let left = a.left + a.width / 2 - p.width / 2;
  let top = a.bottom + 10;

  if (top + p.height > window.innerHeight - 8) top = a.top - p.height - 10;
  if (top < 8) top = 8;
  left = Math.max(8, Math.min(window.innerWidth - p.width - 8, left));

  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}
