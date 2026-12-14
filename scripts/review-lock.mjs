// node scripts/review-lock.mjs BEFORE AFTER SECOND_PILOT NEW_DIRECTORY
// Supply fresh TRACK_LOCK=1 recordings from record-launch.mjs. The first
// two must use identical pilot bytes, the last two the same compiled game.
import assert from 'node:assert/strict';
import {copyFileSync,mkdirSync,readFileSync,statSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const [before,after,second,out]=process.argv.slice(2);
assert.ok(out,'Supply three recorded crossings and a new directory');
const dirs=[before,after,second];
const takes=dirs.map(dir=>{
 const log=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'));
 assert.equal(log.name,'record-launch');
 assert.equal(log.errors.length,0);
 const notes=log.notes.map(row=>row.text);
 const {pilot,bundle}=JSON.parse(notes.find(t=>t.startsWith('{"launchSource":'))).launchSource;
 assert.match(pilot,/^[a-f0-9]{64}$/);
 assert.match(bundle,/^[a-f0-9]{16}$/);
 const count=notes.find(t=>t.includes(' live frames over '));
 assert.ok(count&&log.screenshots.some(s=>s.name==='under-the-keel'));
 assert.ok(statSync(join(dir,'lock.mp4')).size>0);
 const camera=notes.find(t=>t.startsWith('{"lockView":'));
 const view=camera?JSON.parse(camera).lockView:'cockpit';
 return {pilot,bundle,view,viewport:log.viewport,renderer:log.renderer,started:log.startedAt,count};
});
const chase=takes[1].view==='chase';
assert.deepEqual(takes.map(t=>t.view),chase?['chase','chase','chase-rear']:['cockpit','cockpit','cockpit']);
assert.equal(takes[0].pilot,takes[1].pilot);
assert.notEqual(takes[0].bundle,takes[1].bundle);
assert.equal(takes[1].bundle,takes[2].bundle);
assert.notEqual(takes[1].pilot,takes[2].pilot);
assert.equal(new Set(takes.map(t=>t.started)).size,3);
for(const t of takes){
 assert.deepEqual(t.viewport,takes[0].viewport);
 assert.equal(t.renderer,takes[0].renderer);
}
mkdirSync(out);
for(const [i,dir] of dirs.entries()){
 copyFileSync(join(dir,'lock.mp4'),join(out,i+'.mp4'));
 copyFileSync(join(dir,'under-the-keel.png'),join(out,i+'.png'));
}
writeFileSync(join(out,'takes.json'),JSON.stringify(takes,null,2)+'\n');
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Under the keel · Rook Meridian</title><link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:2.5vh 4vw 5vh;max-width:1460px;background:#070f14;color:#deecee;font:16px/1.45 system-ui}
small,a{color:#8edbd6}small{letter-spacing:.14em;font:600 12px monospace}h1{margin:.08em 0 .25em;font-size:clamp(28px,4vw,46px);font-weight:560}
nav{display:flex;flex-wrap:wrap;gap:7px}button{cursor:pointer;background:#102129;color:inherit;border:1px solid #436068;border-radius:4px;padding:.7em 1em;font:inherit;font-size:14px}
button:hover,button:focus-visible{border-color:white}button[aria-pressed=true]{background:#ffc477;color:#101922;border-color:transparent}
video{display:block;width:100%;aspect-ratio:8/5;max-height:62vh;margin:15px 0;background:black}
p{max-width:85ch;margin:.75em 0}a{display:inline-block;padding:.6em}footer{color:#91a8ae;font:13px monospace;margin-top:1.4em}
</style><small>ROOK MERIDIAN &nbsp; / &nbsp; NIGHT FERRY</small><h1>Under the keel</h1>
<nav aria-label="Flight"><button data-id="1">New crossing</button><button data-id="0">Earlier crossing</button><button data-id="2">${chase?'Reverse angle':'Second pilot'}</button></nav>
<p id="guide" aria-live="polite"></p>
<video muted controls playsinline preload="auto"></video>
<nav aria-label="Playback"><button data-rate="1">Replay</button><button data-rate=".5">Half speed</button>
<a id="still">Inspect the exit frame</a><a id="full">Open the film</a></nav>
<footer></footer>
<script>
const film=document.querySelector('video'),select=document.querySelectorAll('[data-id]');
const guide=${chase}?['The old shutter slid between us and the Lintel. Watch the engines disappear.',
 'Follow the two engines and the cell beneath the hull. The seal should close beyond the nose and the light should hold steady through the turn.',
 'Look back from in front of the second ship. Check the wing tips as the leaves part behind the engines.']:
 ['The same pilot on the previous build. Watch the view through the glass when the coordinate system changes.',
 'The projector was damaged in combat. Follow the six leaves as they close, then look for Kade’s wing lights when the cradle turns.',
 'A separate flight with the projector working. Look for sensor contacts to return as the seal opens.'];
const takes=${JSON.stringify(takes.map(t=>t.bundle))};
function show(i){
 for(const b of select)b.setAttribute('aria-pressed',Number(b.dataset.id)===i);
 film.src=document.querySelector('#full').href=i+'.mp4';
 document.querySelector('#still').href=i+'.png';
 document.querySelector('#guide').textContent=guide[i];
 document.querySelector('footer').textContent='LIVE CAPTURE   /   '+takes[i];
}
for(const b of select)b.onclick=()=>{show(Number(b.dataset.id));film.play()};
for(const b of document.querySelectorAll('[data-rate]'))b.onclick=()=>{film.currentTime=0;film.playbackRate=Number(b.dataset.rate);film.play()};
show(1);
</script></html>`);
