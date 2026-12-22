import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function stage(){
 const run=game();
 run(`p=newPilot('classic');p.system='Magellan';spawnLocal();p.port='Mactan Base';
 p.mission={seatPress:{clock:2,age:2,line:1}};
 outlawRoom=()=>'lantern';lanternWorkshopVisit={speaker:'',spoken:''};
 const meshes=new Map();
 Object.assign(renderer,{begin(){},glow(){},finish(){},mesh(key,build,pos,scale,basis){
   if(typeof key==='string')meshes.set(key,{build,pos,scale,basis});
 }})`);
 return run;
}

test('inspection holds the probe and pressure face on the rail through all fifteen loaded strokes',()=>{
 const run=stage();
 const sample=run(`(travel=>{
  renderer.presentingStory=true;
  Object.assign(p.mission.seatPress,{travel,target:3,inside:true});
  meshes.clear();renderLanternWorkshop(0);return meshes;
 })`);
 const mount=run('mountToWorld'),distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 const first=sample(0);
 assert.ok(first.has('Lantern inspection room')&&first.has('Lantern press casting'));
 const fixture=first.get('Lantern press casting').build();
 assert.ok(fixture.p.every(Number.isFinite)&&fixture.n.every(Number.isFinite));
 const foot=first.get('Lantern pressure screw').build().p.filter((_,i)=>i%3===1);
 const bottom=Math.min(...foot);
 for(let i=0;i<=360;i++){
  const meshes=sample(i/120);
  const gauge=meshes.get('Lantern runner indicator'),feeler=meshes.get('Lantern gauge feeler');
  const press=meshes.get('Lantern pressure screw'),handle=meshes.get('Lantern socket wrench');
  const height=press.pos[1]+bottom;
  const tip=mount([0,1,0],feeler.pos,feeler.basis,feeler.scale[1]);
  assert.ok(Math.abs(height-tip[1])<1e-10);
  assert.ok(Math.abs(feeler.scale[1]-.034)<1e-10);
  assert.ok(distance(press.pos,handle.pos)<1e-10);
  assert.ok(handle.pos[1]-.044>.970,'socket hits top of thrust bush');
  const mm=(height-.862)*1000;
  const angle=(.75-mm/12)*Math.PI;
  assert.ok(Math.abs(gauge.basis[1][0]-Math.sin(angle))<1e-9&&Math.abs(gauge.basis[1][1]-Math.cos(angle))<1e-9);
  assert.equal(meshes.get('Lantern press casting').build(),fixture);
 }
});

test('reloading a completed press step never replays the previous pull',()=>{
 const run=stage();
 const saves=run(`(()=>{
  const written=[];
  save=()=>written.push(p.mission.seatPress.travel);
  recordObservation=()=>{};
  for(const target of [1,2,3]){
   p.mission.seatPress.target=target;
   for(let i=0;i<250;i++)advanceLanternPress(1/60);
  }
  return written;
 })()`);
 assert.deepEqual([...saves],[1,2,3]);
});
