const score = (theme, points) => ({ theme, points });
const answer = (id, text, scores, meta = {}) => ({ id, text, scores, ...meta });

export const ASSESSMENT_V1 = {
  id: 'amend-pattern-assessment-v1',
  version: '1.0-prototype',
  title: 'Your Pattern Themes',
  totalSteps: 10,
  approvalStatus: 'prototype-review-required',
  questions: [
    {
      id: 'q1', step: 1,
      text: 'When pressure rises suddenly, what tends to happen first?',
      answers: [
        answer('a', 'I react, defend myself or try to take charge.', [score('control_powerlessness', 2), score('safety_trust', 1)]),
        answer('b', 'I become quiet, distant or shut down.', [score('rejection_belonging', 2), score('worth_shame', 1)]),
        answer('c', 'I overthink, scan for problems or try to predict what will happen.', [score('safety_trust', 2), score('control_powerlessness', 1)]),
        answer('d', 'I try to keep everyone happy or fix the situation quickly.', [score('abandonment_connection', 2), score('worth_shame', 1)]),
        answer('e', 'I go numb, distract myself or disconnect from what I feel.', [score('worth_shame', 2), score('rejection_belonging', 1)])
      ]
    },
    {
      id: 'q2', step: 2,
      text: 'When someone important to you becomes distant, which thought is most likely to appear?',
      answers: [
        answer('a', 'They are going to leave me.', [score('abandonment_connection', 2)], { branchTag: 'connection' }),
        answer('b', 'I must have done something wrong or not been enough.', [score('worth_shame', 2), score('rejection_belonging', 1)], { branchTag: 'worth' }),
        answer('c', 'I am not wanted here.', [score('rejection_belonging', 2), score('abandonment_connection', 1)], { branchTag: 'connection' }),
        answer('d', 'I do not know what is happening, so I cannot trust the situation.', [score('safety_trust', 2), score('control_powerlessness', 1)], { branchTag: 'safety' }),
        answer('e', 'I need to take control and fix this immediately.', [score('control_powerlessness', 2), score('safety_trust', 1)], { branchTag: 'safety' })
      ]
    },
    {
      id: 'q3', step: 3,
      text: 'When you sensed pressure as a boy, what helped you cope?',
      alternateText: {
        connection: 'When you sensed distance or disconnection as a boy, what helped you cope?',
        safety: 'When things felt unpredictable as a boy, what helped you feel more protected?',
        worth: 'When you felt you had disappointed someone as a boy, what did you usually do?'
      },
      wordingRule: { sourceQuestion: 'q2', useAnswerBranchTag: true },
      answers: [
        answer('a', 'I became easy, quiet or invisible.', [score('rejection_belonging', 2), score('worth_shame', 1)]),
        answer('b', 'I achieved, helped or tried to be useful.', [score('worth_shame', 2), score('abandonment_connection', 1)]),
        answer('c', 'I became tough and relied on myself.', [score('abandonment_connection', 2), score('control_powerlessness', 1)]),
        answer('d', 'I tried to keep everyone calm.', [score('safety_trust', 2), score('abandonment_connection', 1)]),
        answer('e', 'I watched closely and tried to stay one step ahead.', [score('control_powerlessness', 2), score('safety_trust', 1)])
      ]
    },
    {
      id: 'q4', step: 4,
      text: 'Which need is hardest for you to ask for clearly?',
      answers: [
        answer('a', 'Reassurance and connection.', [score('abandonment_connection', 2)]),
        answer('b', 'Recognition, respect or validation.', [score('worth_shame', 2)]),
        answer('c', 'Acceptance and a sense of belonging.', [score('rejection_belonging', 2)]),
        answer('d', 'Consistency, honesty and emotional safety.', [score('safety_trust', 2)]),
        answer('e', 'Help, support or permission not to carry everything.', [score('control_powerlessness', 2), score('abandonment_connection', 1)])
      ]
    },
    {
      id: 'q5', step: 5,
      text: 'When someone criticises you, what happens internally?',
      answers: [
        answer('a', 'I feel ashamed and become hard on myself.', [score('worth_shame', 2)]),
        answer('b', 'I feel rejected or misunderstood.', [score('rejection_belonging', 2)]),
        answer('c', 'I defend myself, explain or try to prove my position.', [score('control_powerlessness', 2)]),
        answer('d', 'I worry that the relationship has changed.', [score('abandonment_connection', 2)]),
        answer('e', 'I lose trust and start scanning for what may happen next.', [score('safety_trust', 2)])
      ]
    },
    {
      id: 'q6', step: 6,
      text: 'During conflict, which response feels most familiar?',
      answers: [
        answer('a', 'I need to win, prove my point or regain control.', [score('control_powerlessness', 2)], { contextLabel: 'taking control or proving your position' }),
        answer('b', 'I leave, withdraw or stop talking.', [score('rejection_belonging', 2), score('worth_shame', 1)], { contextLabel: 'withdrawing or going quiet' }),
        answer('c', 'I agree, apologise or keep the peace even when it is not honest.', [score('abandonment_connection', 2)], { contextLabel: 'keeping the peace at your own expense' }),
        answer('d', 'I become tense, alert and ready for the situation to get worse.', [score('safety_trust', 2)], { contextLabel: 'bracing for the situation to get worse' }),
        answer('e', 'I collapse into feeling like I am the problem.', [score('worth_shame', 2)], { contextLabel: 'turning the conflict into a judgement about yourself' })
      ]
    },
    {
      id: 'q7', step: 7,
      text: 'When that response takes over, which belief is most likely sitting underneath it?',
      contextualIntroRule: { sourceQuestion: 'q6', useAnswerContextLabel: true },
      answers: [
        answer('a', 'I am only valuable when I am useful, successful or strong.', [score('worth_shame', 2)]),
        answer('b', 'People I love eventually leave.', [score('abandonment_connection', 2)]),
        answer('c', 'The real me will not be accepted.', [score('rejection_belonging', 2)]),
        answer('d', 'I have to stay alert because things can change without warning.', [score('safety_trust', 2)]),
        answer('e', 'If I let go of control, everything may fall apart.', [score('control_powerlessness', 2)])
      ]
    },
    {
      id: 'q8', step: 8,
      text: 'Where do you usually notice pressure first in your body?',
      answers: [
        answer('a', 'Tight chest, clenched jaw or braced shoulders.', [score('control_powerlessness', 2), score('safety_trust', 1)]),
        answer('b', 'Dropping stomach and an urge to chase connection.', [score('abandonment_connection', 2)]),
        answer('c', 'Tight throat and an urge to disappear or stop speaking.', [score('rejection_belonging', 2)]),
        answer('d', 'Heaviness, numbness or low energy.', [score('worth_shame', 2)]),
        answer('e', 'Restlessness, racing thoughts or constant scanning.', [score('safety_trust', 2)])
      ]
    },
    {
      id: 'q9', step: 9,
      text: 'After making a mistake, what are you most likely to do?',
      answers: [
        answer('a', 'Punish or criticise myself.', [score('worth_shame', 2)]),
        answer('b', 'Hide it or avoid being seen.', [score('rejection_belonging', 2)]),
        answer('c', 'Worry that someone will pull away from me.', [score('abandonment_connection', 2)]),
        answer('d', 'Fix, manage or control everything immediately.', [score('control_powerlessness', 2)]),
        answer('e', 'Search for certainty before I can settle again.', [score('safety_trust', 2)])
      ]
    },
    {
      id: 'q10', step: 10,
      text: 'Which statement feels like the one your system most needs to hear today?',
      answers: [
        answer('a', 'You are safe in this moment.', [score('safety_trust', 3)], { tieTheme: 'safety_trust' }),
        answer('b', 'You are enough without proving yourself.', [score('worth_shame', 3)], { tieTheme: 'worth_shame' }),
        answer('c', 'You do not have to carry this alone.', [score('abandonment_connection', 3)], { tieTheme: 'abandonment_connection' }),
        answer('d', 'You are allowed to belong and be fully seen.', [score('rejection_belonging', 3)], { tieTheme: 'rejection_belonging' }),
        answer('e', 'You can trust yourself even when you are not in control.', [score('control_powerlessness', 3)], { tieTheme: 'control_powerlessness' })
      ]
    }
  ]
};
