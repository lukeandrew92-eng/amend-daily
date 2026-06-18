import { APP_CONFIG } from './app-config.js';
import { validateImportedState } from './validation.js';
import { safeText } from './utils.js';

export function createDefaultState() {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    profile: {
      name: '',
      reminderTime: APP_CONFIG.defaultReminderTime,
      remindersInterested: false,
      textScale: 1,
      reducedMotion: false,
      theme: 'dark',
      safeAnchor: { word: '', feeling: '', bodyLocation: '', colour: APP_CONFIG.brand.green, statement: '' }
    },
    onboarding: { completed: false, safetyAcknowledged: false, step: 0 },
    assessment: { status: 'not_started', currentIndex: 0, answers: {}, result: null, completedAt: null, version: APP_CONFIG.assessmentVersion },
    daily: { dates: {} },
    messagePrefs: { themeWeights: {}, toneWeights: {} },
    messageHistory: [],
    taskHistory: [],
    journal: [],
    calmEntries: [],
    favouritePracticeIds: [],
    activityDates: [],
    meta: {
      createdAt: now,
      updatedAt: now,
      appVersion: APP_CONFIG.version,
      contentVersion: APP_CONFIG.contentVersion,
      installDismissed: false,
      debugUnlocked: false
    }
  };
}

function mergeState(input) {
  const base = createDefaultState();
  if (!input || typeof input !== 'object') return base;
  return {
    ...base,
    ...input,
    profile: { ...base.profile, ...(input.profile || {}), safeAnchor: { ...base.profile.safeAnchor, ...(input.profile?.safeAnchor || {}) } },
    onboarding: { ...base.onboarding, ...(input.onboarding || {}) },
    assessment: { ...base.assessment, ...(input.assessment || {}), answers: { ...(input.assessment?.answers || {}) } },
    daily: { dates: { ...(input.daily?.dates || {}) } },
    messagePrefs: {
      themeWeights: { ...(input.messagePrefs?.themeWeights || {}) },
      toneWeights: { ...(input.messagePrefs?.toneWeights || {}) }
    },
    messageHistory: Array.isArray(input.messageHistory) ? input.messageHistory.slice(-365) : [],
    taskHistory: Array.isArray(input.taskHistory) ? input.taskHistory.slice(-365) : [],
    journal: Array.isArray(input.journal) ? input.journal : [],
    calmEntries: Array.isArray(input.calmEntries) ? input.calmEntries : [],
    favouritePracticeIds: Array.isArray(input.favouritePracticeIds) ? input.favouritePracticeIds : [],
    activityDates: Array.isArray(input.activityDates) ? input.activityDates : [],
    meta: { ...base.meta, ...(input.meta || {}), appVersion: APP_CONFIG.version, contentVersion: APP_CONFIG.contentVersion }
  };
}

function openDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('IndexedDB unavailable'));
    const request = indexedDB.open(APP_CONFIG.dbName, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(APP_CONFIG.dbStore)) db.createObjectStore(APP_CONFIG.dbStore);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB failed'));
  });
}

async function idbGet() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(APP_CONFIG.dbStore, 'readonly');
    const req = tx.objectStore(APP_CONFIG.dbStore).get(APP_CONFIG.dbKey);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

async function idbSet(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(APP_CONFIG.dbStore, 'readwrite');
    tx.objectStore(APP_CONFIG.dbStore).put(value, APP_CONFIG.dbKey);
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function idbDelete() {
  try {
    const db = await openDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(APP_CONFIG.dbStore, 'readwrite');
      tx.objectStore(APP_CONFIG.dbStore).delete(APP_CONFIG.dbKey);
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch (_) { /* local fallback remains available */ }
}

export async function loadState() {
  let candidate = null;
  try { candidate = await idbGet(); } catch (_) { /* use local fallback */ }
  if (!candidate) {
    try { candidate = JSON.parse(localStorage.getItem(APP_CONFIG.storageKey) || 'null'); } catch (_) { candidate = null; }
  }
  const state = mergeState(candidate);
  await saveState(state);
  return state;
}

export async function saveState(state) {
  const clean = mergeState(state);
  clean.meta.updatedAt = new Date().toISOString();
  const serialized = JSON.stringify(clean);
  try { localStorage.setItem(APP_CONFIG.storageKey, serialized); } catch (_) { /* storage might be full */ }
  try { await idbSet(clean); } catch (_) { /* localStorage is fallback */ }
  return clean;
}

export async function resetState() {
  localStorage.removeItem(APP_CONFIG.storageKey);
  await idbDelete();
  const state = createDefaultState();
  await saveState(state);
  return state;
}

export function exportState(state) {
  const copy = mergeState(state);
  copy.exportedAt = new Date().toISOString();
  copy.exportFormat = 'amend-daily-json-v1';
  return JSON.stringify(copy, null, 2);
}

export async function importState(raw) {
  let parsed;
  try { parsed = typeof raw === 'string' ? JSON.parse(raw) : raw; }
  catch (_) { return { ok: false, errors: ['The file is not valid JSON.'] }; }
  const result = validateImportedState(parsed);
  if (!result.valid) return { ok: false, errors: result.errors };
  const state = mergeState(parsed);
  state.profile.name = safeText(state.profile.name, 80);
  state.meta.importedAt = new Date().toISOString();
  await saveState(state);
  return { ok: true, state };
}

export async function storageStatus() {
  let indexedDb = false;
  try { await openDb().then(db => { indexedDb = true; db.close(); }); } catch (_) { indexedDb = false; }
  let estimate = null;
  try { estimate = await navigator.storage?.estimate?.(); } catch (_) { /* ignored */ }
  return { indexedDb, localStorage: (() => { try { return Boolean(localStorage); } catch (_) { return false; } })(), estimate };
}
