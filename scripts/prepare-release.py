#!/usr/bin/env python3
"""Stamp a monotonically increasing release version; do not commit a bot version bump."""
from pathlib import Path
import json,re,subprocess,sys
root=Path(__file__).resolve().parents[1];style=root/'shades-v66/style.css'
text=style.read_text();match=re.search(r'^Version:\s*(\d+\.\d+\.\d+)$',text,re.M)
if not match:raise SystemExit('Missing semantic theme version')
source=tuple(map(int,match[1].split('.')))
result=subprocess.run(['gh','api','repos/pmunankarmi/shades/releases/latest'],capture_output=True,text=True)
if result.returncode:
 if 'HTTP 404' not in result.stderr:raise SystemExit('Unable to read the latest GitHub release: '+result.stderr)
 version=source
else:
 tag=json.loads(result.stdout)['tag_name'];stable=re.fullmatch(r'v?(\d+)\.(\d+)\.(\d+)',tag)
 if not stable:raise SystemExit('Unexpected latest release tag: '+tag)
 latest=tuple(map(int,stable.groups()));version=max(source,(latest[0],latest[1],latest[2]+1))
version='.'.join(map(str,version));style.write_text(text[:match.start(1)]+version+text[match.end(1):])
if len(sys.argv)>1:
 with Path(sys.argv[1]).open('a') as stream:stream.write('version='+version+'\n')
print(version)
