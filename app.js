import { APP_CONFIG } from './app-config.js';
import { PATTERN_THEMES } from './pattern-themes.js';
import { ASSESSMENT_V1 } from './assessment-v1.js';
import { MESSAGES_V1 } from './messages-v1.js';
import { TASKS_V1 } from './tasks-v1.js';
import { SUPPORT_CONTENT, CALM_PROMPTS } from './support-content.js';
import { loadState, saveState, resetState, exportState, importState, storageStatus } from './storage.js';
import { getQuestionAt, calculateResult, assessmentMapData, getAnswerSummary } from './assessment-engine.js';
import { ensureDailyMessage, recordMessageFeedback, chooseAlternateMessage, getMessage } from './message-engine.js';
import { ensureDailyTask, completeTask, undoTask, getTask } from './task-engine.js';
import { validateJournalEntry, validateCalmEntry, validateAssessmentData } from './validation.js';
import { startRouter, navigate, currentRoute } from './router.js';
import { canPromptInstall, promptInstall, isStandalone, registerServiceWorker, applyServiceWorkerUpdate, onInstallAvailabilityChange } from './install.js';
import { notificationSupport, sendTestNotification } from './notifications.js';
import { drawActivityChart } from './charts.js';
import { escapeHtml, safeText, uid, localDateKey, formatLongDate, formatDateTime, formatShortDate, getStreak, downloadText, truncate, parseDateKey } from './utils.js';

const app = document.querySelector('#app');
const modalRoot = document.querySelector('#modal-root');
const toastRoot = document.querySelector('#toast-root');

let state;
let activeRoute = 'today';
let saveTimer = null;
let updateRegistration = null;
let versionTapCount = 0;
const ui = {
  journalFilter: 'all',
  journalSearch: '',
  widgetSize: 'medium',
  widgetMode: 'full'
};

const NAV_ITEMS = [
  ['today', '⌂', 'Today'],
  ['practice', '◉', 'Practice'],
  ['journal', '✎', 'Journal'],
  ['progress', '▥', 'Progress'],
  ['profile', '●', 'Profile']
];

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => { state = await saveState(state); }, 120);
}

async function commit({ rerender = true } = {}) {
  state = await saveState(state);
  applyPreferences();
  if (rerender) render();
}

function applyPreferences() {
  const scale = Math.min(1.25, Math.max(.9, Number(state?.profile?.textScale || 1)));
  document.documentElement.style.setProperty('--text-scale', scale);
  document.documentElement.classList.toggle('reduce-motion', Boolean(state?.profile?.reducedMotion));
}

function toast(message, type = 'success') {
  const node = document.createElement('div');
  node.className = `toast ${type === 'error' ? 'error' : ''}`;
  node.textContent = message;
  toastRoot.appendChild(node);
  setTimeout(() => node.remove(), 3600);
}

function markActivity(dateKey = localDateKey()) {
  if (!state.activityDates.includes(dateKey)) state.activityDates.push(dateKey);
  state.activityDates = [...new Set(state.activityDates)].sort().slice(-730);
}

function renderLogo(className = 'header-logo') {
  return `<img class="${className}" src="./amend-wordmark-white.png" alt="Amend">`;
}

function setAppHtml(html) {
  app.innerHTML = html;
  const main = app.querySelector('main');
  requestAnimationFrame(() => main?.focus?.({ preventScroll: true }));
}

function render() {
  try {
    if (!state.onboarding.completed) return renderOnboarding();
    if (activeRoute === 'assessment') return renderAssessment();
    if (activeRoute === 'results') return state.assessment.result ? renderResults() : navigate('assessment', { replace: true });
    if (activeRoute === 'debug' && !state.meta.debugUnlocked) return navigate('profile', { replace: true });
    renderMainShell(activeRoute);
  } catch (error) {
    console.error('Render failure without private content:', error?.message || error);
    renderFatal(error);
  }
}

function renderFatal(error) {
  setAppHtml(`<main class="fatal-screen" id="main-content" tabindex="-1">
    ${renderLogo('boot-logo')}
    <h1>Something did not load correctly</h1>
    <p class="muted">Your locally saved information has not been intentionally deleted. Reload the app, or reset only if the problem continues.</p>
    <div class="button-row"><button class="button button-primary" id="fatal-reload">Reload</button><button class="button button-danger" id="fatal-reset">Reset local app</button></div>
    <p class="micro subtle">Error: ${escapeHtml(error?.message || 'Unknown render error')}</p>
  </main>`);
  document.querySelector('#fatal-reload')?.addEventListener('click', () => location.reload());
  document.querySelector('#fatal-reset')?.addEventListener('click', async () => {
    if (!confirm('Delete all locally saved Amend. Daily prototype data and start again?')) return;
    state = await resetState();
    location.hash = '#/today';
    render();
  });
}

function renderOnboarding() {
  const step = Number(state.onboarding.step || 0);
  if (step === 0) {
    setAppHtml(`<main class="splash" id="main-content" tabindex="-1">
      <img class="splash-mark" src="./amend-symbol-transparent.png" alt="" aria-hidden="true">
      <div class="splash-content">
        ${renderLogo('splash-logo')}
        <div class="splash-copy">
          <p class="eyebrow">A daily emotional-leadership practice</p>
          <h1 class="display-heading split-heading">Amend.<br><span>Daily</span></h1>
          <p class="splash-tagline">${escapeHtml(APP_CONFIG.tagline)}</p>
        </div>
      </div>
      <div class="splash-actions"><button class="button button-primary button-full" id="begin-onboarding">Begin</button><p class="micro subtle text-center">Private prototype · Stored on this device</p></div>
    </main>`);
    document.querySelector('#begin-onboarding').addEventListener('click', () => { state.onboarding.step = 1; scheduleSave(); render(); });
    return;
  }

  const steps = {
    1: `<div class="onboarding-visual"><p class="eyebrow">Welcome</p><h1 class="section-heading split-heading">See the pattern.<br><span>Choose the man.</span></h1></div>
        <p>This is not about finding something wrong with you. It is about recognising what your system learned to do under pressure, then creating more choice in how you lead yourself today.</p>
        <div class="card card-accent"><strong>What you will do</strong><ul class="check-list"><li>Recognise the patterns that appear under pressure</li><li>Build one grounded daily practice</li><li>Record wins, sticking points and what you notice</li></ul></div>`,
    2: `<div><p class="eyebrow">Before you continue</p><h1 class="section-heading split-heading">Safety <span>comes first</span></h1></div>
        <p>${escapeHtml(APP_CONFIG.disclaimer)}</p>
        <div class="notice notice-warning">Your prototype answers and journal entries remain on this device. Clearing browser data or uninstalling the app may remove them.</div>
        <label class="ack-row"><input type="checkbox" id="safety-ack" ${state.onboarding.safetyAcknowledged ? 'checked' : ''}><span>I understand this is a reflective prototype, not medical or emergency care, and I may pause at any time.</span></label>`,
    3: `<div><p class="eyebrow">Set your foundation</p><h1 class="section-heading split-heading">Make it <span>yours</span></h1></div>
        <form id="setup-form" class="stack">
          <div class="form-field"><label for="setup-name">First or preferred name</label><input class="form-control" id="setup-name" name="name" maxlength="80" autocomplete="given-name" value="${escapeHtml(state.profile.name)}" required></div>
          <div class="form-field"><label for="setup-safe-word">Safe word <span class="muted small">(optional)</span></label><input class="form-control" id="setup-safe-word" name="safeWord" maxlength="60" placeholder="Steady, home, present…" value="${escapeHtml(state.profile.safeAnchor.word)}"><p class="field-help">A simple word that feels grounding, not forced.</p></div>
          <div class="form-field"><label for="setup-colour">Safety colour <span class="muted small">(optional)</span></label><input class="form-control" type="color" id="setup-colour" name="colour" value="${escapeHtml(state.profile.safeAnchor.colour || APP_CONFIG.brand.green)}"></div>
          <div class="form-field"><label for="setup-reminder">Preferred daily reminder time</label><input class="form-control" type="time" id="setup-reminder" name="reminder" value="${escapeHtml(state.profile.reminderTime)}"></div>
          <label class="ack-row"><input type="checkbox" name="remindersInterested" ${state.profile.remindersInterested ? 'checked' : ''}><span>I am interested in daily reminders when dependable scheduled notifications are available.</span></label>
        </form>`
  };

  setAppHtml(`<main class="onboarding-shell" id="main-content" tabindex="-1">
    <header class="onboarding-top">${renderLogo('brand-mini')}<span class="pill">Step ${Math.min(step, 3)} of 3</span></header>
    <section class="onboarding-content">${steps[step] || steps[1]}</section>
    <footer class="onboarding-footer">
      <button class="button button-ghost" id="onboarding-back" ${step <= 1 ? 'disabled' : ''}>Back</button>
      <button class="button button-primary" id="onboarding-next">${step === 3 ? 'Start assessment' : 'Continue'}</button>
    </footer>
  </main>`);

  document.querySelector('#safety-ack')?.addEventListener('change', event => { state.onboarding.safetyAcknowledged = event.target.checked; scheduleSave(); });
  document.querySelector('#onboarding-back').addEventListener('click', () => { state.onboarding.step = Math.max(0, step - 1); scheduleSave(); render(); });
  document.querySelector('#onboarding-next').addEventListener('click', async () => {
    if (step === 2 && !state.onboarding.safetyAcknowledged) return toast('Please acknowledge the safety and privacy information.', 'error');
    if (step < 3) {
      state.onboarding.step = step + 1;
      scheduleSave();
      render();
      return;
    }
    const form = document.querySelector('#setup-form');
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    state.profile.name = safeText(data.get('name'), 80).trim();
    state.profile.safeAnchor.word = safeText(data.get('safeWord'), 60).trim();
    state.profile.safeAnchor.colour = safeText(data.get('colour'), 20) || APP_CONFIG.brand.green;
    state.profile.reminderTime = safeText(data.get('reminder'), 10) || APP_CONFIG.defaultReminderTime;
    state.profile.remindersInterested = data.get('remindersInterested') === 'on';
    state.onboarding.completed = true;
    state.assessment.status = 'in_progress';
    await commit({ rerender: false });
    navigate('assessment', { replace: true });
  });
}

