from pathlib import Path
from PIL import Image
import json
import re
import subprocess
import sys

ROOT = Path(__file__).resolve().parent

required = [
    'index.html', 'offline.html', 'manifest.webmanifest', 'service-worker.js',
    'README.md', 'DATA-EDITING-GUIDE.md', 'DEPLOYMENT.md', 'PHASE-2.md',
    'NATIVE-WIDGET-ROADMAP.md', 'HANDOVER-CHECKLIST.md', 'TEST-REPORT.md',
    'app.js', 'storage.js', 'assessment-engine.js',
    'assessment-v1.js', 'messages-v1.js', 'tasks-v1.js',
    'icon-192.png', 'icon-512.png',
    'maskable-512.png', 'amend-wordmark-white.png'
]

missing = [item for item in required if not (ROOT / item).exists()]
assert not missing, f'Missing required files: {missing}'

manifest = json.loads((ROOT / 'manifest.webmanifest').read_text())
for key in ['id', 'name', 'short_name', 'start_url', 'scope', 'display', 'icons']:
    assert key in manifest, f'Manifest missing {key}'
assert manifest['start_url'].startswith('./'), 'start_url must remain repository-relative'
assert manifest['scope'] == './', 'scope must support GitHub Pages subfolders'

expected_sizes = {
    'icon-192.png': (192, 192),
    'icon-512.png': (512, 512),
    'maskable-512.png': (512, 512)
}
for rel, size in expected_sizes.items():
    with Image.open(ROOT / rel) as image:
        assert image.size == size, f'{rel} is {image.size}, expected {size}'

# Parse every project JavaScript file with Node.
for path in sorted([p for p in ROOT.glob('*.js') if p.name != 'service-worker.js'] + [ROOT / 'service-worker.js']):
    result = subprocess.run(['node', '--check', str(path)], capture_output=True, text=True)
    assert result.returncode == 0, f'JavaScript syntax error in {path}: {result.stderr}'

# Confirm service-worker shell paths exist.
sw = (ROOT / 'service-worker.js').read_text()
match = re.search(r'const APP_SHELL = \[(.*?)\];', sw, re.S)
assert match, 'APP_SHELL list not found'
paths = re.findall(r"'([^']+)'", match.group(1))
for item in paths:
    if item == './':
        continue
    assert item.startswith('./'), f'Non-relative service-worker path: {item}'
    assert (ROOT / item[2:]).exists(), f'Service-worker path does not exist: {item}'

# No runtime CDN or external network dependency in application source.
source_files = [ROOT / 'index.html', ROOT / 'offline.html', ROOT / 'manifest.webmanifest', ROOT / 'service-worker.js'] + list(ROOT.glob('*.js')) + list(ROOT.glob('*.css'))
for path in source_files:
    text = path.read_text(errors='ignore')
    assert 'https://' not in text and 'http://' not in text, f'External runtime URL found in {path}'

print('Static audit passed')
