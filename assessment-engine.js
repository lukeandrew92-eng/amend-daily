import { ASSESSMENT_V1 } from './assessment-v1.js';
import { PATTERN_THEMES, THEME_PRIORITY } from './pattern-themes.js';

export function findQuestion(questionId) {
  return ASSESSMENT_V1.questions.find(q => q.id === questionId) || null;
}

export function findAnswer(questionId, answerId) {
  return findQuestion(questionId)?.answers.find(a => a.id === answerId) || null;
}

export function getQuestionAt(index, answers = {}) {
  const question = ASSESSMENT_V1.questions[index];
  if (!question) return null;
  let text = question.text;
  let contextualIntro = '';
  if (question.wordingRule?.useAnswerBranchTag) {
    const sourceAnswerId = answers[question.wordingRule.sourceQuestion];
    const sourceAnswer = findAnswer(question.wordingRule.sourceQuestion, sourceAnswerId);
    if (sourceAnswer?.branchTag && question.alternateText?.[sourceAnswer.branchTag]) text = question.alternateText[sourceAnswer.branchTag];
  }
  if (question.contextualIntroRule?.useAnswerContextLabel) {
    const sourceAnswerId = answers[question.contextualIntroRule.sourceQuestion];
    const sourceAnswer = findAnswer(question.contextualIntroRule.sourceQuestion, sourceAnswerId);
    if (sourceAnswer?.contextLabel) contextualIntro = `You described ${sourceAnswer.contextLabel}.`;
  }
  return { ...question, text, contextualIntro };
}

export function calculateScores(answers = {}) {
  const totals = Object.fromEntries(THEME_PRIORITY.map(id => [id, 0]));
  for (const question of ASSESSMENT_V1.questions) {
    const selected = question.answers.find(a => a.id === answers[question.id]);
    for (const score of selected?.scores || []) {
      if (score.theme in totals) totals[score.theme] += Number(score.points) || 0;
    }
  }
  return totals;
}

function q1TieTheme(answers) {
  const selected = findAnswer('q1', answers.q1);
  if (!selected?.scores?.length) return null;
  return [...selected.scores].sort((a, b) => b.points - a.points)[0]?.theme || null;
}

function q10TieTheme(answers) {
  return findAnswer('q10', answers.q10)?.tieTheme || null;
}

export function rankThemes(scores, answers = {}) {
  const q10 = q10TieTheme(answers);
  const q1 = q1TieTheme(answers);
  return [...THEME_PRIORITY].sort((a, b) => {
    const scoreDiff = (scores[b] || 0) - (scores[a] || 0);
    if (scoreDiff) return scoreDiff;
    if (a === q10 && b !== q10) return -1;
    if (b === q10 && a !== q10) return 1;
    if (a === q1 && b !== q1) return -1;
    if (b === q1 && a !== q1) return 1;
    return THEME_PRIORITY.indexOf(a) - THEME_PRIORITY.indexOf(b);
  });
}

export function calculateResult(answers = {}) {
  const scores = calculateScores(answers);
  const ranked = rankThemes(scores, answers);
  return {
    assessmentId: ASSESSMENT_V1.id,
    version: ASSESSMENT_V1.version,
    completedAt: new Date().toISOString(),
    scores,
    ranked,
    primaryTheme: ranked[0],
    supportingTheme: ranked[1],
    primary: PATTERN_THEMES[ranked[0]],
    supporting: PATTERN_THEMES[ranked[1]],
    tieBreakers: { question10Theme: q10TieTheme(answers), question1Theme: q1TieTheme(answers) }
  };
}

export function getAnswerSummary(answers = {}) {
  return ASSESSMENT_V1.questions.map(question => {
    const selected = question.answers.find(a => a.id === answers[question.id]);
    return { questionId: question.id, question: question.text, answerId: selected?.id || null, answer: selected?.text || null, scores: selected?.scores || [] };
  });
}

export function assessmentMapData() {
  return {
    id: ASSESSMENT_V1.id,
    version: ASSESSMENT_V1.version,
    nodes: ASSESSMENT_V1.questions.map(question => ({
      id: question.id,
      step: question.step,
      text: question.text,
      alternateText: question.alternateText || null,
      wordingRule: question.wordingRule || null,
      contextualIntroRule: question.contextualIntroRule || null,
      answers: question.answers.map(answer => ({ id: answer.id, text: answer.text, scores: answer.scores, branchTag: answer.branchTag || null, nextQuestion: question.step < ASSESSMENT_V1.totalSteps ? `q${question.step + 1}` : 'result' }))
    })),
    resultThemes: Object.values(PATTERN_THEMES).map(t => ({ id: t.id, name: t.name })),
    tieBreakOrder: ['Question 10 selected theme', 'Question 1 dominant theme', 'Fixed theme priority']
  };
}