function renderAssessment() {
  const index = Math.min(ASSESSMENT_V1.questions.length - 1, Math.max(0, Number(state.assessment.currentIndex || 0)));
  const question = getQuestionAt(index, state.assessment.answers);
  if (!question) return renderFatal(new Error('Assessment question unavailable'));
  const selected = state.assessment.answers[question.id] || '';
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  setAppHtml(`<main class="assessment-shell" id="main-content" tabindex="-1">
    <header class="assessment-header">
      <div class="assessment-head-row">${renderLogo('assessment-logo')}<span class="pill">Private · Autosaved</span></div>
      <div class="progress-label"><span>Step ${index + 1} of ${ASSESSMENT_V1.totalSteps}</span><span>${Math.round(((index + 1) / ASSESSMENT_V1.totalSteps) * 100)}%</span></div>
      <div class="progress-track"><div class="progress-fill" style="width:${((index + 1) / ASSESSMENT_V1.totalSteps) * 100}%"></div></div>
    </header>
    <section class="assessment-main">
      <p class="question-number">Pattern assessment</p>
      ${question.contextualIntro ? `<p class="question-context">${escapeHtml(question.contextualIntro)}</p>` : ''}
      <h1 class="question-title">${escapeHtml(question.text)}</h1>
      <p class="muted small">Choose the answer that feels most familiar under pressure. There is no right or wrong response.</p>
      <div class="choice-list" role="radiogroup" aria-label="Answer choices" style="margin-top:22px">
        ${question.answers.map((answer, i) => `<button class="choice-card ${selected === answer.id ? 'selected' : ''}" data-answer="${answer.id}" role="radio" aria-checked="${selected === answer.id}"><span class="choice-letter">${letters[i]}</span><span>${escapeHtml(answer.text)}</span></button>`).join('')}
      </div>
      <div class="assessment-actions"><button class="button button-ghost" id="assessment-back" ${index === 0 ? 'disabled' : ''}>Back</button><button class="button button-primary" id="assessment-next" ${selected ? '' : 'disabled'}>${index === ASSESSMENT_V1.questions.length - 1 ? 'See my themes' : 'Continue'}</button></div>
      <button class="pause-link" id="assessment-pause">Pause and return later</button>
    </section>
  </main>`);

  app.querySelectorAll('[data-answer]').forEach(button => button.addEventListener('click', () => {
    state.assessment.answers[question.id] = button.dataset.answer;
    state.assessment.status = 'in_progress';
    scheduleSave();
    renderAssessment();
  }));
  document.querySelector('#assessment-back').addEventListener('click', () => { state.assessment.currentIndex = Math.max(0, index - 1); scheduleSave(); renderAssessment(); });
  document.querySelector('#assessment-pause').addEventListener('click', async () => { await commit({ rerender: false }); navigate('today'); toast('Assessment saved. Return when you are ready.'); });
  document.querySelector('#assessment-next').addEventListener('click', async () => {
    if (!state.assessment.answers[question.id]) return;
    if (index < ASSESSMENT_V1.questions.length - 1) {
      state.assessment.currentIndex = index + 1;
      await commit({ rerender: false });
      renderAssessment();
      window.scrollTo({ top: 0, behavior: state.profile.reducedMotion ? 'auto' : 'smooth' });
      return;
    }
    state.assessment.result = calculateResult(state.assessment.answers);
    state.assessment.completedAt = state.assessment.result.completedAt;
    state.assessment.status = 'completed';
    state.assessment.currentIndex = 0;
    await commit({ rerender: false });
    navigate('results', { replace: true });
  });
}

function themeResultCard(themeId, rank) {
  const theme = PATTERN_THEMES[themeId];
  if (!theme) return '';
  return `<article class="card theme-result ${rank === 1 ? 'card-accent' : 'card-blue'}">
    <span class="theme-rank">${rank}</span>
    <p class="eyebrow">${rank === 1 ? 'Primary theme' : 'Supporting theme'}</p>
    <h2>${escapeHtml(theme.name)}</h2>
    <p>${escapeHtml(theme.description)}</p>
    <details class="theme-detail"><summary>Explore this theme</summary>
      <div class="stack-tight"><p><strong>What it may protect</strong><br><span class="muted">${escapeHtml(theme.protects)}</span></p>
      <p><strong>Under pressure</strong></p><ul class="check-list">${theme.underPressure.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>
      <p><strong>What to practise</strong><br><span class="muted">${escapeHtml(theme.practice)}</span></p>
      <div class="anchor-list">${theme.anchors.map(item => `<div class="anchor-quote">${escapeHtml(item)}</div>`).join('')}</div>
      <p><strong>Grounding action</strong><br><span class="muted">${escapeHtml(theme.groundingAction)}</span></p>
      <p><strong>Suggested practice</strong><br><span class="muted">${escapeHtml(theme.suggestedTask)}</span></p></div>
    </details>
  </article>`;
}

function renderResults() {
  const result = state.assessment.result;
  setAppHtml(`<main id="main-content" tabindex="-1">
    <section class="result-hero"><div class="result-hero-inner">
      ${renderLogo('result-logo')}
      <p class="eyebrow">Your primary pattern themes</p>
      <h1 class="display-heading split-heading">Awareness is<br><span>the beginning.</span></h1>
      <p class="muted" style="margin-top:18px;max-width:650px">These are not permanent labels. They are the themes most strongly reflected in your answers today.</p>
      <div class="result-grid">${themeResultCard(result.primaryTheme, 1)}${themeResultCard(result.supportingTheme, 2)}</div>
      <details class="theme-detail card" style="margin-top:14px"><summary>How this result was formed</summary><p class="muted">Your selected answers added weighted points across five prototype themes. Ties are resolved first by your final anchor statement, then your first pressure response, then a fixed order so the result never changes randomly.</p></details>
    </div></section>
    <section class="results-actions"><div class="button-row"><button class="button button-primary" id="enter-app">Begin daily practice</button><button class="button button-secondary" id="review-answers">Review assessment</button></div><p class="micro subtle text-center" style="margin-top:12px">Prototype categories require final Amend Movement approval.</p></section>
  </main>`);
  document.querySelector('#enter-app').addEventListener('click', () => navigate('today', { replace: true }));
  document.querySelector('#review-answers').addEventListener('click', () => { state.assessment.currentIndex = 0; navigate('assessment'); });
}

