// Private browser review. Capture the served game on every run, then
// publish the index last. Image URLs and feedback identify the actual pixels.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const rooms=[
 ['Hearth arrivals',[
  ['hearth-rescue-apron','Arrival','Illustration'],
  ['hearth-ward-admission','Ilyan and Rook','Illustration'],
  ['hearth-ward-departure','The ward team','Illustration']]],
 ['Arrivals bar',[
  ['hearth-bar-entrance','The entrance','Illustration'],
  ['hearth-working-counter','Olin Marr','Illustration'],
  ['hearth-through-the-bar','The aisle','Illustration'],
  ['hearth-window-table','Kade and Rook','Illustration'],
  ['hearth-bar-ward-window','Look out at admissions','3D window']]],
 ['Motor pool',[
  ['hearth-handover','The ignition key','Fitted cast'],
  ['hearth-loaner-gun','Fitted gun','3D inspection'],
  ['hearth-loaner-tag','Loaner tag','3D inspection']]],
 ['Beckford',[
  ['beckford-examination','Van Esch','Illustration'],
  ['beckford-optical-bench','Under the lamp','3D inspection']]],
 ['Lantern Anchor',[
  ['lantern-repair','Mair at the press','Illustration'],
  ['lantern-press-gauge','Runner gauge','3D instrument'],
  ['lantern-traffic-desk','The lookout','Fitted cast']]],
 ['Tobin’s workshop',[
  ['tobin-reunion','Homecoming','Illustration'],
  ['tobin-apprentice-wages','The first receipt','3D inspection'],
  ['tobin-back-door','Senet at the service door','Illustration'],
  ['tobin-back-door-phone','Service door on a phone','Illustration'],
  ['tobin-panel-receipt','Inspect the panels','3D inspection'],
  ['tobin-senet-signature','After the transfer','Illustration']]],
 ['Slate Reach',[
  ['slate-custody-transfer','Receiving deck','Illustration'],
  ['slate-medical-inspection','Return pressure','3D instrument']]]
];

export function writeRoomIndex(dir){
 const cards=rooms.map(([name,views])=>`<section><h2>${name}</h2><div>${views.map(([id,title,kind])=>{
  const file=id+'.webp',bytes=readFileSync(join(dir,file));
  if(bytes.toString('ascii',8,12)!=='WEBP')throw Error('Invalid capture '+id);
  const stamp=createHash('sha256').update(bytes).digest('hex').slice(0,12);
  return `<figure id="${id}"><a href="${file}?v=${stamp}"><img src="${file}?v=${stamp}" alt="${title}"></a>
  <figcaption><small>${kind}</small><a href="#${id}">${title}</a> <code>${stamp}</code></figcaption></figure>`;
 }).join('')}</div></section>`).join('');
 const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Room review · Rook Meridian</title><style>
body{margin:2rem auto;padding:0 3vw;background:#0b1018;color:#f1ede3;max-width:1480px;font:16px/1.5 system-ui}
a{color:#9ddaf5;text-decoration:none}h1{letter-spacing:-.04em;margin-bottom:0}h2{margin:2em 0 .6em}
section div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:1.2rem}
figure{margin:0;background:#151e2a;border:1px solid #273648;border-radius:.4rem;overflow:hidden;scroll-margin:1rem}
figure:target{border-color:#ffd98b}img{display:block;width:100%;object-fit:contain;aspect-ratio:16/10;background:#070b10}
figcaption{padding:.8em 1em}small{display:block;text-transform:uppercase;letter-spacing:.1em;color:#ffd98b}code{float:right;color:#9daebf;font-size:.75em}p{max-width:69ch}
</style><nav><a href="../motion.html">← Motion review</a> · <a href="../lantern/live/#ledger">Play the sixth entry</a></nav>
<h1>Room review</h1><p>These stills come from the running game with its controls visible. Select an image for the full frame. For feedback, send the shot title, its code and what caught your eye.</p>
${cards}</html>`;
 writeFileSync(join(dir,'index.html.new'),html);
 renameSync(join(dir,'index.html.new'),join(dir,'index.html'));
}
if(resolve(process.argv[1]||'.')===fileURLToPath(import.meta.url)){
 if(!process.argv[2])throw Error('Supply the private motion review root');
 const dir=join(process.argv[2],'rooms');
 const names=rooms.flatMap(([,shots])=>shots.map(([id])=>id));
 execFileSync(process.execPath,['scripts/generate-previews.mjs','--only',names.join(','),'--output',dir,
  ...(process.argv.includes('--canvas')?['--canvas']:[])],{stdio:'inherit'});
 writeRoomIndex(dir);
 execFileSync(process.execPath,['scripts/play/motion-review.mjs',process.argv[2]],{stdio:'inherit'});
}
