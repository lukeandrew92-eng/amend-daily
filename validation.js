import { safeText } from './utils.js';

const allowedEntryTypes = new Set(['win', 'sticking_point', 'pattern_noticed', 'reflection']);

export function validateJournalEntry(input) {
  const errors = [];
  const type = allowedEntryTypes.has(input?.type) ? input.type : 'reflection';
  const title = safeText(input?.title, 120).trim();
  const notes = safeText(input?.notes, 6000).trim();
  if (!title && !notes) errors.push('Add a title or reflection before saving.');
  return {
    valid: errors.length === 0,
    errors,
    value: {
      ...input,
      type,
      title,
      notes,
      feeling: safeText(input?.feeling, 80).trim(),
      bodyLocation: safeText(input?.bodyLocation, 80).trim(),
      relatedTheme: safeText(input?.relatedTheme, 80).trim() || null,
      favourite: Boolean(input?.favourite)
    }
  };
}

export function validateCalmEntry(input) {
  const value = {
    ...input,
    clarify: safeText(input?.clarify, 2000).trim(),
    affirm: safeText(input?.affirm, 1000).trim(),
    locate: safeText(input?.locate, 1200).trim(),
    model: safeText(input?.model, 2000).trim()
  };
  const errors = [];
  if (!value.clarify && !value.affirm && !value.locate && !value.model) errors.push('Complete at least one C.A.L.M. field.');
  return { valid: errors.length === 0, errors, value };
}

export function validateImportedState(input) {
  const errors = [];
  if (!input || typeof input !== 'object' || Array.isArray(input)) errors.push('The selected file is not a valid Amend. Daily export.');
  if (input?.schemaVersion !== 1) errors.push('This export uses an unsupported data version.');
  if (input?.profile && typeof input.profile !== 'object') errors.push('Profile data is malformed.');
  if (input?.journal && !Array.isArray(input.journal)) errors.push('Journal data is malformed.');
  if (input?.calmEntries && !Array.isArray(input.calmEntries)) errors.push('C.A.L.M. data is malformed.');
  if (input?.daily?.dates && typeof input.daily.dates !== 'object') errors.push('Daily-practice data is malformed.');
  return { valid: errors.length === 0, errors };
}

export function validateAssessmentData(assessment) {
  const errors = [];
  if (!assessment?.questions || !Array.isArray(assessment.questions)) errors.push('Assessment questions are missing.');
  const ids = new Set();
  for (const question of assessment?.questions || []) {
    if (!question.id || ids.has(question.id)) errors.push(`Invalid or duplicate question ID: ${question.id || 'missing'}`);
    ids.add(question.id);
    if (!Array.isArray(question.answers) || question.answers.length < 2) errors.push(`Question ${question.id} needs answer options.`);
  }
  return { valid: errors.length === 0, errors };
}
