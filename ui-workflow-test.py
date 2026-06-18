"""In-memory UI workflow test.

Requires Python Playwright and an available Chromium executable. It bundles the
plain ES modules only for the test page; it does not alter the production files.
"""
from pathlib import Path
import re
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
ORDER = [
    'app-config.js', 'pattern-themes.js', 'assessment-v1.js',
    'messages-v1.js', 'tasks-v1.js', 'support-content.js',
    'utils.js', 'validation.js', 'storage.js',
    'assessment-engine.js', 'message-engine.js', 'task-engine.js',
    'router.js', 'install.js', 'notifications.js', 'charts.js',
    'app.js'
]


def build_test_html():
    parts = []
    for rel in ORDER:
        text = (ROOT / rel).read_text()
        text = re.sub(r'^import\s+.*?;\s*$', '', text, flags=re.M)
        text = re.sub(r'^export\s+', '', text, flags=re.M)
        parts.append(text)
    css = '\n'.join((ROOT / rel).read_text() for rel in [
        'reset.css', 'variables.css', 'components.css', 'app.css'
    ])
    return f'''<!doctype html><html><head><meta charset="utf-8">
    <style>{css}\nimg{{visibility:hidden}}</style></head><body>
    <a class="skip-link" href="#main-content">Skip</a>
    <div id="app"><main>Boot</main></div><div id="modal-root"></div>
    <div id="toast-root" class="toast-region"></div>
    <script>{'\n'.join(parts)}</script></body></html>'''


chromium = shutil.which('chromium') or shutil.which('chromium-browser') or shutil.which('google-chrome')
if not chromium:
    raise SystemExit('A Chromium executable is required for this optional UI test.')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True, executable_path=chromium, args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, accept_downloads=True)
    page.set_default_timeout(7000)
    errors = []
    page.on('console', lambda msg: errors.append(f'console {msg.type}: {msg.text}') if msg.type == 'error' else None)
    page.on('pageerror', lambda error: errors.append(f'pageerror: {error}'))
    page.set_content(build_test_html())
    page.wait_for_timeout(300)

    page.click('#begin-onboarding')
    page.click('#onboarding-next')
    page.check('#safety-ack')
    page.click('#onboarding-next')
    page.fill('#setup-name', 'Luke')
    page.fill('#setup-safe-word', 'Steady')
    page.click('#onboarding-next')
    assert page.locator('.assessment-shell').count() == 1

    for choice in ['a', 'd', 'b', 'e', 'c', 'b', 'd', 'a', 'e', 'b']:
        page.click(f'[data-answer="{choice}"]')
        assert page.locator('#assessment-next').is_enabled()
        page.click('#assessment-next')

    assert page.locator('.theme-result').count() == 2
    page.click('#enter-app')
    assert page.locator('.daily-statement').count() == 1

    page.click('[data-feedback="no"]')
    page.click('[data-need="clarity"]')
    page.click('#alternate-message')
    assert page.locator('#alternate-message').is_disabled()

    page.click('#complete-task')
    page.fill('#task-note', 'I paused before reacting and noticed my shoulders soften.')
    page.select_option('#task-feeling', '4')
    page.click('#save-task-complete')
    assert page.locator('#undo-task').count() == 1

    page.click('[data-quick-journal="win"]')
    page.fill('#entry-title', 'Stayed present')
    page.fill('#entry-notes', 'I listened without fixing.')
    page.click('#save-journal-entry')
    page.click('[data-route="journal"]')
    assert page.locator('.journal-card').count() == 1

    page.click('[data-edit-entry]')
    page.fill('#entry-title', 'Stayed present in conversation')
    page.click('#save-journal-entry')
    assert 'Stayed present in conversation' in page.locator('.journal-card').inner_text()

    page.click('[data-route="practice"]')
    page.fill('#calm-clarify', 'Lead one hard conversation calmly.')
    page.fill('#calm-affirm', 'I speak with calm strength.')
    page.fill('#calm-locate', 'Warmth in my chest.')
    page.fill('#calm-model', 'Pause, listen, then speak clearly.')
    page.click('#calm-form button[type="submit"]')

    page.click('[data-route="progress"]')
    assert page.locator('#activity-chart').count() == 1
    page.click('[data-route="profile"]')
    page.click('[data-widget-size="wide"]')
    assert page.locator('.widget.wide').count() == 1

    for _ in range(7):
        page.click('#version-tap')
    assert page.locator('#open-debug').count() == 1
    page.click('#open-debug')
    assert page.locator('.logic-node').count() == 10

    with page.expect_download() as download_info:
        page.click('#download-assessment-json')
    assert download_info.value.suggested_filename.endswith('.json')

    assert not errors, '\n'.join(errors)
    browser.close()

print('UI workflow passed')
