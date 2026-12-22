import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function crossing(chapter=13){
 const run=game();
 run(`p=newPilot('register');p.chapter=${chapter-1};p.system=Story[p.chapter].system;p.port=null;
  spawnLocal();enterFlight();startMission('story',p.chapter);advanceScene(true);
  p.mission.step=Story[p.chapter].steps.findIndex(s=>s.kind==='escort');p.mission.n=0;
  const setup=()=>{flight.pos=[8000,1600,2500];flight.yaw=.15;flight.pitch=.14;buildStage(false)};
  const roster=()=>world.filter(e=>e.registerHull!=null);
  const lead=()=>world.find(e=>e.registerLead);
  const raider=()=>world.find(e=>e.registerRaider);setup()`);
 return run;
}
test('reception has 28 separate moving hulls, with clear space for the formation pilot',()=>{
 const run=crossing();
 assert.equal(run('roster().length'),27);
 assert.equal(run('obj()===lead()'),true);
 assert.ok(run('roster().every(e=>isFlightVessel(e)&&e.mission&&e.model===7)'));
 assert.ok(run('roster().every(e=>segmentGap(e.pos,V.add(e.pos,V.mul(lead().axis,432)),flight.pos)>40)'));
 run('lead().pos=V.add(lead().pos,V.mul(lead().axis,70));roster().forEach(advanceRegisterHull)');
 assert.ok(run(`[...roster(),lead()].every(a=>[...roster(),lead()].every(b=>a===b||dist(a.pos,b.pos)>26))`));
 assert.ok(run('roster().every(e=>dist(e.pos,V.add(lead().pos,e.registerSlot))<1e-7)'));
 run('p.mission.reception={pos:lead().pos,yaw:lead().yaw,pitch:lead().pitch,side:lead().registerAxis};progressStage()');
 assert.equal(run('step().kind'),'scan');
 assert.equal(run('roster().length'),28);
 assert.equal(run('obj().kind'),'beacon');
 assert.ok(run('roster().every(e=>!e.registerGuide&&isFlightVessel(e))'));
});

test('first passage follows the lead only, and restoring either checkpoint keeps damage and the approach vector',()=>{
 for(const chapter of [12,13]){
  const run=crossing(chapter);
  if(chapter===12)assert.equal(run('roster().length'),0);
  run(`lead().progress=7.2;lead().health=43;raider().health=22;
    const oldLead=lead().pos.slice(),oldWing=roster().map(e=>e.pos.slice());
    const regional=world.find(e=>e.regionalSlot!=null);regional.health=39;
    snapshotRegisterCrossing();flight.yaw+=.76;regional.health=100;buildStage(false)`);
  assert.equal(run('lead().health'),43);
  assert.equal(run('raider().health'),22);
  assert.equal(run('regional.health'),39);
  assert.equal(run('lead().progress'),7.2);
  assert.ok(run('dist(lead().pos,oldLead)<1e-7&&roster().every((e,i)=>dist(e.pos,oldWing[i])<1e-7)'));
  run('raider().dead=true;snapshotRegisterCrossing();buildStage(false)');
  assert.equal(run('raider()'),undefined);
 }
});

test('the arrival cameras use two files of 14 and respect the transition to the receiving yard',()=>{
 const run=game();
 run("p=newPilot('register');p.chapter=11");
 const result=run(`(()=>{
  const result=[];
  for(const [chapter,frames] of [[Story[11],Story[11].outro],[Story[12],Story[12].scenes],[Story[12],Story[12].outro]]){
   for(let i=0;i<frames.length;i++){
    const c={number:chapter.number,chapter,frames:[...frames],index:i};
    if(!receptionCamera(c,0))continue;
    for(let t=0;t<=16;t+=.25){
     const {eye,basis,reception}=receptionCamera(c,t);
     const ships=registerBerths.map(b=>receptionPose(b,reception.time));
     if(ships.length!==28||!ships.every(a=>dist(eye,a.pos)>12&&a.basis[2][2]<-.99&&
       ships.every(b=>a===b||dist(a.pos,b.pos)>26)))throw Error('clearance '+reception.shot+' at '+t);
     if(reception.shot==='gate'&&!ships.every(a=>V.dot(V.sub(a.pos,eye),basis[2])>0))throw Error('lost arrival');
    }
    result.push(frames[i].shot);
   }
  }
  return result.join(',');
 })()`);
 assert.equal(result,'gate,convoy,station,convoy,station,signal');
 assert.ok(run('Models.convoyHauler().p.every(Number.isFinite)&&Models.convoyHauler().p.length<Models.ship(7).p.length*.10'));
});
