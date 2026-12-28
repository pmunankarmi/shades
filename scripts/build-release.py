#!/usr/bin/env python3
"""Build the installable theme under its stable WordPress directory name."""
from pathlib import Path
import hashlib,re,sys,zipfile
root=Path(__file__).resolve().parents[1];source=root/'shades-v66'
header=(source/'style.css').read_text();version=re.search(r'^Version:\s*(\d+\.\d+\.\d+)$',header,re.M).group(1)
if len(sys.argv)>1 and sys.argv[1].removeprefix('v')!=version:raise SystemExit('Theme version does not match requested release')
output=root/'dist';output.mkdir(exist_ok=True);target=output/'shades-v66.zip'
allowed={'.php','.css','.js','.html','.json','.svg','.png','.jpg','.jpeg','.webp','.gif','.woff','.woff2','.ttf','.otf','.pdf','.md','.txt','.mp4'}
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
 for path in sorted(source.rglob('*')):
  relative=path.relative_to(source)
  if path.is_file() and not any(part.startswith('.') for part in relative.parts) and path.suffix.lower() in allowed:
   archive.write(path,Path('shades-v66')/relative)
with zipfile.ZipFile(target) as archive:
 if archive.testzip() is not None:raise SystemExit('Corrupted release ZIP')
digest=hashlib.sha256(target.read_bytes()).hexdigest();(output/'SHA256SUMS.txt').write_text(digest+'  shades-v66.zip\n')
print('Built '+str(target)+' version '+version)
