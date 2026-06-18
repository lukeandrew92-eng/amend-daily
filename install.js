let deferredPrompt = null;
let installListeners = [];

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  deferredPrompt = event;
  installListeners.forEach(fn => fn(true));
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  installListeners.forEach(fn => fn(false));
});

export function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export function canPromptInstall() {
  return Boolean(deferredPrompt);
}

export async function promptInstall() {
  if (!deferredPrompt) return { outcome: 'unavailable' };
  deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  installListeners.forEach(fn => fn(false));
  return choice;
}

export function onInstallAvailabilityChange(fn) {
  installListeners.push(fn);
  return () => { installListeners = installListeners.filter(item => item !== fn); };
}

export async function registerServiceWorker(onUpdateReady = () => {}) {
  if (!('serviceWorker' in navigator)) return { supported: false };
  try {
    const registration = await navigator.serviceWorker.register('./service-worker.js', { scope: './' });
    if (registration.waiting) onUpdateReady(registration);
    registration.addEventListener('updatefound', () => {
      const worker = registration.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) onUpdateReady(registration);
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload());
    return { supported: true, registration };
  } catch (error) {
    return { supported: true, error };
  }
}

export function applyServiceWorkerUpdate(registration) {
  registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}