function renderMainShell(route) {
  const screenHtml = renderScreen(route);
  setAppHtml(`<div class="main-layout">
    <header class="app-header"><div class="app-header-inner">${renderLogo('header-logo')}<button class="button button-ghost button-small header-action" id="header-anchor">Safety anchor</button></div></header>
    <main id="main-content" class="screen" tabindex="-1">${screenHtml}</main>
    <nav class="bottom-nav" aria-label="Primary navigation">${NAV_ITEMS.map(([id, icon, label]) => `<button class="nav-item ${route === id ? 'active' : ''}" data-route="${id}" ${route === id ? 'aria-current="page"' : ''}><span class="nav-icon" aria-hidden="true">${icon}</span><span>${label}</span></button>`).join('')}</nav>
  </div>`);
  app.querySelectorAll('[data-route]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.route)));
  document.querySelector('#header-anchor')?.addEventListener('click', openSafetyAnchorModal);
  attachScreenHandlers(route);
}

function renderScreen(route) {
  switch (route) {
    case 'practice': return renderPracticeScreen();
    case 'journal': return renderJournalScreen();
    case 'progress': return renderProgressScreen();
    case 'profile': return renderProfileScreen();
    case 'support': return renderSupportScreen();
    case 'privacy': return renderPrivacyScreen();
    case 'debug': return renderDebugScreen();
    case 'today':
    default: return renderTodayScreen();
  }
}

function ensureTodayContent() {
  if (!state.assessment.result) return { message: null, task: null, record: null };
  const dateKey = localDateKey();
  const before = JSON.stringify(state.daily.dates[dateKey] || {});
  const message = ensureDailyMessage(state, dateKey);
  const task = ensureDailyTask(state, dateKey);
  const after = JSON.stringify(state.daily.dates[dateKey] || {});
  if (before !== after) scheduleSave();
  return { dateKey, message, task, record: state.daily.dates[dateKey] };
}

function renderTodayScreen() {
  const name = state.profile.name || 'Brother';
  const streak = getStreak(state.activityDates);
  if (!state.assessment.result) {
    const answered = Object.keys(state.assessment.answers).length;
    return `<section class="today-hero"><p class="eyebrow">Welcome back</p><h1 class="greeting">${escapeHtml(name)}.</h1><p class="today-date">${escapeHtml(formatLongDate())}</p></section>
      <section class="card card-accent"><p class="eyebrow">Your starting point</p><h2 class="card-heading">Complete your pattern assessment</h2><p class="muted" style="margin:10px 0 18px">Your answers are saved. Continue when you have enough space to answer honestly.</p><button class="button button-primary button-full" id="resume-assessment">${answered ? `Resume at step ${Math.min(answered + 1, 10)}` : 'Start assessment'}</button></section>`;
  }
  const { message, task, record } = ensureTodayContent();
  const feedback = record.feedback;
  return `<section class="today-hero"><p class="eyebrow">Today</p><h1 class="greeting">${escapeHtml(name)}.</h1><p class="today-date">${escapeHtml(formatLongDate())}</p><div class="streak-badge"><span aria-hidden="true">◆</span><span><strong>${streak.current}</strong> day current practice</span></div></section>
    <section class="daily-statement">
      <p class="eyebrow" style="color:#2d6a47">Your anchor for today</p>
      <blockquote>${escapeHtml(message?.text || 'I am present, honest and responsible for my next choice.')}</blockquote>
      <div class="statement-meta"><span>${escapeHtml(message?.practiceCategory || 'Presence')}</span><span>Prototype content</span></div>
    </section>
    <section class="card feedback-area">
      <p class="feedback-question">Did this land with you today?</p>
      <div class="feedback-buttons"><button class="button button-secondary ${feedback === 'yes' ? 'selected' : ''}" data-feedback="yes">Yes, this landed</button><button class="button button-secondary ${feedback === 'no' ? 'selected' : ''}" data-feedback="no">Not today</button></div>
      ${feedback === 'no' ? `<div id="feedback-need"><p class="small muted" style="margin-top:14px">What would have been more useful?</p><div class="need-grid">${['reassurance','challenge','clarity','connection','space'].map(need => `<button class="button button-ghost button-small ${record.feedbackNeed === need ? 'selected' : ''}" data-need="${need}">${need[0].toUpperCase()+need.slice(1)}</button>`).join('')}</div><button class="button button-secondary button-full" id="alternate-message" style="margin-top:10px" ${record.alternateMessageId ? 'disabled' : ''}>${record.alternateMessageId ? 'Alternate used today' : 'Show one alternate statement'}</button></div>` : ''}
      ${feedback ? `<div class="form-field" style="margin-top:14px"><label for="message-reflection">Optional reflection</label><textarea class="form-control" id="message-reflection" maxlength="1000" placeholder="What did you notice?">${escapeHtml(record.messageReflection || '')}</textarea><button class="button button-ghost button-small" id="save-message-reflection">Save reflection</button></div>` : ''}
    </section>
    <section class="card task-card">
      <div class="space-between"><div><p class="eyebrow">Today’s accountability practice</p><h2 class="card-heading" style="margin-top:8px">${escapeHtml(task?.title || 'One grounded choice')}</h2></div><span class="pill pill-blue">${Number(task?.estimatedMinutes || 5)} min</span></div>
      <p class="muted" style="margin:12px 0 18px">${escapeHtml(task?.instructions || '')}</p>
      ${record.taskCompleted ? `<div class="task-complete-banner">Practice completed ${record.taskCompletedAt ? `· ${escapeHtml(formatDateTime(record.taskCompletedAt))}` : ''}</div><button class="button button-ghost button-full" id="undo-task">Undo completion</button>` : `<button class="button button-primary button-full" id="complete-task">Complete practice</button>`}
    </section>
    <section><div class="space-between" style="margin:26px 0 12px"><h2 class="card-heading">Capture the day</h2><span class="small muted">Stored privately</span></div><div class="quick-actions"><button class="quick-action" data-quick-journal="win"><strong>＋ Win</strong><span>What did you handle differently?</span></button><button class="quick-action" data-quick-journal="sticking_point"><strong>＋ Sticking point</strong><span>Where did pressure catch you?</span></button><button class="quick-action" data-quick-journal="pattern_noticed"><strong>＋ Pattern</strong><span>What did you notice?</span></button><button class="quick-action" data-route="practice"><strong>→ C.A.L.M.</strong><span>Turn awareness into action</span></button></div></section>`;
}

function renderPracticeScreen() {
  const today = ensureTodayContent();
  const anchor = state.profile.safeAnchor;
  const completed = Object.entries(state.daily.dates).filter(([, record]) => record.taskCompleted).sort((a,b) => b[0].localeCompare(a[0])).slice(0,5);
  const favourites = state.favouritePracticeIds.map(getTask).filter(Boolean);
  return `<header class="screen-header"><p class="eyebrow">Practise in safety</p><h1 class="section-heading split-heading">Build what you can<br><span>access under pressure.</span></h1><p>Simple daily repetition turns insight into something your body can use in real life.</p></header>
    ${state.assessment.result ? `<section class="card task-card"><div class="space-between"><div><p class="eyebrow">Today’s task</p><h2 class="card-heading" style="margin-top:7px">${escapeHtml(today.task?.title || '')}</h2></div><button class="icon-button ${state.favouritePracticeIds.includes(today.task?.id) ? 'favourite' : ''}" id="favourite-task" aria-label="${state.favouritePracticeIds.includes(today.task?.id) ? 'Remove from favourites' : 'Save to favourites'}">★</button></div><p class="muted" style="margin:12px 0">${escapeHtml(today.task?.instructions || '')}</p><button class="button ${today.record?.taskCompleted ? 'button-ghost' : 'button-primary'} button-full" id="practice-task-action">${today.record?.taskCompleted ? 'Undo completion' : 'Complete practice'}</button></section>` : `<section class="notice notice-warning">Complete the assessment to receive theme-relevant daily tasks.</section>`}
    <section class="card safety-anchor-card"><div class="space-between"><div><p class="eyebrow">Safety anchor</p><div class="anchor-word">${escapeHtml(anchor.word || 'Present')}</div></div><div style="width:34px;height:70px;background:${escapeHtml(anchor.colour || APP_CONFIG.brand.green)}"></div></div><p class="muted" style="margin-top:12px">${escapeHtml(anchor.statement || 'Return to the present moment before trying to solve it.')}</p><div class="button-row" style="margin-top:16px"><button class="button button-primary" id="open-grounding">One-minute grounding</button><button class="button button-ghost" id="edit-anchor">Edit anchor</button></div></section>
    <section class="card"><p class="eyebrow">C.A.L.M. framework</p><h2 class="card-heading" style="margin:8px 0">Clarify. Affirm. Locate. Model.</h2><p class="muted">When a man gets calm, he gets clear. Turn one intention into grounded language, body awareness and a real action.</p><form id="calm-form" class="calm-grid" style="margin-top:18px">
      <div class="calm-step"><div class="calm-letter">C</div><div class="form-field"><label for="calm-clarify">Clarify</label><textarea class="form-control" id="calm-clarify" name="clarify" placeholder="What do I want to create or lead differently?"></textarea></div></div>
      <div class="calm-step"><div class="calm-letter">A</div><div class="form-field"><label for="calm-affirm">Affirm</label><textarea class="form-control" id="calm-affirm" name="affirm" placeholder="What would the grounded version of me say?"></textarea></div></div>
      <div class="calm-step"><div class="calm-letter">L</div><div class="form-field"><label for="calm-locate">Locate</label><textarea class="form-control" id="calm-locate" name="locate" placeholder="How does that sentence feel, and where do I feel it?"></textarea></div></div>
      <div class="calm-step"><div class="calm-letter">M</div><div class="form-field"><label for="calm-model">Model</label><textarea class="form-control" id="calm-model" name="model" placeholder="What does living it look like in one real action today?"></textarea></div></div>
      <div style="grid-column:1/-1"><div class="prompt-box"><strong>Optional starting prompts</strong>${CALM_PROMPTS.map(item => `<button type="button" data-calm-prompt="${escapeHtml(item.prompt)}">${escapeHtml(item.label)}: ${escapeHtml(item.prompt)}</button>`).join('')}</div><button class="button button-primary button-full" type="submit" style="margin-top:14px">Save C.A.L.M. entry</button></div>
    </form></section>
    <section class="card"><p class="eyebrow">Recent practice</p><h2 class="card-heading" style="margin:7px 0 4px">Completed tasks</h2>${completed.length ? completed.map(([date, record]) => `<div class="history-item"><div class="space-between"><strong>${escapeHtml(getTask(record.taskId)?.title || 'Practice')}</strong><span class="small muted">${escapeHtml(formatShortDate(date))}</span></div>${record.taskNote ? `<p class="small muted">${escapeHtml(record.taskNote)}</p>` : ''}</div>`).join('') : `<div class="empty-state"><strong>No completed tasks yet</strong>Complete one small practice. Consistency begins with one return.</div>`}</section>
    <section class="card"><p class="eyebrow">Saved favourites</p>${favourites.length ? favourites.map(task => `<div class="history-item"><strong>${escapeHtml(task.title)}</strong><p class="small muted">${escapeHtml(task.instructions)}</p></div>`).join('') : `<p class="muted">Save useful practices with the star beside today’s task.</p>`}</section>`;
}

function journalTypeLabel(type) {
  return ({ win: 'Win', sticking_point: 'Sticking Point', pattern_noticed: 'Pattern Noticed', reflection: 'Reflection' })[type] || 'Reflection';
}

function renderJournalScreen() {
  const search = ui.journalSearch.trim().toLowerCase();
  const entries = [...state.journal].sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))).filter(entry => {
    if (ui.journalFilter !== 'all' && entry.type !== ui.journalFilter) return false;
    if (search && !`${entry.title} ${entry.notes} ${entry.feeling}`.toLowerCase().includes(search)) return false;
    return true;
  });
  return `<header class="screen-header"><p class="eyebrow">Private journal</p><h1 class="section-heading split-heading">Notice more.<br><span>Lead differently.</span></h1><p>Your entries remain on this device in Stage 1.</p></header>
    <section class="journal-toolbar"><input class="form-control" id="journal-search" type="search" placeholder="Search your entries" value="${escapeHtml(ui.journalSearch)}"><button class="button button-primary" id="add-journal">Add entry</button></section>
    <div class="filter-row" aria-label="Journal filters">${[['all','All'],['win','Wins'],['sticking_point','Sticking points'],['pattern_noticed','Patterns'],['reflection','Reflections']].map(([id,label]) => `<button class="filter-chip ${ui.journalFilter === id ? 'active' : ''}" data-filter="${id}">${label}</button>`).join('')}</div>
    <section class="stack" style="margin-top:14px">${entries.length ? entries.map(entry => `<article class="card journal-card"><div class="journal-meta"><span class="pill ${entry.type === 'win' ? 'pill-green' : entry.type === 'pattern_noticed' ? 'pill-blue' : ''}">${journalTypeLabel(entry.type)}</span><span class="micro muted">${escapeHtml(formatDateTime(entry.createdAt))}</span>${entry.favourite ? '<span class="favourite" aria-label="Favourite">★</span>' : ''}</div><h3>${escapeHtml(entry.title || journalTypeLabel(entry.type))}</h3><p>${escapeHtml(entry.notes || '')}</p>${entry.feeling || entry.bodyLocation ? `<div class="tag-row" style="margin-top:12px">${entry.feeling ? `<span class="pill">Feeling: ${escapeHtml(entry.feeling)}</span>` : ''}${entry.bodyLocation ? `<span class="pill">Body: ${escapeHtml(entry.bodyLocation)}</span>` : ''}</div>` : ''}<div class="journal-card-actions"><button class="button button-ghost button-small" data-edit-entry="${entry.id}">Edit</button><button class="button button-danger button-small" data-delete-entry="${entry.id}">Delete</button></div></article>`).join('') : `<div class="empty-state"><strong>No entries found</strong>${state.journal.length ? 'Try another filter or search.' : 'Capture one win, sticking point or pattern from today.'}</div>`}</section>`;
}

