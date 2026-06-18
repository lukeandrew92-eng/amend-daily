// PROTOTYPE ONLY: These labels require final Amend Movement approval and are
// not presented as validated clinical categories or diagnoses.
export const PATTERN_THEMES = {
  safety_trust: {
    id: 'safety_trust',
    name: 'Safety and Trust',
    shortName: 'Safety',
    description: 'Your answers suggest that uncertainty and unpredictability may quickly activate alertness, overthinking or a need for reassurance.',
    protects: 'This pattern may be trying to protect you from being caught off guard, disappointed or emotionally unsafe.',
    underPressure: ['Scanning for what could go wrong', 'Finding it hard to settle without certainty', 'Questioning whether people or situations are safe'],
    practice: 'Build safety in the body first, then make the next clear choice from the present moment.',
    anchors: ['I am safe enough to pause before I respond.', 'I can meet uncertainty without abandoning myself.', 'My body can learn steadiness one moment at a time.'],
    groundingAction: 'Place both feet on the floor, look around the room and name three things that confirm you are here now.',
    suggestedTask: 'Pause for three slow breaths before responding to one uncertain situation today.'
  },
  worth_shame: {
    id: 'worth_shame',
    name: 'Worth and Shame',
    shortName: 'Worth',
    description: 'Your answers suggest that mistakes, criticism or unmet expectations may quickly become a judgement about your value.',
    protects: 'This pattern may be trying to protect you from rejection by pushing you to perform, improve or hide anything imperfect.',
    underPressure: ['Becoming harsh with yourself', 'Trying to prove your value through achievement', 'Withdrawing when you feel exposed'],
    practice: 'Separate what happened from who you are, then respond with honest responsibility rather than self-punishment.',
    anchors: ['I am worthy without performing for approval.', 'I can own a mistake without becoming the mistake.', 'I meet myself with respect while I grow.'],
    groundingAction: 'Place a hand on your chest and name one fact about the moment without adding judgement.',
    suggestedTask: 'Replace one self-critical sentence with a clear, responsible and respectful statement.'
  },
  abandonment_connection: {
    id: 'abandonment_connection',
    name: 'Abandonment and Connection',
    shortName: 'Connection',
    description: 'Your answers suggest that distance or disconnection may quickly create fear that you will be left, forgotten or unsupported.',
    protects: 'This pattern may be trying to protect connection by chasing, fixing, pleasing or carrying more than is yours.',
    underPressure: ['Seeking reassurance urgently', 'Over-functioning to keep people close', 'Losing contact with your own needs'],
    practice: 'Stay connected without leaving yourself. Name what you need clearly and allow others to respond.',
    anchors: ['I can stay connected without abandoning myself.', 'I am allowed to ask for support directly.', 'Distance does not automatically mean I am being left.'],
    groundingAction: 'Name what you feel, what you need and one respectful request you can make.',
    suggestedTask: 'Ask one trusted person clearly for a small form of support today.'
  },
  rejection_belonging: {
    id: 'rejection_belonging',
    name: 'Rejection and Belonging',
    shortName: 'Belonging',
    description: 'Your answers suggest that being seen, challenged or misunderstood may quickly create an urge to shrink, hide or disconnect.',
    protects: 'This pattern may be trying to protect you from the pain of being judged, excluded or told that who you are is not acceptable.',
    underPressure: ['Going quiet or withdrawing', 'Editing yourself to avoid judgement', 'Assuming you are not wanted or understood'],
    practice: 'Let yourself take up honest space while staying respectful and connected.',
    anchors: ['I am allowed to belong and be fully seen.', 'My honest voice has a place here.', 'I can remain present when I feel misunderstood.'],
    groundingAction: 'Feel your feet, lengthen your exhale and say one honest sentence without over-explaining.',
    suggestedTask: 'Share one true sentence you would normally keep to yourself.'
  },
  control_powerlessness: {
    id: 'control_powerlessness',
    name: 'Control and Powerlessness',
    shortName: 'Control',
    description: 'Your answers suggest that uncertainty, conflict or responsibility may quickly create pressure to take charge, fix or control the outcome.',
    protects: 'This pattern may be trying to protect you from helplessness, chaos or the fear that everything will fall apart if you let go.',
    underPressure: ['Reacting quickly or defensively', 'Carrying everything alone', 'Struggling to tolerate outcomes you cannot control'],
    practice: 'Lead what is yours with clarity and release what is not yours to command.',
    anchors: ['I lead with clarity even when I cannot control the outcome.', 'I can be responsible without carrying everything.', 'A pause strengthens my leadership.'],
    groundingAction: 'Write two columns: what is mine to lead and what is outside my control.',
    suggestedTask: 'Delegate, ask for help or deliberately release one thing that is not yours to carry.'
  }
};

export const THEME_PRIORITY = [
  'safety_trust',
  'worth_shame',
  'abandonment_connection',
  'rejection_belonging',
  'control_powerlessness'
];
