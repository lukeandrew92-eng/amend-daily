# Data Editing Guide

The application interface is separated from its editable content. Most future Amend changes can be made in the `/data` folder without rebuilding the screens.

## 1. Product name, version and colours

Edit:

```text
app-config.js
```

Change:

- `appName`
- `shortName`
- `tagline`
- `version`
- `contentVersion`
- `brand`
- disclaimer and prototype notice

Also update the matching values in:

```text
manifest.webmanifest
index.html
service-worker.js
```

When any cached file changes, increase `CACHE_VERSION` in `service-worker.js` so installed devices receive a new cache.

## 2. Logos and icons

The exact supplied assets are stored in:

```text
amend-wordmark-source.png
amend-symbol-source.png
amend-bars-source.png
```

Transparent display versions were derived from those supplied files without redrawing the logo:

```text
amend-wordmark-white.png
amend-symbol-transparent.png
amend-bars-transparent.png
```

Replace an asset using the same file name to avoid editing code. Preserve aspect ratio and adequate transparent padding.

App icons are in `assets/icons`. Recreate all listed sizes when the master symbol changes:

- `icon-192.png`
- `icon-512.png`
- `maskable-512.png`
- `apple-touch-icon.png`
- `favicon.png`

## 3. Pattern themes

Edit:

```text
pattern-themes.js
```

Each theme contains:

```js
{
  id: 'stable_internal_id',
  name: 'User-facing name',
  shortName: 'Short label',
  description: 'Result summary',
  protects: 'What this pattern may protect',
  underPressure: ['Behaviour one', 'Behaviour two'],
  practice: 'What the participant may practise',
  anchors: ['Anchor one', 'Anchor two', 'Anchor three'],
  groundingAction: 'Immediate action',
  suggestedTask: 'Suggested daily task'
}
```

Do not change an existing internal ID after real participant records exist. Add a migration instead.

## 4. Questions, scoring and branch logic

Edit:

```text
assessment-v1.js
```

A question supports:

```js
{
  id: 'q3',
  step: 3,
  text: 'Default wording',
  alternateText: {
    connection: 'Conditional wording',
    safety: 'Another wording'
  },
  wordingRule: {
    sourceQuestion: 'q2',
    useAnswerBranchTag: true
  },
  answers: [
    {
      id: 'a',
      text: 'Answer text',
      scores: [
        { theme: 'safety_trust', points: 2 },
        { theme: 'control_powerlessness', points: 1 }
      ],
      branchTag: 'safety'
    }
  ]
}
```

The current prototype always progresses from `q1` to `q10`. The data map includes explicit next-question values so a future backend can replace sequential movement with genuine route branching.

When changing questions:

1. Increase the assessment version.
2. Keep every question and answer ID unique.
3. Confirm all score theme IDs exist in `pattern-themes.js`.
4. Confirm tie-break metadata on Question 10.
5. Run `node engine-tests.mjs`.
6. Review every possible result path with Amend Movement.

## 5. Daily statements

Edit:

```text
messages-v1.js
```

Required structure:

```js
{
  id: 'msg_unique_id',
  text: 'I lead with clarity even when I cannot control the outcome.',
  themeTags: ['control_powerlessness'],
  toneTags: ['responsibility'],
  practiceCategory: 'Aligned action',
  active: true,
  approvalStatus: 'prototype-review-required',
  version: 1
}
```

Recommended approval flow:

```text
prototype-review-required -> clinically-reviewed -> approved -> inactive
```

The current selector gives priority to the participant's primary and supporting themes, applies local feedback weights, avoids recent repeats and uses a date-based deterministic tie-break.

## 6. Accountability practices

Edit:

```text
tasks-v1.js
```

Required structure:

```js
{
  id: 'task_unique_id',
  title: 'Clear task title',
  instructions: 'One practical action the participant can complete.',
  themeTags: ['safety_trust'],
  practiceCategory: 'Breath',
  estimatedMinutes: 3,
  active: true,
  approvalStatus: 'prototype-review-required',
  version: 1
}
```

Keep tasks specific, observable and realistic for one day. Avoid instructions that require a participant to relive trauma alone.

## 7. C.A.L.M. prompts and support information

Edit:

```text
support-content.js
```

This file contains:

- C.A.L.M. starting prompts
- Immediate-support placeholder records

The support details intentionally remain placeholders. Amend Movement must insert and verify Australian emergency and crisis information before any external release.

## 8. Import compatibility

The current export schema is version `1`. When the state shape changes:

1. Increase `schemaVersion`.
2. Add a migration function in `storage.js`.
3. Continue accepting valid earlier exports where practical.
4. Reject malformed or unsupported data with a clear message.
5. Never silently discard journal entries.

## 9. Safe content review

Before publishing any new assessment or daily content, review:

- Does it avoid diagnosis and absolute claims?
- Does it avoid shame, coercion and fear?
- Is it written in present-tense, grounded language?
- Is the action safe to complete without a facilitator present?
- Does it respect the participant's right to pause?
- Has Amend recorded who approved it and which version is live?
