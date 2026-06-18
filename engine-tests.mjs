import assert from 'node:assert/strict';
import { ASSESSMENT_V1 } from './assessment-v1.js';
import { calculateResult, getQuestionAt, assessmentMapData } from './assessment-engine.js';
import { MESSAGES_V1 } from './messages-v1.js';
import { TASKS_V1 } from './tasks-v1.js';
import { PATTERN_THEMES } from './pattern-themes.js';
import { createDefaultState } from './storage.js';
import { ensureDailyMessage, chooseAlternateMessage, recordMessageFeedback } from './message-engine.js';
import { ensureDailyTask, completeTask } from './task-engine.js';
import { validateImportedState } from './validation.js';

assert.equal(ASSESSMENT_V1.questions.length, 10, 'assessment should contain 10 questions');
assert.equal(Object.keys(PATTERN_THEMES).length, 5, 'five prototype themes required');
for (const theme of Object.keys(PATTERN_THEMES)) {
  assert.ok(MESSAGES_V1.filter(m => m.themeTags.includes(theme)).length >= 7, `${theme} needs 7 messages`);
  assert.ok(TASKS_V1.filter(t => t.themeTags.includes(theme)).length >= 5, `${theme} needs 5 tasks`);
}

const safetyAnswers = Object.fromEntries(ASSESSMENT_V1.questions.map((q, i) => [q.id, ['c','d','d','d','e','d','d','e','e','a'][i]]));
const result = calculateResult(safetyAnswers);
assert.equal(result.primaryTheme, 'safety_trust');
assert.ok(result.supportingTheme);

const branchConnection = getQuestionAt(2, { q2: 'a' });
assert.match(branchConnection.text, /distance or disconnection/i);
const branchSafety = getQuestionAt(2, { q2: 'd' });
assert.match(branchSafety.text, /unpredictable/i);
const q7 = getQuestionAt(6, { q6: 'b' });
assert.match(q7.contextualIntro, /withdrawing/i);

const tieAnswers = { q1: 'a', q2: 'a', q3: 'a', q4: 'a', q5: 'a', q6: 'a', q7: 'a', q8: 'a', q9: 'a', q10: 'e' };
const first = calculateResult(tieAnswers);
const second = calculateResult(tieAnswers);
assert.deepEqual(first.ranked, second.ranked, 'results must be deterministic');
assert.equal(assessmentMapData().nodes.length, 10);


const appState = createDefaultState();
appState.profile.name = 'Test';
appState.assessment.result = result;
const dateKey = '2026-06-18';
const firstMessage = ensureDailyMessage(appState, dateKey);
const secondMessage = ensureDailyMessage(appState, dateKey);
assert.equal(firstMessage.id, secondMessage.id, 'daily message must remain stable');
recordMessageFeedback(appState, dateKey, 'no', 'clarity');
const alternate = chooseAlternateMessage(appState, dateKey);
assert.notEqual(alternate.id, firstMessage.id, 'alternate must differ from original');
assert.equal(chooseAlternateMessage(appState, dateKey).id, alternate.id, 'alternate must remain stable');
const firstTask = ensureDailyTask(appState, dateKey);
const secondTask = ensureDailyTask(appState, dateKey);
assert.equal(firstTask.id, secondTask.id, 'daily task must remain stable');
completeTask(appState, dateKey, { note: 'Observed', feeling: 4 });
const completedAt = appState.daily.dates[dateKey].taskCompletedAt;
completeTask(appState, dateKey, { note: 'Updated', feeling: 5 });
assert.equal(appState.daily.dates[dateKey].taskCompletedAt, completedAt, 'repeat completion must not create another completion time');
assert.equal(validateImportedState(appState).valid, true);
assert.equal(validateImportedState({ schemaVersion: 99 }).valid, false);

console.log('Engine tests passed');