function renderProgressScreen() {
  const streak = getStreak(state.activityDates);
  const dailyRecords = Object.values(state.daily.dates || {});
  const tasksCompleted = dailyRecords.filter(record => record.taskCompleted).length;
  const yes = dailyRecords.filter(record => record.feedback === 'yes').length;
  const no = dailyRecords.filter(record => record.feedback === 'no').length;
  const wins = state.journal.filter(entry => entry.type === 'win').length;
  const sticking = state.journal.filter(entry => entry.type === 'sticking_point').length;
  const today = new Date();
  const last7 = [];
  const labels = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const key = localDateKey(d);
    const record = state.daily.dates[key] || {};
    const count = Number(state.activityDates.includes(key)) + Number(record.taskCompleted) + Number(Boolean(record.feedback));
    last7.push(count);
    labels.push(new Intl.DateTimeFormat('en-AU', { weekday: 'narrow' }).format(d));
  }
  const themeFeedback = Object.entries(state.messagePrefs.themeWeights || {}).filter(([id]) => PATTERN_THEMES[id]).sort((a,b) => b[1] - a[1]);
  const maxTrend = Math.max(1, ...themeFeedback.map(([,value]) => Math.max(0,value)));
  return `<header class="screen-header"><p class="eyebrow">Your practice</p><h1 class="section-heading split-heading">Progress without<br><span>punishment.</span></h1><p>The practice is still here. Return today.</p></header>
    <section class="stat-grid"><div class="stat"><span class="stat-value">${streak.current}</span><span class="stat-label">Current streak</span></div><div class="stat"><span class="stat-value">${streak.longest}</span><span class="stat-label">Longest streak</span></div><div class="stat"><span class="stat-value">${state.activityDates.length}</span><span class="stat-label">Days active</span></div><div class="stat"><span class="stat-value">${tasksCompleted}</span><span class="stat-label">Tasks completed</span></div></section>
    <section class="card chart-card"><div class="space-between"><div><p class="eyebrow">Last seven days</p><h2 class="card-heading" style="margin-top:6px">Daily returns</h2></div><span class="pill">Activity, task, feedback</span></div><canvas id="activity-chart" aria-label="Activity over the last seven days"></canvas></section>
    <section class="card"><p class="eyebrow">What you have captured</p><div class="stat-grid" style="margin-top:14px"><div class="stat"><span class="stat-value">${yes}</span><span class="stat-label">Statements landed</span></div><div class="stat"><span class="stat-value">${no}</span><span class="stat-label">Not today</span></div><div class="stat"><span class="stat-value">${wins}</span><span class="stat-label">Wins recorded</span></div><div class="stat"><span class="stat-value">${sticking}</span><span class="stat-label">Sticking points</span></div></div></section>
    <section class="card"><p class="eyebrow">Message relevance</p><h2 class="card-heading" style="margin:6px 0 12px">Theme feedback trends</h2>${themeFeedback.length ? themeFeedback.map(([themeId,value]) => `<div class="trend-row"><span class="small">${escapeHtml(PATTERN_THEMES[themeId].shortName)}</span><div class="trend-bar"><span style="width:${Math.max(3,(Math.max(0,value)/maxTrend)*100)}%"></span></div><span class="small muted">${Number(value).toFixed(1)}</span></div>`).join('') : `<p class="muted">Respond to daily statements to begin shaping local relevance.</p>`}</section>
    <section class="card"><p class="eyebrow">Recent C.A.L.M.</p>${state.calmEntries.length ? [...state.calmEntries].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,3).map(entry => `<div class="history-item"><div class="space-between"><strong>${escapeHtml(truncate(entry.affirm || entry.clarify || 'C.A.L.M. reflection', 70))}</strong><span class="small muted">${escapeHtml(formatShortDate(entry.createdAt))}</span></div><p class="small muted">${escapeHtml(truncate(entry.model || entry.locate || '', 130))}</p></div>`).join('') : `<p class="muted">Your saved C.A.L.M. reflections will appear here.</p>`}</section>`;
}

