# Test Report

Build tested: `0.9.0-prototype`

## Automated tests completed

### Engine tests

Command:

```bash
node engine-tests.mjs
```

Verified:

- Ten assessment questions exist.
- Five prototype themes exist.
- Every theme has at least seven statements.
- Every theme has at least five tasks.
- Conditional Question 3 wording changes from Question 2.
- Question 7 contextual wording reflects Question 6.
- Scoring returns a primary and supporting theme.
- Tie-breaking is deterministic.
- The developer decision map contains ten nodes.

### Headless workflow test

Command:

```bash
python ui-workflow-test.py
```

Verified in an in-memory Chromium page:

- Fresh splash and onboarding
- Safety acknowledgement
- Basic setup
- All ten assessment steps
- Results screen with two themes
- Daily statement selection
- “Not today” feedback
- Feedback need selection
- One alternate statement
- Task completion, note and rating
- Journal add and edit
- C.A.L.M. entry
- Progress screen and chart element
- Widget size preview
- Name update
- Seven-tap developer unlock
- Ten-node logic map
- Assessment JSON download
- No page or console errors during the tested workflow

### Static audit

Command:

```bash
python static-audit.py
```

Verified:

- Manifest parses as JSON.
- Required manifest fields and icon files exist.
- Required project files exist.
- JavaScript parses with Node.
- Service-worker shell paths resolve to real files.
- Application source does not require an external CDN.
- Relative GitHub Pages paths are used.

## Visual review completed

- 540 x 960 mobile Today screen
- 1280 x 720 desktop Today screen
- Long developer screen on a narrow viewport

The supplied Amend wordmark and symbol display correctly in the generated screenshots.

## Tests still required on deployed hardware

These were not claimed as completed in the build container:

- Real Android Chrome PWA installation
- Samsung launcher icon and standalone mode
- Pixel launcher icon and standalone mode
- Service-worker update activation from a second GitHub Pages deployment
- Full offline relaunch after device reboot
- Browser notification permission and test notification
- Android back-button behaviour across all screens and open dialogs
- Keyboard behaviour on small Android screens
- Screen-reader testing with TalkBack
- Data persistence after actual browser and phone restart
- Storage pressure and browser clean-up behaviour

## Known Stage 1 limitations

- No cloud account or multi-device sync
- No reliable scheduled background notification
- No native Android home-screen widget
- Lock-screen widget behaviour is not provided
- Support contacts remain deliberate placeholders
- Prototype content is not approved for public therapeutic use
