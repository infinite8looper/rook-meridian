import fs from 'node:fs';
import path from 'node:path';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// Only the screenshots the browser just wrote belong to this flight. Never
// enumerate the shots directory, which may still contain an earlier run.
export function writeFlightReview(out, frames, title = 'Campaign flight') {
  const cards = frames.map(({file, label, note}, i) => {
    const src = path.relative(out, file).split(path.sep).map(encodeURIComponent).join('/');
    const number = String(i + 1).padStart(2, '0');
    return `<figure id="frame-${number}">
      <a href="${src}"><img loading="lazy" alt="${escape(label)}" src="${src}"></a>
      <figcaption><a href="#frame-${number}">${number}</a> ${escape(label)}
      <small>${escape(note || '')}</small></figcaption></figure>`;
  });
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rook Meridian · ${escape(title)}</title>
<style>
  *{box-sizing:border-box}body{margin:4vw auto;background:#060f17;color:#effafa;font:16px/1.5 system-ui;width:min(94%,1580px)}
  header{margin:0 0 2rem}b,figcaption a{letter-spacing:.1em;text-transform:uppercase;color:#f3bf70;font:600 14px monospace}
  h1{margin:.25em 0;font-size:clamp(26px,4vw,46px)}p,small{color:#aac9d2}p{margin:0}
  main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,540px),1fr));gap:2rem}
  figure{margin:0;background:#10202c;border:1px solid #244252;scroll-margin:1rem}
  figure:target,a:focus-visible{outline:2px solid #f3bf70}img{display:block;width:100%}
  figcaption{padding:1rem}figcaption a{margin-right:.4em}small{display:block;margin-top:.4em}
</style>
<header><b>Rook Meridian / Flight recorder</b><h1>${escape(title)}</h1>
<p>Open a frame at full size. Include its number when reporting a problem.</p></header>
<main>${cards.join('\n')}</main></html>`;
  fs.writeFileSync(path.join(out, 'review.html'), html);
}