function renderProfileScreen() {
  const result = state.assessment.result;
  const support = notificationSupport();
  const widgetMessage = result ? ensureTodayContent().message : MESSAGES_V1[0];
  const widgetText = ui.widgetMode === 'short' ? truncate(widgetMessage?.text, 54) : ui.widgetMode === 'anchor' ? `I AM ${PATTERN_THEMES[result?.primaryTheme]?.shortName?.toUpperCase() || 'PRESENT'}.` : widgetMessage?.text;
  return `<header class="screen-header"><p class="eyebrow">Profile and settings</p><h1 class="section-heading split-heading">Your practice.<br><span>Your device.</span></h1><p>Manage your foundation, assessment, privacy and prototype settings.</p></header>
    <section class="card"><div class="form-field"><label for="profile-name">Preferred name</label><div class="inline"><input class="form-control" id="profile-name" maxlength="80" value="${escapeHtml(state.profile.name)}"><button class="button button-primary" id="save-name">Save</button></div></div></section>
    <section class="settings-group"><div class="settings-title">Pattern assessment</div>${result ? `<div class="result-mini"><div><span class="micro muted">Primary</span><strong>${escapeHtml(PATTERN_THEMES[result.primaryTheme]?.name || '')}</strong></div><div><span class="micro muted">Supporting</span><strong>${escapeHtml(PATTERN_THEMES[result.supportingTheme]?.name || '')}</strong></div></div><button class="settings-row" id="view-results"><span>View full results</span><span>${escapeHtml(formatShortDate(state.assessment.completedAt))} →</span></button><button class="settings-row" id="retake-assessment"><span>Retake assessment</span><span>Replaces current result →</span></button>` : `<button class="settings-row" id="resume-profile-assessment"><span>Complete assessment</span><span>Resume →</span></button>`}</section>
    <section class="settings-group"><div class="settings-title">Safety anchor</div><button class="settings-row" id="profile-anchor"><span>Edit safety anchor</span><span>${escapeHtml(state.profile.safeAnchor.word || 'Not set')} →</span></button></section>
    <section class="settings-group"><div class="settings-title">Daily reminder</div><div class="card"><div class="form-field"><label for="reminder-time">Preferred time</label><input class="form-control" id="reminder-time" type="time" value="${escapeHtml(state.profile.reminderTime)}"></div><label class="toggle-row"><span><strong>Interested in reminders</strong><br><span class="small muted">Saved for a future connected version</span></span><input class="toggle" id="reminders-interest" type="checkbox" ${state.profile.remindersInterested ? 'checked' : ''}></label><div class="notice" style="margin-top:14px">A static PWA cannot reliably wake itself every day while closed. Stage 1 saves your preferred time and can send a user-triggered test notification where supported.</div><div class="button-row" style="margin-top:14px"><button class="button button-secondary" id="save-reminder">Save preference</button><button class="button button-ghost" id="test-notification" ${support.supported ? '' : 'disabled'}>Test notification</button></div><p class="micro subtle" style="margin-top:8px">Permission: ${escapeHtml(support.permission)}</p></div></section>
    <section class="settings-group"><div class="settings-title">Widget preview</div><div class="card"><div class="segmented" aria-label="Widget size">${['small','medium','wide'].map(size => `<button class="${ui.widgetSize === size ? 'active' : ''}" data-widget-size="${size}">${size[0].toUpperCase()+size.slice(1)}</button>`).join('')}</div><div class="segmented" style="margin-top:10px" aria-label="Widget content">${[['full','Full'],['short','Short'],['anchor','Anchor']].map(([id,label]) => `<button class="${ui.widgetMode === id ? 'active' : ''}" data-widget-mode="${id}">${label}</button>`).join('')}</div><div class="widget-preview-stage" style="margin-top:14px"><div class="widget ${ui.widgetSize}"><img src="./amend-wordmark-white.png" alt="Amend"><div class="widget-quote">${escapeHtml(widgetText || 'Your daily statement appears here.')}</div><div class="widget-accent"></div></div></div><p class="small muted" style="margin-top:12px">Visual preview only. A real Android home-screen widget requires the native Phase 2 component. Lock-screen support varies by device.</p></div></section>
    <section class="settings-group"><div class="settings-title">Display</div><div class="card"><div class="range-row"><label for="text-scale"><strong>Text size</strong></label><span id="text-scale-value">${Math.round(state.profile.textScale*100)}%</span><input id="text-scale" type="range" min="0.9" max="1.25" step="0.05" value="${state.profile.textScale}" style="grid-column:1/-1"></div><label class="toggle-row"><span><strong>Reduced motion</strong><br><span class="small muted">Minimises transitions and smooth scrolling</span></span><input class="toggle" id="reduced-motion" type="checkbox" ${state.profile.reducedMotion ? 'checked' : ''}></label></div></section>
    <section class="settings-group"><div class="settings-title">App and privacy</div><div class="settings-list"><button class="settings-row" id="install-app"><span>${isStandalone() ? 'App is installed' : 'Install app'}</span><span>${canPromptInstall() ? 'Install →' : isStandalone() ? 'Standalone' : 'Instructions →'}</span></button><button class="settings-row" id="open-privacy"><span>Privacy and local storage</span><span>View →</span></button><button class="settings-row" id="open-support"><span>Need immediate support?</span><span>View →</span></button><button class="settings-row" id="export-data"><span>Export my data</span><span>JSON →</span></button><button class="settings-row" id="import-data"><span>Import my data</span><span>JSON →</span></button><input type="file" id="import-file" accept="application/json,.json" hidden><button class="settings-row" id="delete-data"><span class="danger-text">Delete all my data</span><span>Local only →</span></button><button class="settings-row version-tap" id="version-tap"><span>App version</span><span>${escapeHtml(APP_CONFIG.version)}</span></button>${state.meta.debugUnlocked ? `<button class="settings-row" id="open-debug"><span>Prototype Logic View</span><span>Developer →</span></button>` : ''}</div><p class="micro subtle" style="margin-top:14px">Content ${escapeHtml(APP_CONFIG.contentVersion)} · ${escapeHtml(APP_CONFIG.contentNotice)}</p></section>`;
}

function renderSupportScreen() {
  return `<header class="screen-header"><button class="button button-ghost button-small" id="back-profile">← Back</button><p class="eyebrow" style="margin-top:18px">Safety information</p><h1 class="section-heading split-heading">Need immediate<br><span>support?</span></h1></header><section class="notice notice-danger"><strong>This screen contains placeholders.</strong><br>${escapeHtml(SUPPORT_CONTENT.intro)}</section><section class="card"><p class="eyebrow">${escapeHtml(SUPPORT_CONTENT.emergency.label)}</p><h2 class="card-heading" style="margin:8px 0">${escapeHtml(SUPPORT_CONTENT.emergency.status)}</h2><p class="muted">${escapeHtml(SUPPORT_CONTENT.emergency.instruction)}</p></section><section class="card"><p class="eyebrow">Services to verify before release</p>${SUPPORT_CONTENT.services.map(service => `<div class="support-service"><strong>${escapeHtml(service.name)}</strong><span>${escapeHtml(service.contact)}</span><span class="small">${escapeHtml(service.availability)}</span></div>`).join('')}</section><p class="small muted">Amend Movement should have all support information reviewed before this prototype is used outside a controlled demonstration.</p>`;
}

