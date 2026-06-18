# Amend. Daily — Flat GitHub Upload Build

This edition has no subfolders. Upload every file in this folder directly to the repository root. See `UPLOAD-TO-GITHUB.md`.

# Amend. Daily - Stage 1 Prototype

Amend. Daily is a static, installable Progressive Web App prototype for Amend Movement. It combines a ten-step pattern assessment with a daily empowering statement, accountability practice, safety anchor, C.A.L.M. reflections, private journal and progress view.

The visual system is built from the supplied Amend wordmark and symbol, with the supplied brand colours:

- Amend green: `#58BA7F`
- Amend blue: `#00568F`
- Black: `#000000`
- Warm white: `#F2F1ED`

## What is included

- Mobile-first onboarding and safety acknowledgement
- Ten-step, data-driven assessment with two conditional wording branches
- Deterministic scoring and tie-breaking
- Two prototype pattern-theme results
- 43 prototype daily statements, including fallbacks
- 27 prototype accountability practices, including fallbacks
- Daily message feedback and one alternate message per day
- Task completion, notes, 1-5 reflection rating and undo
- Safety anchor and one-minute grounding sequence
- Interactive C.A.L.M. reflection flow
- Journal entries for Wins, Sticking Points, Patterns and Reflections
- Search, filters, edit, favourite and delete
- Progress statistics and local canvas chart
- Export, validated import and full local reset
- Android-oriented installation guidance
- Notification permission explainer and user-triggered test notification
- Small, medium and wide native-widget previews
- Developer logic view unlocked by tapping the app version seven times
- Offline shell, service worker, manifest, app icons and update-ready prompt

## Important prototype boundaries

This is not a diagnostic tool, therapy service or emergency service. All sample assessment labels, questions, messages, tasks and interpretations are marked for Amend Movement review.

Stage 1 stores information locally on the participant's device. There is no login, server, cloud sync, analytics or admin dashboard.

Scheduled push notifications while the app is closed need a connected server-side Web Push system. A true Android home-screen widget needs a native Android component. Both are documented in the roadmap files.

## Run locally

A PWA must be served over HTTP or HTTPS. Do not open `index.html` directly from the file manager.

From the project folder:

```bash
python -m http.server 8080
```

Then open:

```text
http://localhost:8080
```

For an Android phone on the same network, use the computer's local IP address and make sure the firewall permits the port. Installation and service-worker behaviour generally require HTTPS outside localhost, so GitHub Pages is the recommended test environment.

## GitHub Pages deployment

See `DEPLOYMENT.md` for exact steps.

## Editing content

See `DATA-EDITING-GUIDE.md`. The main editable files are:

```text
app-config.js
pattern-themes.js
assessment-v1.js
messages-v1.js
tasks-v1.js
support-content.js
```

## Data storage

The app saves one state object in IndexedDB and keeps a localStorage fallback. User-entered journal text is escaped before rendering and is not included in notifications, URLs or document titles.

A participant should export a JSON backup before clearing browser data or uninstalling.

## Developer logic view

Open Profile and tap the App version row seven times. The developer view displays:

- Stored assessment answers
- Raw scores
- Daily selections
- Relevance weights
- Storage and service-worker status
- Decision-tree nodes and score routes
- Export preview
- Downloadable assessment JSON

## Testing completed in this handover

Automated checks completed in the build environment:

- JavaScript syntax validation
- Manifest JSON validation
- Assessment, branch, score, tie-break and content-count tests
- Full in-memory headless-browser workflow: onboarding, ten questions, results, daily feedback, alternate statement, task completion, journal add/edit, C.A.L.M. save, progress, widget preview and developer view
- Mobile and desktop visual screenshot review
- Static asset and relative-path audit

Actual Samsung/Pixel installation, notification permission, service-worker update and offline relaunch must still be tested from the deployed HTTPS GitHub Pages URL. See `TEST-REPORT.md`.

## Project structure

```text
/
  index.html
  offline.html
  manifest.webmanifest
  service-worker.js
  README.md
  DATA-EDITING-GUIDE.md
  DEPLOYMENT.md
  TEST-REPORT.md
  PHASE-2.md
  NATIVE-WIDGET-ROADMAP.md
  HANDOVER-CHECKLIST.md

  /assets
    /icons
    /images
    /logos

  /css
    reset.css
    variables.css
    components.css
    app.css

  /data
    app-config.js
    pattern-themes.js
    assessment-v1.js
    messages-v1.js
    tasks-v1.js
    support-content.js

  /js
    app.js
    router.js
    storage.js
    assessment-engine.js
    message-engine.js
    task-engine.js
    notifications.js
    install.js
    charts.js
    validation.js
    utils.js

  /tests
    engine-tests.mjs
    ui-workflow-test.py
    static-audit.py
```

## Licence and content approval

The supplied Amend logos and workbook-derived product direction remain the property of their respective owner. Confirm permissions, privacy wording, support contacts and all therapeutic content before public release.
