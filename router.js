const validRoutes = new Set(['today', 'practice', 'journal', 'progress', 'profile', 'assessment', 'results', 'support', 'privacy', 'debug']);

export function currentRoute() {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
  return validRoutes.has(raw) ? raw : 'today';
}

export function navigate(route, { replace = false } = {}) {
  const target = validRoutes.has(route) ? route : 'today';
  const hash = `#/${target}`;
  if (replace) history.replaceState({}, '', hash);
  else if (location.hash !== hash) history.pushState({}, '', hash);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function startRouter(onRoute) {
  const handler = () => onRoute(currentRoute());
  window.addEventListener('hashchange', handler);
  window.addEventListener('popstate', handler);
  if (!location.hash) navigate('today', { replace: true });
  else handler();
  return () => {
    window.removeEventListener('hashchange', handler);
    window.removeEventListener('popstate', handler);
  };
}