function renderPrivacyScreen() {
  return `<header class="screen-header"><button class="button button-ghost button-small" id="back-profile">← Back</button><p class="eyebrow" style="margin-top:18px">Stage 1 privacy</p><h1 class="section-heading split-heading">Stored here.<br><span>Not transmitted.</span></h1></header><section class="card card-accent"><h2 class="card-heading">What this prototype stores</h2><ul class="check-list" style="margin-top:12px"><li>Your setup preferences and safety anchor</li><li>Assessment answers and calculated prototype themes</li><li>Daily statement feedback and task completion</li><li>Journal and C.A.L.M. entries</li></ul></section><section class="card"><h2 class="card-heading">Where it is stored</h2><p class="muted" style="margin-top:10px">The app uses IndexedDB with a localStorage fallback in your browser. It has no account, cloud database, advertising tracker or analytics service.</p></section><section class="card"><h2 class="card-heading">What can remove it</h2><p class="muted" style="margin-top:10px">Clearing site data, resetting the app, some browser clean-up tools or uninstalling may remove locally stored information. Export a JSON backup from Profile before clearing data.</p></section><section class="card"><h2 class="card-heading">Notifications</h2><p class="muted" style="margin-top:10px">Test notifications contain no journal text. Reliable scheduled delivery and cloud sync are not included in Stage 1.</p></section>`;
}

function renderDebugScreen() {
  const map = assessmentMapData();
  const scores = state.assessment.result?.scores || {};
  const today = state.daily.dates[localDateKey()] || {};
  return `<header class="screen-header"><button class="button button-ghost button-small" id="back-profile">← Back</button><p class="eyebrow" style="margin-top:18px">Developer only</p><h1 class="section-heading split-heading">Prototype Logic View<br><span>Not for participant interpretation</span></h1></header><section class="notice notice-warning">This view exposes raw prototype scoring, stored configuration and content-selection logic.</section><section class="card"><div class="button-row"><button class="button button-primary" id="download-assessment-json">Download assessment JSON</button><button class="button button-secondary" id="refresh-debug-status">Refresh storage status</button></div></section><section class="stat-grid"><div class="stat"><span class="stat-value">${Object.keys(state.assessment.answers || {}).length}</span><span class="stat-label">Answers stored</span></div><div class="stat"><span class="stat-value">${state.journal.length}</span><span class="stat-label">Journal entries</span></div><div class="stat"><span class="stat-value">${state.calmEntries.length}</span><span class="stat-label">C.A.L.M. entries</span></div><div class="stat"><span class="stat-value">${Object.keys(state.daily.dates || {}).length}</span><span class="stat-label">Daily records</span></div></section><section class="card"><p class="eyebrow">Service and storage status</p><pre class="debug-json" id="debug-storage">Loading status…</pre></section><section class="card"><p class="eyebrow">Current raw theme scores</p><pre class="debug-json">${escapeHtml(JSON.stringify(scores, null, 2))}</pre></section><section class="card"><p class="eyebrow">Today’s selection</p><pre class="debug-json">${escapeHtml(JSON.stringify({ date:localDateKey(),messageId:today.messageId,activeMessageId:today.activeMessageId,taskId:today.taskId,feedback:today.feedback,taskCompleted:today.taskCompleted }, null, 2))}</pre></section><section class="card"><p class="eyebrow">Relevance weights</p><pre class="debug-json">${escapeHtml(JSON.stringify(state.messagePrefs, null, 2))}</pre></section><section class="card"><p class="eyebrow">Decision tree map</p><div class="logic-map">${map.nodes.map(node => `<article class="logic-node"><h3>${escapeHtml(node.id.toUpperCase())} · Step ${node.step}</h3><p class="small">${escapeHtml(node.text)}</p>${node.answers.map(a => `<div class="logic-answer"><strong>${escapeHtml(a.id.toUpperCase())}</strong> ${escapeHtml(truncate(a.text,80))}<br>${a.scores.map(s=>`${escapeHtml(PATTERN_THEMES[s.theme]?.shortName || s.theme)} +${s.points}`).join(' · ')}<br>→ ${escapeHtml(a.nextQuestion)}</div>`).join('')}</article>`).join('')}</div></section><section class="card"><p class="eyebrow">Export preview</p><pre class="debug-json">${escapeHtml(truncate(exportState(state), 9000))}</pre></section>`;
}

function attachScreenHandlers(route) {
  if (route === 'today') attachTodayHandlers();
  if (route === 'practice') attachPracticeHandlers();
  if (route === 'journal') attachJournalHandlers();
  if (route === 'progress') requestAnimationFrame(() => {
    const today = new Date(); const values=[]; const labels=[];
    for(let i=6;i>=0;i--){const d=new Date(today);d.setDate(today.getDate()-i);const key=localDateKey(d);const rec=state.daily.dates[key]||{};values.push(Number(state.activityDates.includes(key))+Number(rec.taskCompleted)+Number(Boolean(rec.feedback)));labels.push(new Intl.DateTimeFormat('en-AU',{weekday:'narrow'}).format(d));}
    drawActivityChart(document.querySelector('#activity-chart'), values, labels);
  });
  if (route === 'profile') attachProfileHandlers();
  if (route === 'support' || route === 'privacy') document.querySelector('#back-profile')?.addEventListener('click', () => navigate('profile'));
  if (route === 'debug') attachDebugHandlers();
}

function attachTodayHandlers() {
  document.querySelector('#resume-assessment')?.addEventListener('click', () => navigate('assessment'));
  app.querySelectorAll('[data-feedback]').forEach(button => button.addEventListener('click', async () => {
    const date = localDateKey();
    recordMessageFeedback(state, date, button.dataset.feedback, state.daily.dates[date]?.feedbackNeed || null, state.daily.dates[date]?.messageReflection || '');
    markActivity(date);
    await commit();
    toast(button.dataset.feedback === 'yes' ? 'Noted. Keep what is useful.' : 'Noted. You are not wrong for needing something different.');
  }));
  app.querySelectorAll('[data-need]').forEach(button => button.addEventListener('click', async () => {
    const date = localDateKey();
    recordMessageFeedback(state, date, 'no', button.dataset.need, state.daily.dates[date]?.messageReflection || '');
    await commit();
  }));
  document.querySelector('#alternate-message')?.addEventListener('click', async () => { chooseAlternateMessage(state, localDateKey()); await commit(); toast('One alternate statement has been selected for today.'); });
  document.querySelector('#save-message-reflection')?.addEventListener('click', async () => { const record=state.daily.dates[localDateKey()]; record.messageReflection=safeText(document.querySelector('#message-reflection').value,1000).trim(); markActivity(); await commit({rerender:false}); toast('Reflection saved.'); });
  document.querySelector('#complete-task')?.addEventListener('click', () => openTaskCompletionModal());
  document.querySelector('#undo-task')?.addEventListener('click', async () => { undoTask(state, localDateKey()); await commit(); toast('Task marked incomplete.'); });
  app.querySelectorAll('[data-quick-journal]').forEach(button => button.addEventListener('click', () => openJournalModal(button.dataset.quickJournal)));
  app.querySelectorAll('[data-route]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.route)));
}

function attachPracticeHandlers() {
  document.querySelector('#open-grounding')?.addEventListener('click', openGroundingModal);
  document.querySelector('#edit-anchor')?.addEventListener('click', openSafetyAnchorModal);
  document.querySelector('#practice-task-action')?.addEventListener('click', async () => {
    const record=state.daily.dates[localDateKey()]||{};
    if(record.taskCompleted){undoTask(state,localDateKey());await commit();toast('Task marked incomplete.');} else openTaskCompletionModal();
  });
  document.querySelector('#favourite-task')?.addEventListener('click', async () => {
    const task=ensureTodayContent().task;if(!task)return;
    if(state.favouritePracticeIds.includes(task.id))state.favouritePracticeIds=state.favouritePracticeIds.filter(id=>id!==task.id);else state.favouritePracticeIds.push(task.id);
    await commit();
  });
  app.querySelectorAll('[data-calm-prompt]').forEach(button => button.addEventListener('click', () => { const field=document.querySelector('#calm-clarify'); if(field&&!field.value)field.value=button.dataset.calmPrompt; field?.focus(); }));
  document.querySelector('#calm-form')?.addEventListener('submit', async event => {
    event.preventDefault(); const data=new FormData(event.currentTarget); const result=validateCalmEntry({clarify:data.get('clarify'),affirm:data.get('affirm'),locate:data.get('locate'),model:data.get('model')});
    if(!result.valid)return toast(result.errors[0],'error');
    state.calmEntries.push({...result.value,id:uid('calm'),createdAt:new Date().toISOString()}); markActivity(); await commit(); toast('C.A.L.M. entry saved.');
  });
}

function attachJournalHandlers() {
  document.querySelector('#add-journal')?.addEventListener('click', () => openJournalModal('reflection'));
  const search=document.querySelector('#journal-search'); search?.addEventListener('input', () => {ui.journalSearch=search.value; clearTimeout(search._timer); search._timer=setTimeout(render,180);});
  app.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{ui.journalFilter=button.dataset.filter;render();}));
  app.querySelectorAll('[data-edit-entry]').forEach(button=>button.addEventListener('click',()=>openJournalModal(null,state.journal.find(e=>e.id===button.dataset.editEntry))));
  app.querySelectorAll('[data-delete-entry]').forEach(button=>button.addEventListener('click',async()=>{const entry=state.journal.find(e=>e.id===button.dataset.deleteEntry);if(!entry)return;if(!confirm(`Delete this ${journalTypeLabel(entry.type).toLowerCase()} entry?`))return;state.journal=state.journal.filter(e=>e.id!==entry.id);await commit();toast('Entry deleted.');}));
}

