import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function bench(){
 const run=game();
 run(`
 function compareSamples(t,cue,gl){
  const parts={};
  drawCarbonAnalyser({gl,glow(){},mesh(key,make,pos,scale,basis,mode,colour,texture,deck,reveal){
   const id=key.slice('carbon-analyser-'.length);
   (parts[id]??=[]).push({shape:make(),pos,scale,basis,mode,reveal});
  }},t,cue);
  return parts;
 }
 `);
 return run;
}

test('the comparator face shows B3, its frequency and clockwise azimuth graduations',()=>{
 const run=game(),words=[];
 const g=new Proxy({
  createRadialGradient:()=>({addColorStop(){}}),
  fillText(word,x,y){words.push({word,x,y})}
 },{get:(obj,k)=>obj[k]??(()=>{})});
 run.context.document.createElement=()=>({getContext:()=>g});
 const sheet=run("Art.image('paper/carbon-analyser')");
 assert.equal(sheet,run("Art.image('paper/carbon-analyser')"));
 assert.equal(sheet.width,2048);assert.equal(sheet.height,2048);
 const azimuth=words.filter(a=>a.x>1518&&a.y<530);
 assert.equal(azimuth.length,12);
 for(let i=0;i<12;i++){
  const {word,x,y}=azimuth[i],angle=i*Math.PI/6;
  assert.equal(word,String(i*30).padStart(3,'0'));
  assert.ok(Math.abs(x-1783-191*Math.sin(angle))<.001);
  assert.ok(Math.abs(y-276+191*Math.cos(angle))<.001);
 }
 const shown=words.map(a=>a.word);
 for(const id of ['PLATE B3','246.94 Hz','BEARING 073°','PLAYBACK','COPY SENT',run("DisplayNames.text('Kusari').toUpperCase()")])
  assert.ok(shown.includes(id),id);
});

test('three sampled frequencies align before the direction is revealed, including on replay',()=>{
 const run=bench();
 for(const gl of [true,false]){
  const capture=(age,cue)=>run(`compareSamples(${age},${cue},${gl})`);
  const sweep=capture(.55,1);
  assert.equal(sweep.core.length,3);
  const tracks=[0,1,2].map(i=>sweep['trace'+i][0]);
  assert.ok(tracks.every(a=>a.reveal.axis[0]===-1));
  assert.equal(new Set(tracks.map(a=>a.pos[0])).size,3);
  assert.ok(!sweep.note&&!sweep.bearing&&!sweep.destination);
  const aligned=capture(.9,1);
  assert.ok(aligned.note&&aligned.hertz&&!aligned.bearing);
  assert.equal(new Set(aligned.peak.map(a=>a.pos[0])).size,1);
  const fix=capture(1.17,1);
  assert.ok(fix.note&&fix.bearing&&fix.destination&&!fix.sent);
  const wheel=fix.wheel[0].basis;
  assert.ok(Math.abs(Math.atan2(wheel[1][0],wheel[0][0])*180/Math.PI-73)<1e-6);
  const before=capture(.21,2),sent=capture(.72,2);
  assert.ok(before.play&&!before.sent&&!before.head);
  assert.ok(!sent.play&&sent.sent&&sent.head);
  assert.notDeepEqual(before.arm[0].pos,sent.arm[0].pos);
  for(const [i,core] of sent.core.entries()){
   const still=before.core[i];
   assert.deepEqual(core.pos,still.pos);
   assert.deepEqual(core.basis[0],still.basis[0]);
   assert.notDeepEqual(core.basis[1],still.basis[1]);
  }
  const idle=capture(19,0);
  assert.ok(idle.panel&&idle.scope&&idle.needle&&!idle.core);
  for(const key of ['head','trace0','trace1','trace2','peak','sent','note','hertz','bearing','destination','play'])
   assert.equal(idle[key],undefined);
 }
});

test('the glass, dial and channels have finite geometry and inset atlas coordinates',()=>{
 const run=bench();
 const meshes=run('Object.values(compareSamples(1.5,1,true)).flat().map(v=>v.shape)');
 for(const m of meshes){
  assert.ok(m.p.length&&m.p.every(Number.isFinite));
  assert.ok(m.n.length===m.p.length&&m.n.every(Number.isFinite));
  if(m.surfaceAtlas){
   assert.equal(m.surfaceAtlas,'paper/carbon-analyser');
   assert.equal(m.uv.length*3,m.p.length*2);
   assert.ok(m.uv.every(v=>v>0&&v<1));
  }
 }
});
