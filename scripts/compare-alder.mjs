// node scripts/compare-alder.mjs BEFORE CURRENT CANVAS VENT NEW_DIRECTORY
// For three FREIGHT_HOME takes replace VENT with --home.
// See scripts/play/alder-hull.mjs. All inputs must be actual flight takes.
import {copyFileSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';

const [before,current,canvas,vent,out]=process.argv.slice(2);
const home=vent==='--home',dirs=home?[before,current,canvas]:[before,current,canvas,vent];
assert.ok(out&&new Set(dirs.map(p=>resolve(p))).size===dirs.length,'Supply separate takes and a new output directory');
const views={drives:'Both drives',disabled:'Port drive out',quarters:'Coolant leak',bow:'Bow',deck:'Cooling deck',wheelhouse:'Bridge',starboard:'Freight deck',latches:'Door detail',upper:'Top rails',port:'Port',stern:'Stern',formation:'Cockpit'};
const damage=home?{}:{signal:'Warning',release:'Release',stream:'Jet',fade:'Fade'};
if(home){
 delete views.drives;
 Object.assign(views,{sunward:'Sunlit bridge',glass:'Cabin detail'});
}
const files=[];
const takes=dirs.map((dir,i)=>{
 const log=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'));
 assert.equal(log.name,'alder-hull');
 assert.equal(log.errors.length,0);
 assert.equal(log.renderer,i===2?'canvas':'webgl');
 assert.deepEqual(log.viewport,{width:1600,height:1000});
 const [{pilot,bundle},ship,...shots]=log.notes.map(row=>JSON.parse(row.text));
 if(home){
  assert.ok(shots.length&&shots.every(s=>s.portOffline&&s.hull>0&&s.hull===shots[0].hull));
 }else if(i!==3){
  assert.equal(shots.find(s=>s.name==='drives')?.portOffline,false);
  assert.equal(shots.find(s=>s.name==='disabled')?.portOffline,true);
 }
 assert.match(pilot,/^[a-f0-9]{64}$/);
 assert.match(bundle,/^[a-f0-9]{16}$/);
 assert.equal(ship.model,33);
 for(const name of Object.keys(i===3?damage:views)){
  assert.ok(log.screenshots.some(s=>s.name===name&&s.mode==='flight'),name+' missing from '+dir);
  files.push([join(dir,name+'.png'),i+'-'+name+'.png']);
 }
 return {pilot,bundle,ship,hull:shots[0]?.hull};
});
assert.notEqual(takes[0].bundle,takes[1].bundle);
for(const t of takes.slice(1)){
 assert.equal(t.pilot,takes[0].pilot);
 if(home)assert.equal(t.hull,takes[0].hull);
 assert.deepEqual(t.ship,takes[0].ship);
 assert.equal(t.bundle,takes[1].bundle);
}
mkdirSync(out);
for(const [source,target] of files)copyFileSync(source,join(out,target));
const buttons=items=>Object.entries(items).map(([id,label])=>'<button data-view="'+id+'">'+label+'</button>').join('');
writeFileSync(join(out,'index.html'),`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,"><title>Alder • Rook Meridian</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:1rem;max-width:min(100%,1260px);background:#0a141c;color:#e1edec;font:16px/1.4 system-ui}
h1{margin:0;font-size:1.4em}header,nav,footer,section{display:flex;gap:.35em;flex-wrap:wrap;align-items:center}
header,footer{justify-content:space-between}nav{margin:.6rem 0}button,a{color:#a1e4da}button{background:#101f2b;border:1px solid #37505a;border-radius:5px;padding:.55rem .66rem;cursor:pointer;font:inherit;font-size:.875rem}
button[aria-pressed=true]{background:#9ee4da;color:#081920}button:hover{border-color:#fff}
main{position:relative;aspect-ratio:8/5;margin:auto;width:min(107.2vh,100%);--split:38%}
img{width:100%;height:100%;display:block}#left{position:absolute;inset:0;clip-path:inset(0 calc(100% - var(--split)) 0 0)}
main.compare{touch-action:pan-y;cursor:ew-resize;user-select:none}main img{pointer-events:none}
#edge{position:absolute;left:var(--split);top:0;bottom:0;border-left:1px solid #ffe09c}
input{flex:auto;min-width:0;accent-color:#ffe09c;height:2rem}section{font-size:.9em;color:#ffe09c}
p,footer{color:#9eb8c5;font-size:.9rem;margin:.45rem 0}footer{font-size:.8em}
[hidden]{display:none}@media(max-width:720px){body{padding:.65rem}button{padding:.46rem}h1{font-size:1.15rem}}
@media(orientation:landscape) and (max-height:500px){
 body{display:grid;grid-template-columns:12.8rem minmax(0,1fr);gap:.25rem .5rem;padding:.4rem max(.4rem,env(safe-area-inset-right)) .4rem max(.4rem,env(safe-area-inset-left))}
 header,p,footer,nav[aria-label="Pressure loss"]{grid-column:1/-1}
 h1{font-size:1rem}button{padding:.4rem .16rem;font-size:.81rem}
 nav[aria-label="Hull views"]{grid-row:2/4;display:grid;grid-template-columns:1fr 1fr;gap:.2rem;margin:0;align-content:start;max-height:calc(100dvh - 3.5rem);overflow:auto}
 nav[aria-label="Hull views"] button{min-height:2.4rem;line-height:1.1;padding-block:.2rem}
 main{grid-area:2/2;width:min(100%,calc(160dvh - 9.6rem))}
 #divider{grid-area:3/2;align-self:start}
}
</style>
<header><h1>USV Alder · Sable Passage</h1><button id="fallback" aria-pressed="false">Compare Canvas</button></header>
<nav aria-label="Hull views">${buttons(views)}</nav>
<main><img id="right" alt=""><img id="left" alt=""><div id="edge"></div></main>
<section id="divider"><span id="old"></span><input type="range" aria-label="Comparison divider" value="38"><span>Current</span></section>
${home?'<p>After the depot · '+Math.ceil(takes[1].hull)+' hull left · The port drive is offline in every view.</p>':'<nav aria-label="Pressure loss">Venting '+buttons(damage)+'</nav>'}
<p id="caption" aria-live="polite"></p>
<footer><span>Flight builds · ${takes[0].bundle} → ${takes[1].bundle}</span><a id="full" target="_blank" rel="noopener">Full resolution ↗</a></footer>
<script>
const get=s=>document.querySelector(s),all=[...document.querySelectorAll('[data-view]')];
const range=get('input'),fallback=get('#fallback'),current=get('#right'),prior=get('#left');
const damage=${JSON.stringify(damage)},views=${JSON.stringify(views)};
let view='wheelhouse',canvas=false;
function display(){
 const event=Object.hasOwn(damage,view),label=event?damage[view]:views[view];
 all.forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
 fallback.setAttribute('aria-pressed',canvas);
 fallback.hidden=event;
 get('main').classList.toggle('compare',!event);
 get('#divider').hidden=prior.hidden=get('#edge').hidden=event;
 current.src=(event?3:1)+'-'+view+'.png';
 current.alt='Alder · '+label;
 get('#full').href=current.src;
 if(!event){
  const name=canvas?'Canvas':'Earlier';
  prior.src=(canvas?2:0)+'-'+view+'.png';
  prior.alt=name+' · '+label;
  get('#old').textContent=name;
 }
 get('#caption').textContent=event?
 'At 30% hull the freight deck vents. After the cockpit view, a tracking camera follows the same pod at 0.8, 2 and 6 seconds.':
 view==='formation'?'From the pilot’s seat, flying beside Alder. These are separate flights from the same save.':
 view==='disabled'||view==='quarters'?'The blast has disabled the port drive. Look for the coolant plume on the left, above the dark nozzle.':
 'A tracking camera holds the same angle in separate flights. Drag the divider to inspect the hull. Lighting and nearby traffic can change.';
}
function select(){
 const key=location.hash.slice(1);
 view=all.some(b=>b.dataset.view===key)?key:'wheelhouse';
 display();
}
all.forEach(b=>b.onclick=()=>location.hash=b.dataset.view);
window.onhashchange=select;
fallback.onclick=()=>{canvas=!canvas;display()};
range.oninput=()=>get('main').style.setProperty('--split',range.value+'%');
const frame=get('main');
frame.onpointerdown=e=>{
 if(prior.hidden||!e.isPrimary||e.button!==0)return;
 frame.setPointerCapture(e.pointerId);
 frame.onpointermove(e);
};
frame.onpointermove=e=>{
 if(!frame.hasPointerCapture(e.pointerId))return;
 const box=frame.getBoundingClientRect();
 range.value=100*(e.clientX-box.left)/box.width;
 range.oninput();
};
select();
</script></html>`);