function attachProfileHandlers() {
  document.querySelector('#save-name')?.addEventListener('click',async()=>{state.profile.name=safeText(document.querySelector('#profile-name').value,80).trim();await commit();toast('Name updated.');});
  document.querySelector('#view-results')?.addEventListener('click',()=>navigate('results'));
  document.querySelector('#resume-profile-assessment')?.addEventListener('click',()=>navigate('assessment'));
  document.querySelector('#retake-assessment')?.addEventListener('click',async()=>{if(!confirm('Retake the prototype assessment? Your previous result will be replaced, but journal and practice history will remain.'))return;state.assessment={status:'in_progress',currentIndex:0,answers:{},result:null,completedAt:null,version:APP_CONFIG.assessmentVersion};await commit({rerender:false});navigate('assessment');});
  document.querySelector('#profile-anchor')?.addEventListener('click',openSafetyAnchorModal);
  document.querySelector('#save-reminder')?.addEventListener('click',async()=>{state.profile.reminderTime=document.querySelector('#reminder-time').value||APP_CONFIG.defaultReminderTime;state.profile.remindersInterested=document.querySelector('#reminders-interest').checked;await commit({rerender:false});toast('Reminder preference saved.');});
  document.querySelector('#test-notification')?.addEventListener('click',async()=>{const result=await sendTestNotification();toast(result.ok?'Test notification sent.':`Notification not sent: ${result.reason}.`,result.ok?'success':'error');});
  app.querySelectorAll('[data-widget-size]').forEach(button=>button.addEventListener('click',()=>{ui.widgetSize=button.dataset.widgetSize;render();}));
  app.querySelectorAll('[data-widget-mode]').forEach(button=>button.addEventListener('click',()=>{ui.widgetMode=button.dataset.widgetMode;render();}));
  document.querySelector('#text-scale')?.addEventListener('input',event=>{state.profile.textScale=Number(event.target.value);document.querySelector('#text-scale-value').textContent=`${Math.round(state.profile.textScale*100)}%`;applyPreferences();scheduleSave();});
  document.querySelector('#reduced-motion')?.addEventListener('change',async event=>{state.profile.reducedMotion=event.target.checked;await commit({rerender:false});});
  document.querySelector('#install-app')?.addEventListener('click',async()=>{if(isStandalone())return toast('Amend. Daily is already running as an installed app.');if(canPromptInstall()){const result=await promptInstall();toast(result.outcome==='accepted'?'Installation started.':'Installation was not completed.');}else openInstallModal();});
  document.querySelector('#open-privacy')?.addEventListener('click',()=>navigate('privacy'));
  document.querySelector('#open-support')?.addEventListener('click',()=>navigate('support'));
  document.querySelector('#export-data')?.addEventListener('click',()=>{downloadText(`amend-daily-backup-${localDateKey()}.json`,exportState(state));toast('Data export created.');});
  document.querySelector('#import-data')?.addEventListener('click',()=>document.querySelector('#import-file').click());
  document.querySelector('#import-file')?.addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;const result=await importState(await file.text());if(!result.ok)return toast(result.errors.join(' '),'error');state=result.state;applyPreferences();render();toast('Data imported successfully.');});
  document.querySelector('#delete-data')?.addEventListener('click',async()=>{if(!confirm('Delete all Amend. Daily data stored on this device? This cannot be undone unless you have an exported backup.'))return;if(!confirm('Final confirmation: permanently reset this local prototype?'))return;state=await resetState();location.hash='#/today';render();toast('Local data deleted.');});
  document.querySelector('#version-tap')?.addEventListener('click',async()=>{versionTapCount+=1;if(versionTapCount>=7&&!state.meta.debugUnlocked){state.meta.debugUnlocked=true;await commit();toast('Prototype Logic View unlocked.');}else if(!state.meta.debugUnlocked)toast(`${7-versionTapCount} taps remaining.`);});
  document.querySelector('#open-debug')?.addEventListener('click',()=>navigate('debug'));
}

async function attachDebugHandlers() {
  document.querySelector('#back-profile')?.addEventListener('click',()=>navigate('profile'));
  document.querySelector('#download-assessment-json')?.addEventListener('click',()=>downloadText('amend-assessment-structure-v1.json',JSON.stringify(assessmentMapData(),null,2)));
  document.querySelector('#refresh-debug-status')?.addEventListener('click',populateDebugStatus);
  populateDebugStatus();
}

async function populateDebugStatus(){const target=document.querySelector('#debug-storage');if(!target)return;const status=await storageStatus();const sw=('serviceWorker'in navigator)?await navigator.serviceWorker.getRegistration('./').catch(()=>null):null;target.textContent=JSON.stringify({indexedDB:status.indexedDb,localStorage:status.localStorage,storageEstimate:status.estimate,serviceWorker:{supported:'serviceWorker'in navigator,registered:Boolean(sw),controller:Boolean(navigator.serviceWorker?.controller)},appVersion:APP_CONFIG.version,contentVersion:APP_CONFIG.contentVersion,assessmentValidation:validateAssessmentData(ASSESSMENT_V1)},null,2);}

function openDialog({ title, content, actions = '', onOpen = null, ariaLabel = title }) {
  modalRoot.innerHTML = `<div class="dialog-backdrop" role="presentation"><section class="dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(ariaLabel)}"><header class="dialog-header"><h2>${escapeHtml(title)}</h2><button class="icon-button dialog-close" aria-label="Close">×</button></header><div class="dialog-body">${content}</div>${actions ? `<footer style="margin-top:18px">${actions}</footer>` : ''}</section></div>`;
  const backdrop=modalRoot.querySelector('.dialog-backdrop');
  const keyHandler=event=>{if(event.key==='Escape')close();};
  const close=()=>{document.removeEventListener('keydown',keyHandler);modalRoot.innerHTML='';};
  modalRoot.querySelector('.dialog-close').addEventListener('click',close);
  backdrop.addEventListener('click',event=>{if(event.target===backdrop)close();});
  document.addEventListener('keydown',keyHandler);
  onOpen?.(modalRoot, close);
  requestAnimationFrame(()=>modalRoot.querySelector('input,textarea,button,select')?.focus());
  return close;
}

function openSafetyAnchorModal() {
  const a=state.profile.safeAnchor;
  openDialog({title:'Your Safety Anchor',content:`<p class="muted">Choose what feels real and accessible to your body, not what sounds impressive.</p><form id="anchor-form" class="stack" style="margin-top:16px"><div class="form-field"><label for="anchor-word">Safe word</label><input class="form-control" id="anchor-word" name="word" maxlength="60" value="${escapeHtml(a.word)}" placeholder="Steady"></div><div class="form-field"><label for="anchor-feeling">Safe feeling</label><input class="form-control" id="anchor-feeling" name="feeling" maxlength="80" value="${escapeHtml(a.feeling)}" placeholder="Calm, warmth, ease, neutrality…"></div><div class="form-field"><label for="anchor-body">Where you feel it in your body</label><input class="form-control" id="anchor-body" name="bodyLocation" maxlength="80" value="${escapeHtml(a.bodyLocation)}" placeholder="Chest, feet, shoulders…"></div><div class="form-field"><label for="anchor-colour">Safety colour</label><input class="form-control" id="anchor-colour" name="colour" type="color" value="${escapeHtml(a.colour||APP_CONFIG.brand.green)}"></div><div class="form-field"><label for="anchor-statement">Personal safety statement</label><textarea class="form-control" id="anchor-statement" name="statement" maxlength="500" placeholder="I am here now. I can slow down and choose my next action.">${escapeHtml(a.statement)}</textarea></div></form>`,actions:`<button class="button button-primary button-full" id="save-anchor">Save anchor</button>`,onOpen:(root,close)=>{root.querySelector('#save-anchor').addEventListener('click',async()=>{const data=new FormData(root.querySelector('#anchor-form'));state.profile.safeAnchor={word:safeText(data.get('word'),60).trim(),feeling:safeText(data.get('feeling'),80).trim(),bodyLocation:safeText(data.get('bodyLocation'),80).trim(),colour:safeText(data.get('colour'),20)||APP_CONFIG.brand.green,statement:safeText(data.get('statement'),500).trim()};await commit({rerender:false});close();render();toast('Safety anchor saved.');});}});
}

