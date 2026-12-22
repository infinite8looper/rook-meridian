"""Pair current desktop and phone captures for local visual inspection."""
import argparse
from html import escape
from pathlib import Path
import json
import shutil

# Copy only the selected gameplay captures, never save records or session data.
def gather(directory):
    rows = json.loads((directory / 'cues.json').read_text())
    images = {}
    for row in rows:
        if row['insert']:
            images[row['insert']] = f"{row['room']}-{row['line']:02}-{row['insert']}-2s.jpg"
    return images


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('desktop', type=Path, help='Complete branch, e.g. desktop/faces')
    parser.add_argument('phone', type=Path, help='Complete branch, e.g. phone/windows')
    parser.add_argument('output', type=Path, help='Fresh local review directory')
    args = parser.parse_args()
    names = [('scan', 'The customs key'), ('crossing', 'Red Mesa clearance'),
             ('terms', 'Kade’s terms'), ('manifest', 'Lonner’s folded list'),
             ('lift', 'The service lift'), ('mark', 'The marked name')]
    pairs = [(name, gather(directory), directory) for name, directory in
             [('Desktop', args.desktop), ('Landscape phone', args.phone)]]
    for _, files, directory in pairs:
        for key, _ in names:
            if key not in files or not (directory / files[key]).is_file():
                parser.error(f'Missing {key} capture in {directory}')
    args.output.mkdir(parents=True)
    cards, links = [], []
    for index, (key, title) in enumerate(names, 1):
        links.append(f'<a href="#{key}">{title}</a>')
        figures = []
        for device, files, directory in pairs:
            image = f'{device.split()[0].lower()}-{key}.jpg'
            shutil.copyfile(directory / files[key], args.output / image)
            figures.append(f'<figure><figcaption>{device}</figcaption><a href="{image}">'
                           f'<img src="{image}" alt="{escape(title)} on {device}"></a></figure>')
        cards.append(f'<section id="{key}"><h2><b>0{index}</b> {title}</h2>'
                     f'<div>{"".join(figures)}</div></section>')
    (args.output / 'index.html').write_text("""<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Rook Meridian · Hearth review</title>
<style>
body{font:16px/1.5 system-ui;background:#07131b;color:#e4edf3;margin:4vw auto;width:min(94vw,1860px)}
h1,h2{font-weight:550;letter-spacing:-.035em;margin:.25em 0}
h1{font-size:clamp(30px,4vw,62px)}
summary,small,figcaption,b{font:14px monospace;color:#ffcb88;text-transform:uppercase;letter-spacing:.09em}
nav{display:flex;flex-wrap:wrap;gap:8px}nav a{padding:7px 11px;border:1px solid #324552}
a{color:#a6dcee;text-underline-offset:.18em}nav a{text-decoration:none}
nav a:hover,nav a:focus{background:#17303f}section{margin:36px 0;border-top:1px solid #39505c;padding-top:18px}
div{display:grid;gap:18px;grid-template-columns:1fr 1fr}figure{margin:0}
img{width:100%;display:block;margin-top:7px}figcaption{color:#a3bcce}
@media(max-width:920px){div{grid-template-columns:1fr}}
</style>
<small>Rook Meridian · Hearth spaceport</small><h1>The customs key</h1>
<p>Six moments from the playable briefing, captured two seconds into each shot.
Select an image for full resolution or <a href="../handoffs/review-starts.html?start=ashbybar">play the scene</a>.</p>
<nav>""" + ''.join(links) + '</nav>' + ''.join(cards))


if __name__ == '__main__':
    main()
