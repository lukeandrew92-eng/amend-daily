export function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function safeText(value, max = 10000) {
  return String(value ?? '').replace(/\u0000/g, '').slice(0, max);
}

export function uid(prefix = 'id') {
  if (globalThis.crypto?.randomUUID) return `${prefix}_${crypto.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatLongDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }).format(date);
}

export function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-AU', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

export function formatShortDate(value) {
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? parseDateKey(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short' }).format(date);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

export function hashString(input) {
  let hash = 2166136261;
  for (let i = 0; i < String(input).length; i += 1) {
    hash ^= String(input).charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededIndex(seed, length) {
  if (!length) return 0;
  return hashString(seed) % length;
}

export function downloadText(filename, content, type = 'application/json') {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function daysBetween(a, b) {
  const start = parseDateKey(a);
  const end = parseDateKey(b);
  return Math.round((end - start) / 86400000);
}

export function getStreak(dateKeys = [], todayKey = localDateKey()) {
  const unique = [...new Set(dateKeys)].filter(Boolean).sort();
  if (!unique.length) return { current: 0, longest: 0 };
  let longest = 1;
  let run = 1;
  for (let i = 1; i < unique.length; i += 1) {
    if (daysBetween(unique[i - 1], unique[i]) === 1) run += 1;
    else if (unique[i] !== unique[i - 1]) run = 1;
    longest = Math.max(longest, run);
  }
  let current = 0;
  const set = new Set(unique);
  let cursor = todayKey;
  if (!set.has(cursor)) {
    const yesterday = new Date(parseDateKey(todayKey));
    yesterday.setDate(yesterday.getDate() - 1);
    cursor = localDateKey(yesterday);
  }
  while (set.has(cursor)) {
    current += 1;
    const previous = new Date(parseDateKey(cursor));
    previous.setDate(previous.getDate() - 1);
    cursor = localDateKey(previous);
  }
  return { current, longest };
}

export function focusFirst(container) {
  requestAnimationFrame(() => {
    const target = container?.querySelector('[autofocus], h1, h2, button, input, textarea, select, [tabindex="0"]');
    target?.focus?.({ preventScroll: true });
  });
}

export function truncate(text, max = 120) {
  const value = String(text || '');
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