function openGroundingModal() {
  const word=state.profile.safeAnchor.word||'present';
  openDialog({title:'One-Minute Grounding',content:`<p class="muted">Move through this without forcing calm. The aim is to notice that you are here now.</p><div class="grounding-steps" style="margin-top:18px">${['Place both feet on the floor.','Look around and notice the current environment.','Breathe slowly, allowing the exhale to lengthen.','Repeat your safe word: '+word+'.','Notice '+(state.profile.safeAnchor.bodyLocation||'where steadiness is available in your body')+'.','Return to the next grounded action.'].map(step=>`<div class="grounding-step"><p>${escapeHtml(step)}</p></div>`).join('')}</div>`,actions:`<button class="button button-primary button-full" id="grounding-done">I am ready for the next action</button>`,onOpen:(root,close)=>root.querySelector('#grounding-done').addEventListener('click',()=>{markActivity();scheduleSave();close();toast('Return to one clear action.');})});
}

function openTaskCompletionModal() {
  const task=ensureTodayContent().task;
  openDialog({title:'Complete Today’s Practice',content:`<p><strong>${escapeHtml(task?.title||'Daily practice')}</strong></p><p class="muted" style="margin-top:6px">What did you notice?</p><div class="form-field" style="margin-top:14px"><label for="task-note">Reflection <span class="muted small">(optional)</span></label><textarea class="form-control" id="task-note" maxlength="1600" placeholder="What changed, felt difficult or became clear?"></textarea></div><div class="form-field"><label for="task-feeling">How did this feel? <span class="muted small">1 = difficult, 5 = grounded</span></label><select class="form-control" id="task-feeling"><option value="">Not rated</option>${[1,2,3,4,5].map(n=>`<option value="${n}">${n}</option>`).join('')}</select></div>`,actions:`<button class="button button-primary button-full" id="save-task-complete">Mark complete</button>`,onOpen:(root,close)=>root.querySelector('#save-task-complete').addEventListener('click',async()=>{completeTask(state,localDateKey(),{note:safeText(root.querySelector('#task-note').value,1600).trim(),feeling:root.querySelector('#task-feeling').value||null});markActivity();await commit({rerender:false});close();render();toast('Practice completed. Hold what you noticed.');})});
}

function openJournalModal(type='reflection', existing=null) {
  const selectedType=existing?.type||type||'reflection';
  const prompts={win:['What did I handle differently today?','Where did I choose presence over protection?','What am I proud of?','What did I follow through on?'],sticking_point:['What happened?','What story appeared?','What did I notice in my body?','What did I do next?','What might I need?'],pattern_noticed:['What triggered the response?','What was the first body signal?','Which protective behaviour appeared?','What choice may be available next time?'],reflection:['What is asking for my attention?','What would honest leadership look like here?']};
  openDialog({title:existing?'Edit Journal Entry':'Add Journal Entry',content:`<form id="journal-form" class="stack"><div class="form-field"><label for="entry-type">Entry type</label><select class="form-control" id="entry-type" name="type">${[['win','Win'],['sticking_point','Sticking Point'],['pattern_noticed','Pattern Noticed'],['reflection','Reflection']].map(([id,label])=>`<option value="${id}" ${selectedType===id?'selected':''}>${label}</option>`).join('')}</select></div><div class="prompt-box" id="entry-prompts">${(prompts[selectedType]||prompts.reflection).map(p=>`<button type="button" data-entry-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}</div><div class="form-field"><label for="entry-title">Title <span class="muted small">(optional)</span></label><input class="form-control" id="entry-title" name="title" maxlength="120" value="${escapeHtml(existing?.title||'')}"></div><div class="form-field"><label for="entry-notes">Notes</label><textarea class="form-control" id="entry-notes" name="notes" maxlength="6000" placeholder="Write what happened and what you noticed.">${escapeHtml(existing?.notes||'')}</textarea></div><div class="form-field"><label for="entry-feeling">Feeling <span class="muted small">(optional)</span></label><input class="form-control" id="entry-feeling" name="feeling" maxlength="80" value="${escapeHtml(existing?.feeling||'')}"></div><div class="form-field"><label for="entry-body">Body location <span class="muted small">(optional)</span></label><input class="form-control" id="entry-body" name="bodyLocation" maxlength="80" value="${escapeHtml(existing?.bodyLocation||'')}"></div><div class="form-field"><label for="entry-theme">Related theme <span class="muted small">(optional)</span></label><select class="form-control" id="entry-theme" name="relatedTheme"><option value="">None</option>${Object.values(PATTERN_THEMES).map(theme=>`<option value="${theme.id}" ${existing?.relatedTheme===theme.id?'selected':''}>${escapeHtml(theme.name)}</option>`).join('')}</select></div><label class="ack-row"><input type="checkbox" name="favourite" ${existing?.favourite?'checked':''}><span>Save as a favourite reflection</span></label></form>`,actions:`<button class="button button-primary button-full" id="save-journal-entry">${existing?'Save changes':'Add entry'}</button>`,onOpen:(root,close)=>{
    const updatePrompts=()=>{const t=root.querySelector('#entry-type').value;root.querySelector('#entry-prompts').innerHTML=(prompts[t]||prompts.reflection).map(p=>`<button type="button" data-entry-prompt="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('');attachPromptButtons();};
    const attachPromptButtons=()=>root.querySelectorAll('[data-entry-prompt]').forEach(button=>button.addEventListener('click',()=>{const notes=root.querySelector('#entry-notes');notes.value+=`${notes.value?'\n\n':''}${button.dataset.entryPrompt}\n`;notes.focus();}));
    root.querySelector('#entry-type').addEventListener('change',updatePrompts);attachPromptButtons();
    root.querySelector('#save-journal-entry').addEventListener('click',async()=>{const data=new FormData(root.querySelector('#journal-form'));const value={id:existing?.id||uid('journal'),createdAt:existing?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString(),type:data.get('type'),title:data.get('title'),notes:data.get('notes'),feeling:data.get('feeling'),bodyLocation:data.get('bodyLocation'),relatedTheme:data.get('relatedTheme')||null,linkedMessageId:state.daily.dates[localDateKey()]?.activeMessageId||null,linkedTaskId:state.daily.dates[localDateKey()]?.taskId||null,favourite:data.get('favourite')==='on'};const checked=validateJournalEntry(value);if(!checked.valid)return toast(checked.errors[0],'error');if(existing)state.journal=state.journal.map(e=>e.id===existing.id?checked.value:e);else state.journal.push(checked.value);markActivity();await commit({rerender:false});close();render();toast(existing?'Entry updated.':'Entry saved.');});
  }});
}

function openInstallModal() {
  openDialog({title:'Install Amend. Daily',content:`<p class="muted">On Android Chrome:</p><ol class="check-list" style="margin-top:14px"><li>Open the browser menu (⋮).</li><li>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.</li><li>Confirm installation.</li><li>Open Amend. Daily from the new home-screen icon.</li></ol><div class="notice" style="margin-top:14px">The automatic install button becomes available only when Chrome confirms the PWA meets its install criteria and the site is served over HTTPS.</div>`});
}

function showUpdateBanner(registration) {
  updateRegistration=registration;
  document.querySelector('.update-banner')?.remove();
  const banner=document.createElement('div');banner.className='update-banner';banner.innerHTML=`<span><strong>App update ready</strong><br><span class="small">Your local data will be preserved.</span></span><button class="button button-primary button-small">Update now</button>`;banner.querySelector('button').addEventListener('click',()=>applyServiceWorkerUpdate(updateRegistration));document.body.appendChild(banner);
}

async function init() {
  state = await loadState();
  applyPreferences();
  const validation=validateAssessmentData(ASSESSMENT_V1);
  if(!validation.valid) throw new Error(validation.errors.join(' '));
  activeRoute=currentRoute();
  startRouter(route=>{activeRoute=route;render();});
  registerServiceWorker(showUpdateBanner);
  onInstallAvailabilityChange(()=>{if(activeRoute==='profile')render();});
}

init().catch(renderFatal);
