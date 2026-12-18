import { registerSW } from 'virtual:pwa-register';

export interface ServiceWorkerCallbacks {
  onUpdateAvailable?: (applyUpdate: () => Promise<void>) => void;
  onOfflineReady?: () => void;
}

export function initServiceWorker(callbacks?: ServiceWorkerCallbacks): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (callbacks?.onUpdateAvailable) {
        callbacks.onUpdateAvailable(() => updateSW(true));
      } else {
        void updateSW(true);
      }
    },
    onOfflineReady() {
      callbacks?.onOfflineReady?.();
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Check for newly deployed service worker updates hourly while online
      window.setInterval(() => {
        if (navigator.onLine) {
          void registration.update();
        }
      }, 60 * 60 * 1000);
    },
  });
}
