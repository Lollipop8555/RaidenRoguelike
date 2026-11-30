import { registerSW } from 'virtual:pwa-register';

const TOAST_ID = 'pwa-toast';

interface ToastAction {
  label: string;
  run: () => void;
}

interface ToastOptions {
  text: string;
  action?: ToastAction;
  timeout?: number;
}

function dismissToast(): void {
  document.getElementById(TOAST_ID)?.remove();
}

function showToast({ text, action, timeout }: ToastOptions): void {
  dismissToast();

  const el = document.createElement('div');
  el.id = TOAST_ID;
  el.className = 'pwa-toast';
  el.setAttribute('role', 'status');

  const label = document.createElement('span');
  label.className = 'pwa-toast-text';
  label.textContent = text;
  el.appendChild(label);

  if (action) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pwa-toast-action';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      dismissToast();
      action.run();
    });
    el.appendChild(btn);
  }

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'pwa-toast-close';
  close.setAttribute('aria-label', '关闭提示');
  close.textContent = '×';
  close.addEventListener('click', dismissToast);
  el.appendChild(close);

  const host = document.getElementById('app') ?? document.body;
  host.appendChild(el);

  if (timeout && !action) {
    window.setTimeout(() => el.remove(), timeout);
  }
}

/**
 * 注册 Service Worker：首次缓存完成后提示可离线游玩，检测到新版本时提示刷新。
 * 开发环境未开启 devOptions 时，registerSW 为空实现，不会产生副作用。
 */
export function setupPwa(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  let updateSW: ((reloadPage?: boolean) => Promise<void>) | undefined;

  updateSW = registerSW({
    immediate: true,
    onOfflineReady() {
      showToast({ text: '已缓存到本机，断网也能继续玩', timeout: 4000 });
    },
    onNeedRefresh() {
      showToast({
        text: '新版本已就绪',
        action: {
          label: '刷新',
          run: () => {
            void updateSW?.(true);
          },
        },
      });
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      let lastCheck = Date.now();
      const check = (): void => {
        if (Date.now() - lastCheck < 30 * 60 * 1000) return;
        lastCheck = Date.now();
        registration.update().catch(() => {
          /* 离线或网络异常时忽略 */
        });
      };
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
      window.setInterval(check, 30 * 60 * 1000);
    },
  });
}
