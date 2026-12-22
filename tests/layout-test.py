"""Validate editable bindings and the V7 design without WordPress or service requests."""
from pathlib import Path
import json
import re

theme = Path(__file__).resolve().parents[1] / 'shades-v66'
manifest = json.loads((theme / 'content/manifest.json').read_text())
checked = 0
for lang in ('en', 'ar'):
    shared = json.loads((theme / f'content/global-{lang}.json').read_text())
    for page in manifest.values():
        slug = page['template']
        schema = json.loads((theme / f'content/{lang}/{slug}-fields.json').read_text())
        fields = schema['fields'] + shared
        names = {f['name']: f for f in fields}
        assert len(names) == len(fields), (lang, slug, 'duplicate field names')
        html = (theme / f'content/{lang}/{slug}.html').read_text()
        for kind, name in re.findall(r'\{\{([tiu]):([^}]+)\}\}', html):
            assert name in names and names[name]['kind'] == kind, (lang, slug, name)
        data = json.loads((theme / f'content/{lang}/{slug}.json').read_text())
        # The source retains the historical detail page, but no upcoming listing.
        if slug != 'whats-on-jazz-night':
            assert data['events'] == [], (lang, slug, 'expired event in upcoming listing')
        assert data['booking']['live_hosts'] == []
        assert data['booking']['service'] == ''
        if slug == 'stay-hotel':
            assert len(schema['fields']) == 133
            assert 'ht-hero' in html and 'ht-intro' in html and 'ht-book' in html
            assert 'srcset=' not in html, 'Original source candidates would override edited images'
            for field in schema['fields']:
                if field['kind'] == 'i':
                    assert (theme / 'assets' / field['default'].removeprefix('{{asset}}').lstrip('/')).is_file()
        if slug == 'whats-on':
            assert 'data-ev-fixed' not in html
            assert 'data-no-events' in html
        checked += 1
css = (theme / 'assets/css/shades.css').read_text()
assert '@keyframes fxSun' in css and 'symbol-white.svg' in css
print(f'Passed: {checked} bilingual layouts, field bindings, hotel assets and V7 configuration.')
