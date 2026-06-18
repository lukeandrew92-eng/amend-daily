import { TASKS_V1 } from './tasks-v1.js';
import { APP_CONFIG } from './app-config.js';
import { hashString, localDateKey } from './utils.js';

export function getTask(id) {
  return TASKS_V1.find(task => task.id === id) || null;
}

function taskScore(task, state, dateKey) {
  const themes = [state.assessment.result?.primaryTheme, state.assessment.result?.supportingTheme].filter(Boolean);
  let score = task.active ? 30 : -1000;
  if (task.themeTags.includes(themes[0])) score += 25;
  if (task.themeTags.includes(themes[1])) score += 14;
  if (task.themeTags.includes('fallback')) score += 1;
  const recent = state.taskHistory.slice(-APP_CONFIG.recentTaskWindow).map(item => item.taskId);
  if (recent.includes(task.id)) score -= 100;
  score += (hashString(`${dateKey}|${task.id}|${state.profile.name}`) % 1000) / 1000;
  return score;
}

export function chooseTask(state, dateKey = localDateKey()) {
  const existingId = state.daily.dates?.[dateKey]?.taskId;
  if (existingId && getTask(existingId)) return getTask(existingId);
  const themes = [state.assessment.result?.primaryTheme, state.assessment.result?.supportingTheme].filter(Boolean);
  let pool = TASKS_V1.filter(task => task.active && (task.themeTags.some(tag => themes.includes(tag)) || task.themeTags.includes('fallback')));
  if (!pool.length) pool = TASKS_V1.filter(task => task.active);
  return [...pool].sort((a, b) => taskScore(b, state, dateKey) - taskScore(a, state, dateKey))[0] || null;
}

export function ensureDailyTask(state, dateKey = localDateKey()) {
  const record = state.daily.dates[dateKey] ||= {};
  if (!record.taskId || !getTask(record.taskId)) {
    const task = chooseTask(state, dateKey);
    record.taskId = task?.id || null;
    if (task) state.taskHistory.push({ date: dateKey, taskId: task.id });
  }
  return getTask(record.taskId);
}

export function completeTask(state, dateKey, { note = '', feeling = null } = {}) {
  const record = state.daily.dates[dateKey] ||= {};
  record.taskCompleted = true;
  record.taskCompletedAt ||= new Date().toISOString();
  record.taskNote = note;
  record.taskFeeling = feeling ? Number(feeling) : null;
  return record;
}

export function undoTask(state, dateKey) {
  const record = state.daily.dates[dateKey] ||= {};
  record.taskCompleted = false;
  record.taskCompletedAt = null;
  return record;
}
