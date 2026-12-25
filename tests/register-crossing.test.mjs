import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function stage(chapter){
 const r=game();
 r(`p=newPilot('register');p.chapter=${chapter}-1;p.system=Story[p.chapter].system;p.port=null;
 spawnLocal();enterFlight();startMission('story',p.chapter);advanceScene(true);
 const fleet=()=>world.filter(e=>e.registerHull!=null&&!e.dead);
 const lead=()=>world.find(e=>e.registerLead&&!e.dead);
 const marker=()=>world.find(e=>e.crossingMarker&&!e.dead);
 const scan=()=>{flight.pos=V.add(marker().pos,[0,0,-40]);interact(marker())};
 const enterLastEscort=()=>{p.mission.step=1;p.mission.n=0;flight.pos=[8000,1600,2500];buildStage(false)};
 const finishEscort=()=>{p.mission.reception={pos:lead().pos,yaw:lead().yaw,pitch:lead().pitch,side:lead().registerAxis};progressStage()};`);
 return r;
}
for(const [chapter,part,next] of [[12,'assembly','kill'],[13,'clock','dock']]){
 test(part+' keeps its approach coordinates, shape and certification through the scan',()=>{
  const r=stage(chapter);
  if(chapter===13)r('enterLastEscort();finishEscort()');
  assert.equal(r('marker()===obj()&&marker().crossingMarker'),part);
  assert.ok(r('!marker().certified'));
  r(`const saved=marker().pos.slice(),firstYaw=marker().yaw;flight.yaw+=1;flight.pos[1]+=58;buildStage(false);
  const m=marker(),axes=V.basis(m.yaw,m.pitch),start=mountToWorld([0,0,-16],m.pos,axes,1)`);
  assert.ok(r('m.yaw===firstYaw&&dist(saved,m.pos)<1e-8'));
  assert.ok(r('weaponRayContact(start,axes[2],m,21)'));
  r('const tones=[];sound=name=>tones.push(name);scan()');
  assert.equal(r('step().kind'),next);
  assert.ok(r('marker().certified&&dist(saved,marker().pos)<1e-8'));
  assert.equal(r('tones[0]'),part==='clock'?'arrivalStamp':'infirmaryPlate');
  r('buildStage(false);scan()');
  assert.equal(r('step().kind'),next);
  assert.ok(r('marker().certified&&obj()!==marker()'));
 });
}
test('damage persists by berth and a lost passenger invalidates the filing',()=>{
 const r=stage(13);
 r(`enterLastEscort();const wing=()=>fleet().find(e=>e.registerHull===6);
 wing().health=41;wing().shield=9;lead().health=104;
 snapshotRegisterCrossing();buildStage(false)`);
 assert.equal(r('wing().health'),41);
 assert.equal(r('wing().shield'),9);
 r('finishEscort();scan();snapshotRegisterCrossing();p.mission=JSON.parse(JSON.stringify(p.mission));buildStage(false,true)');
 assert.equal(r('fleet().length'),28);
 assert.ok(r('fleet().some(e=>e.registerHull===0&&e.health===104&&e.shield===0)'));
 assert.equal(r('wing().health'),41);
 r('const earned=p.credits;hurt(wing(),1000,1000,"laser",false)');
 assert.ok(r('p.credits===earned&&fleet().length===27&&lead()&&!marker()&&!p.mission.reception'));
 assert.equal(r('step().kind'),'escort');
});
test('clock hands pivot at the centre and two banks light only after certification',()=>{
 const r=stage(13);
 const result=r(`(()=>{
  const pos=[15,17,90],basis=V.basis(-.71,.55,.22),passes=[];
  for(const t of [0,15,60]){
   const state={};
   drawHarbourClock({mesh:(key,make,at,size,b)=>{state[key.slice(14)]={at,axis:b[1]};},glow(){}},pos,basis,t,t>0);
   passes.push(state);
  }
  const a=passes[0].sweep,b=passes[1].sweep,c=passes[2].sweep;
  return !passes[0].lamps&&!!passes[1].lamps&&dist(a.at,b.at)<1e-8&&
   dist(a.axis,c.axis)<1e-8&&Math.abs(V.dot(a.axis,b.axis))<1e-8;
 })()`);
 assert.ok(result);
});
test('both final chapters have a specific shot on every cue with a valid moving camera',()=>{
 const r=stage(12);
 const shots=r(`(()=>{
  const result=[];
  for(const chapter of [Story[11],Story[12]])for(const frames of [chapter.scenes,chapter.outro]){
   playScene(frames,chapter,()=>{});
   for(let i=0;i<frames.length;i++){
    cinema.index=i;
    for(const t of [0,1.2,5.4,16]){
     cinema.shotAge=t;
     const c=cinemaCam();
     if(![...c.eye,...c.basis.flat(),c.fov].every(Number.isFinite))throw Error('camera');
     if(t===0)result.push(c.crossing?.subject||c.reception?.shot||(c.ward?'claims':c.feed?.subject));
    }
   }
  }
  return result.join('/');
 })()`);
 assert.equal(shots,'claims/receiver/assembly/lead/gate/convoy/wing/station/convoy/clock/certified/entry/books/home');
});
test('flying abreast on restore never swings the column away from the pilot',()=>{
 const r=stage(13);
 r(`enterLastEscort();const at=()=>fleet().find(e=>e.registerHull===6).pos;
 const previous=at().slice();flight.pos=V.add(previous,[0,14,0]);
 snapshotRegisterCrossing();buildStage(false,true)`);
 assert.ok(r('dist(previous,at())<1e-8'));
});
test('the order plate and R pick the same mission contact despite closer traffic',()=>{
 for(const chapter of [12,13]){
  const r=stage(chapter);
  r(chapter===12?'scan()':'enterLastEscort()');
  r(`const required=world.find(e=>e.registerRaider)||obj();
   const extra=add('enemy','Local raider',V.add(flight.pos,[0,0,22]),{r:3,health:30});
   flight.view='cockpit';radio={time:2};focusId=null;const task=attackerTask(step())`);
  assert.ok(r('task.contact===required.id&&nearestCombatTarget()===required'));
  if(chapter===12)assert.match(r('task.progress'),/ · 5 of \d+ required$/);
 }
});
