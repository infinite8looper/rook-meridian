"""Change one line in the site that is live now, and nothing else.

Usage: live-line-fix.py <site directory>
The page runs one bundle whose address carries its own hash, so the entry page
gets the new hash and no browser keeps the old bundle.
"""
import hashlib
import sys
from pathlib import Path

site = Path(sys.argv[1])
old = 'float visible=1.-smoothstep(.10,.46,fwidth(fold));'
new = "float visible=${this.planetGradients?'1.-smoothstep(.10,.46,fwidth(fold))':'nearHull'};"
bundle, entry = site / 'src/rook-meridian.js', site / 'index.html'
before = hashlib.sha256(bundle.read_bytes()).hexdigest()[:16]
for path in (bundle, site / 'src/renderer.js'):
    text = path.read_bytes().decode()
    if text.count(old) != 1:
        sys.exit(f'{path} does not hold the line once')
    path.write_bytes(text.replace(old, new).encode())
after = hashlib.sha256(bundle.read_bytes()).hexdigest()[:16]
page = entry.read_bytes().decode()
if page.count('?v=' + before) != 1:
    sys.exit('The entry page does not name this bundle')
entry.write_bytes(page.replace('?v=' + before, '?v=' + after).encode())
print(before, '->', after)
