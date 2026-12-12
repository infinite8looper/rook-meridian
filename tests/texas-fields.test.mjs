import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(){
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');flight.view='cockpit';flight.throttle=flight.speed=0;
 const park=pos=>{flight.pos=pos.slice();flight.vel=[0,0,0];flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;updateEnvironment(0)};
 const fixed=()=>world.filter(e=>e.miningCell&&!e.dead),mobile=()=>world.filter(e=>e.texasDrifter&&!e.dead);
 const shoot=(e,who='player')=>{
  const m=asteroidMesh(e),b=asteroidBasis(e),point=V.mul(V.add(V.add(Array.from(m.p.slice(0,3)),Array.from(m.p.slice(3,6))),Array.from(m.p.slice(6,9))),1/3);
  const face=worldWeaponAxis(V.unit(Array.from(m.n.slice(0,3))),b),center=mountToWorld(point,e.pos,b,e.scale);
  const bolt={who,pos:V.add(center,V.mul(face,2)),vel:V.mul(face,-100),damage:.01,shieldDamage:0,age:0,ttl:1};
  const hit=projectileImpact(bolt,bolt.pos,V.sub(center,V.mul(face,1)));if(hit?.entity!==e)return false;
  applyProjectileImpact(bolt,hit);return true;
 };`);
 return run;
}
test('flight computer tracks crossing scrap without cancelling cruise for harmless drift',()=>{
 const run=sector();
 run(`world=[];flight.pos=[0,0,0];flight.vel=[0,0,150];flight.speed=150;
 const goal=add('beacon','Exit',[0,0,9000],{r:1}),r=texasDebrisModel('tiny').radius;
 const chip=add('rock','Scrap',[0,0,150],{texasDrifter:true,texasScrap:'tiny',vel:[24,0,0],r,scale:r});
 const detour=()=>autopilotObstacle(goal,flight);`);
 assert.equal(run('detour()'),null,'the chip will have cleared our nose');
 assert.ok(run('chip.pos[0]=-24;detour()'),'the same chip crossing into our path');
 assert.ok(run('chip.vel=[0,0,0];chip.pos[0]=r+fittedPilotSweep(flight.pos,flight.pos,flight).radius-.1;detour()'),'allow for fittings');
 assert.equal(run('chip.pos[0]=27;detour()'),null);
 assert.ok(run('chip.texasDrifter=false;detour()'),'retain the braking margin for fixed wreckage');
});
test('at cruise the pilot clears a head-on fragment and holds course past one abeam',()=>{
 for(const x of [0,24]){
  const run=sector();
  run(`world=[];flight.pos=[12000,0,-10000];flight.vel=[0,0,565];flight.speed=565;
   flight.direction=V.basis();flight.yaw=flight.pitch=flight.roll=0;
   const goal=add('beacon','Exit',V.add(flight.pos,[0,0,9000]),{r:1}),r=texasDebrisModel('tiny').radius;
   const chip=add('rock','Scrap',V.add(flight.pos,[${x},0,150]),{texasDrifter:true,texasScrap:'tiny',vel:[0,0,0],r,scale:r,riftAxes:V.basis()});
   let impacts=0;const impact=resolveHullImpact;
   resolveHullImpact=(...args)=>{impacts++;return impact(...args)};
   maneuver('goto',goal);flight.cruise=true;
   for(let i=0;i<120;i++)updateFlight(1/60);`);
  assert.equal(run('impacts'),0);
  assert.ok(run('mode==="flight"&&flight.pos[2]>chip.pos[2]'));
  assert.equal(run('flight.cruise'),x===24);
 }
});
test('six Texas fields stream their original native cube stencils and forward dynamic spheres',()=>{
 const run=sector();
 const expected=[
  ['North',[-2405,0,-53463],3,15],['South',[-503,0,59980],4,10],['East',[14981,0,22573],6,10],
  ['West',[-41013,0,-4138],4,12],['Pequeña',[-44367,0,-54535],6,30],['Grande',[-45048,0,48426],6,30]
 ];
 for(const [name,point,slots,count] of expected){
  run(`var field=liveMining.find(f=>f.field.startsWith('${name}'));park(${JSON.stringify(point)});
   var sample=fixed(),grid=new Set(sample.map(e=>e.miningCell)),camera=chaseCam(0),center=V.add(camera.eye,V.mul(camera.basis[2],105));`);
  assert.ok(run(`grid.size>5&&sample.length===grid.size*${slots}&&sample.every(e=>e.hp===Infinity&&!e.ore)`));
  assert.ok(run(`mobile().length===${count}&&mobile().every(e=>Math.abs(dist(center,e.pos)-150)<1e-6)`));
  assert.ok(run('shoot(sample[0])&&!sample[0].dead'));
  assert.ok(run('sample.every(e=>asteroidTemplate(e)===asteroidMesh(e))'));
 }
});
test('the asteroid detail control resizes the dynamic pool and fixed fill distance in flight',()=>{
 const run=sector();
 run(`var f=texasDebrisFields[4];park(f.pos);var full=fixed().length;prefs.quality=.6;park(f.pos);`);
 assert.ok(run('mobile().length===15&&fixed().length<full/2&&fixed().every(e=>dist(e.miningCell.split("/").slice(1).map(Number),flight.pos)<=845)'));
 run("prefs.quality='native';park(f.pos)");
 assert.ok(run('mobile().length===30&&fixed().length===full'));
});
test('only a player strike on a moving piece rolls the field-specific one-unit scrap parcel',()=>{
 const run=sector();
 for(const [index,difficulty] of [4,4,3,2,1,1].entries()){
  run(`park(texasDebrisFields[${index}].pos);var fleet=mobile(),pods=()=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good==='Scrap Metal').length;
   var start=pods();Math.random=()=>0;var npc=shoot(fleet[0],'enemy')&&fleet[0].dead&&pods()===start;
   Math.random=()=>1/${difficulty};var equal=shoot(fleet[1])&&fleet[1].dead&&pods()===start;
   Math.random=()=>1/${difficulty}-.000001;var success=shoot(fleet[2])&&pods()===start+1;`);
  assert.ok(run('npc&&equal&&success'));
 }
});
test('the Beaumont clearance suppresses dynamics, the Vigil jump hole permits them, and only the Negra envelope obscures and irradiates',()=>{
 const run=sector();
 run(`var north=texasDebrisFields[0],beaumont=north.cuts[0],hole=north.cuts[1],at=c=>[c[0],0,c[1]];
 park(at(beaumont));var clear=mobile().length===0;park(at(hole));var fixedHole=fixed().map(e=>e.miningCell.split('/').slice(1).map(Number));`);
 assert.ok(run('clear&&mobile().length===15&&fixedHole.every(c=>dist(c,at(hole))>=500)'));
 run(`park([0,14000,0]);transit={lane:true,e:{kind:'lane'}};park(at(hole));var laneKeptClear=!mobile().length;transit=null;park(at(hole));`);
 assert.ok(run('laneKeptClear&&mobile().length===15'));
 for(const index of [4,5]){
  run(`var f=texasDebrisFields[${index}];park(f.pos);var env=environmentAt(f.pos),rim=V.add(f.pos,[19000,0,0]);park(rim);`);
  assert.ok(run('env.sensorRange===1250&&env.radiation===1.2&&env.color==="#1e1e1e"&&env.density>.004&&environmentAt(rim).radiation>0&&!mobile().length'));
 }
});
test('an airborne older pilot keeps legacy mining until arriving with a new chart',()=>{
 const run=sector();
 run(`delete p.texasFieldSurvey;p.port=null;p.loc={pos:flight.pos.slice()};spawnLocal(true);
 var stayed=!chartedTexasFields()&&world.some(e=>/^Asteroid \\d+$/.test(e.name));arrive('New York');arrive('Texas');`);
 assert.ok(run('stayed&&chartedTexasFields()&&!world.some(e=>/^Asteroid \\d+$/.test(e.name))'));
});
