import { MESSAGES_V1 } from './messages-v1.js';
import { APP_CONFIG } from './app-config.js';
import { hashString, localDateKey } from './utils.js';

export function getMessage(id) {
  return MESSAGES_V1.find(message => message.id === id) || null;
}

function candidateScore(message, state, dateKey, isAlternate = false) {
  const result = state.assessment.result;
  const themes = [result?.primaryTheme, result?.supportingTheme].filter(Boolean);
  let score = 0;
  if (message.active) score += 50;
  if (message.approvalStatus === 'approved') score += 10;
  if (message.approvalStatus === 'prototype-review-required') score += 2;
  for (const tag of message.themeTags || []) {
    if (tag === themes[0]) score += 30;
    if (tag === themes[1]) score += 18;
    if (tag === 'fallback') score += 1;
    score += Number(state.messagePrefs.themeWeights?.[tag] || 0) * 3;
  }
  for (const tone of message.toneTags || []) score += Number(state.messagePrefs.toneWeights?.[tone] || 0) * 2;
  const recent = state.messageHistory.slice(-APP_CONFIG.recentMessageWindow).map(item => item.messageId);
  if (recent.includes(message.id)) score -= 100;
  const todayRecord = state.daily.dates?.[dateKey];
  if (isAlternate && message.id === todayRecord?.messageId) score -= 500;
  score += (hashString(`${dateKey}|${message.id}|${state.profile.name}`) % 1000) / 1000;
  return score;
}

export function chooseMessage(state, dateKey = localDateKey(), { alternate = false } = {}) {
  const existing = state.daily.dates?.[dateKey];
  const existingId = alternate ? existing?.alternateMessageId : existing?.messageId;
  if (existingId && getMessage(existingId)) return getMessage(existingId);
  const result = state.assessment.result;
  const themes = [result?.primaryTheme, result?.supportingTheme].filter(Boolean);
  let pool = MESSAGES_V1.filter(message => message.active && (message.themeTags.some(tag => themes.includes(tag)) || message.themeTags.includes('fallback')));
  if (!pool.length) pool = MESSAGES_V1.filter(message => message.active);
  return [...pool].sort((a, b) => candidateScore(b, state, dateKey, alternate) - candidateScore(a, state, dateKey, alternate))[0] || null;
}

export function ensureDailyMessage(state, dateKey = localDateKey()) {
  state.daily.dates[dateKey] ||= {};
  const record = state.daily.dates[dateKey];
  if (!record.messageId || !getMessage(record.messageId)) {
    const message = chooseMessage(state, dateKey);
    record.messageId = message?.id || null;
    record.activeMessageId = record.messageId;
    if (message) state.messageHistory.push({ date: dateKey, messageId: message.id, alternate: false });
  }
  if (!record.activeMessageId) record.activeMessageId = record.alternateMessageId || record.messageId;
  return getMessage(record.activeMessageId) || getMessage(record.messageId);
}

export function chooseAlternateMessage(state, dateKey = localDateKey()) {
  state.daily.dates[dateKey] ||= {};
  const record = state.daily.dates[dateKey];
  if (record.alternateMessageId && getMessage(record.alternateMessageId)) {
    record.activeMessageId = record.alternateMessageId;
    return getMessage(record.alternateMessageId);
  }
  const message = chooseMessage(state, dateKey, { alternate: true });
  record.alternateMessageId = message?.id || null;
  record.activeMessageId = message?.id || record.messageId;
  if (message) state.messageHistory.push({ date: dateKey, messageId: message.id, alternate: true });
  return message;
}

export function recordMessageFeedback(state, dateKey, value, need = null, reflection = '') {
  const record = state.daily.dates[dateKey] ||= {};
  record.feedback = value;
  record.feedbackNeed = need;
  record.messageReflection = reflection;
  record.feedbackAt = new Date().toISOString();
  const message = getMessage(record.activeMessageId || record.messageId);
  const delta = value === 'yes' ? 1 : -0.35;
  for (const theme of message?.themeTags || []) state.messagePrefs.themeWeights[theme] = Number(state.messagePrefs.themeWeights[theme] || 0) + delta;
  for (const tone of message?.toneTags || []) state.messagePrefs.toneWeights[tone] = Number(state.messagePrefs.toneWeights[tone] || 0) + delta;
  if (value === 'no' && need) {
    const map = { reassurance: 'reassurance', challenge: 'challenge', clarity: 'presence', connection: 'connection', space: 'grounding' };
    const tone = map[need];
    if (tone) state.messagePrefs.toneWeights[tone] = Number(state.messagePrefs.toneWeights[tone] || 0) + 1.25;
  }
  return record;
}
