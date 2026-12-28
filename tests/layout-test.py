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
        for kind, name in re.findall(r'\{\{([tiuv]):([^}]+)\}\}', html):
            assert name in names and names[name]['kind'] == kind, (lang, slug, name)
        data = json.loads((theme / f'content/{lang}/{slug}.json').read_text())
        # The source retains the historical detail page, but no upcoming listing.
        if slug != 'whats-on-jazz-night':
            assert data['events'] == [], (lang, slug, 'expired event in upcoming listing')
        assert data['booking']['live_hosts'] == []
        assert data['booking']['service'] == ''
        if slug == 'stay-hotel':
            assert 'ht-hero' in html and 'ht-intro' in html and 'ht-book' in html
            assert 'srcset=' not in html, 'Original source candidates would override edited images'
            for field in schema['fields']:
                if field['kind'] == 'i':
                    assert (theme / 'assets' / field['default'].removeprefix('{{asset}}').lstrip('/')).is_file()
        if slug == 'stay':
            assert html.count('data-bk-card=') == 6
            assert 'data-fld="checkin"' in html and 'data-kind-btn="all"' in html
            assert 'Check availability' in html or 'تحقق من التوافر' in html
        if slug == 'whats-on':
            assert 'data-ev-fixed' not in html
            assert 'data-no-events' in html
        checked += 1
css = (theme / 'assets/css/shades.css').read_text()
assert '@keyframes fxSun' in css and 'symbol-white.svg' in css
experiences = json.loads((theme / 'content/experiences/manifest.json').read_text())
assert len(experiences) == 9
for lang in ('en', 'ar'):
    for key in experiences:
        info = json.loads((theme / f'content/experiences/{lang}/{key}.json').read_text())
        fields = {f['name']: f['kind'] for f in info['fields']}
        html = (theme / f'content/experiences/{lang}/{key}.html').read_text()
        for kind, name in re.findall(r'\{\{([tiuv]):([^}]+)\}\}', html):
            assert fields[name] == kind
        assert info['title_field'] in fields and info['image_field'] in fields
        assert info['body_field'] in fields
        assert f'id="{key}"' in html
        page_fields={f['name']:f for f in json.loads((theme / f'content/{lang}/experience-fields.json').read_text())['fields']}
        for name in fields:assert name in page_fields, (lang,key,'missing fallback binding',name)
print(f'Passed: {checked} bilingual layouts, field bindings, hotel assets and V7 configuration.')
