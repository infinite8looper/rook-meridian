// node scripts/review-tow.mjs TOW_TAKE NO_TOW_TAKE NEW_DIRECTORY
// Use TRACK_TOW=1 on two flights with the same build and starting pilot.
import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [assist,miss,out]=process.argv.slice(2);
assert.ok(assist&&miss&&out,'Supply the two captures and a fresh directory');
const takes=[assist,miss].map((dir,i)=>{
 const log=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'));
 assert.equal(log.name,'record-launch');
 assert.equal(log.errors.length,0);
 const notes=log.notes.filter(row=>row.text.startsWith('{')).map(row=>JSON.parse(row.text));
 const {pilot,bundle}=notes.find(n=>n.launchSource).launchSource;
 assert.match(pilot,/^[a-f0-9]{64}$/);
 assert.match(bundle,/^[a-f0-9]{16}$/);
 const start=notes.find(n=>n.phase==='blockade'),end=notes.find(n=>n.phase==='evacuate');
 assert.ok(start.tow&&start.boats.some(([id])=>id===2));
 assert.equal(end.may.outcome,i?'lost':'free');
 assert.equal(end.escaped.includes(2),!i);
 assert.ok(statSync(join(dir,'tow.mp4')).size>0);
 for(const name of ['cable-astern','bridge',...i?[]:['line','parted']])
  assert.ok(log.screenshots.some(shot=>shot.name===name));
 return {pilot,bundle,viewport:log.viewport,renderer:log.renderer};
});
assert.deepEqual(takes[0],takes[1],'Repeat both flights from the same pilot on the same build and viewport');
mkdirSync(out);
for(const [i,dir] of [assist,miss].entries()){
 copyFileSync(join(dir,'tow.mp4'),join(out,i?'loss.mp4':'rescue.mp4'));
 copyFileSync(join(dir,i?'cable-astern.png':'line.png'),join(out,i?'loss.png':'rescue.png'));
}
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Little May · Rook Meridian</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{background:#07101a;color:#d8edf4;max-width:1200px;margin:2vw auto;padding:0 2%;font:16px/1.45 system-ui}
h1{font-size:clamp(24px,4vw,36px);margin:8px 0}small{color:#edc693;font:14px/1.6 monospace}
video{width:100%;display:block;margin:12px 0}nav{display:flex;gap:8px;flex-wrap:wrap}
button{font:inherit;color:#e4f5ff;background:#102532;border:1px solid #527987;padding:10px 16px;cursor:pointer}
button:hover{border-color:#edc693}button[aria-pressed=true]{background:#edc693;color:#132332}
</style>
<small>FROSTLINE &nbsp; / &nbsp; AFT CAMERA &nbsp; / &nbsp; ${takes[0].bundle}</small>
<h1>Little May</h1>
<p>Downriver is breaking up. A cable still holds the last boat to the ship. Both flights start with the same 22 seconds on the clock.</p>
<nav><button data-take="rescue" aria-pressed="true">Tractor rescue</button><button data-take="loss" aria-pressed="false">Without assistance</button></nav>
<video controls playsinline muted poster="rescue.png" src="rescue.mp4"></video>
<nav><button data-at="0">Restart</button><button id="moment" data-at="5">Watch the pull</button><button id="slow" aria-pressed="false">Half speed</button></nav>
<script>
const v=document.querySelector('video'),moment=document.querySelector('#moment'),slow=document.querySelector('#slow');
function run(t){v.currentTime=t;v.playbackRate=slow.ariaPressed==='true'?.5:1;v.play()}
for(const b of document.querySelectorAll('[data-take]'))b.onclick=()=>{
 const name=b.dataset.take,rescue=name==='rescue';
 for(const other of document.querySelectorAll('[data-take]'))other.ariaPressed=String(other===b);
 moment.dataset.at=rescue?'5':'18';moment.textContent=rescue?'Watch the pull':'Watch the break';
 v.poster=name+'.png';v.src=name+'.mp4';run(0);
};
for(const b of document.querySelectorAll('[data-at]'))b.onclick=()=>run(+b.dataset.at);
slow.onclick=()=>{slow.ariaPressed=String(slow.ariaPressed!=='true');run(v.currentTime)};
</script></html>`);
