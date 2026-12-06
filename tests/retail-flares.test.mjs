import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(){
 const {run}=game();
 run(`world=[];bolts=[];simTime=0;p.hardware.countermeasure='spangle';p.cm=8;
  flight.pos=[0,0,-1600];flight.direction=V.basis();flight.vel=[0,0,0];
  const flareSpec=Hardware.countermeasure.find(x=>x.id==='spangle');
  const tag=(e,pos=[100,0,0])=>{e.pos=pos.slice();return e};
  const gunner=tag(makeEnemy([0,0,0]),[0,0,0]);gunner.vel=[70,8,22];gunner.yaw=0;
  const other=tag(makeEnemy([0,0,350]),[0,0,350]);
  const shot=(owner,target,point=[0,0,150])=>{launchBolt(point,[0,0,-120],{who:owner?'enemy':'player',source:owner?.id,
   lock:target?.id,victim:target?.id,track:1,ttl:9});return bolts.at(-1)};
  const raw=(who='player',source=null)=>({who,source,age:0,ttl:3,damage:.00001,weaponKind:'kinetic'});
  const result=x=>JSON.stringify(x);`);
 return run;
}
test('each retail ejection rolls once for nearby foreign guided rounds, regardless of ally, target or previous flare',()=>{
 const run=range();
 for(const [id,threshold] of [['spangle',70],['picket-flare',80],['whitecap',90]]){
  const state=JSON.parse(run(`(()=>{
   bolts=[];const spec=Hardware.countermeasure.find(x=>x.id==='${id}');
   const own=shot(gunner,other),foreign=shot(other,null),player=shot(null,other),outside=shot(other,gunner,[0,0,1200]);
   Math.random=()=>${(threshold+.45)/100};const first=deployCountermeasure(gunner,spec),ejectedVelocity=first.vel.slice();
   const late=shot(other,gunner);updateCountermeasure(first,.1);const untested=!late.decoy;
   Math.random=()=>${(threshold+1.4)/100};const miss=deployCountermeasure(gunner,spec);
   const stayed=foreign.decoy===first.id&&player.decoy===first.id&&!late.decoy;
   Math.random=()=>0;const newer=deployCountermeasure(gunner,spec);
   const held=foreign.decoy===newer.id&&late.decoy===newer.id;
   return result([untested,stayed,held,!own.decoy,!outside.decoy,miss.id!==first.id,ejectedVelocity]);
  })()`));
  assert.deepEqual(state,[true,true,true,true,true,true,[70,8,12]],id);
 }
});
test('physical shell suppresses two unselected guided rounds and survives until a direct foreign shot',()=>{
 const run=range();
 const out=JSON.parse(run(`(()=>{
  const flare=deployCountermeasure(gunner,flareSpec);flare.pos=[0,0,700];
  const from=[-20,0,700],to=[20,0,700],spec=U.secondaries.find(s=>s.fuse>0&&s.blast>0);
  const boltsHit=Array.from({length:2},()=>{const b={...raw(),warhead:spec,pos:from,vel:[80,0,0]};
   const hit=projectileImpact(b,from,to);applyProjectileImpact(b,hit);return [hit.entity===flare,hit.proximity,!flare.dead]});
  const friendly=projectileImpact(raw('enemy',gunner.id),from,to);
  const beam=U.guns.find(x=>x.beam);fireBeam(from,[1,0,0],beam,0);
  return result([boltsHit,!friendly,flare.dead]);
 })()`));
 assert.deepEqual(out,[[[true,true,true],[true,true,true]],true,true]);
});
test('the owner group opens at exactly two seconds for a moving flare, while another shooter can hit before then',()=>{
 const run=range();
 const out=JSON.parse(run(`(()=>{
  const flare=deployCountermeasure(gunner,flareSpec);flare.pos=[-8,0,700];const from=[0,0,680],to=[0,0,720];
  const own=raw('enemy',gunner.id),foreign=raw('enemy',other.id);
  simTime=1.99;flare.pos=[0,0,700];const before=projectileImpact(own,from,to),foreignHit=projectileImpact(foreign,from,to);
  simTime=2;const endpoint=projectileImpact(own,from,to);
  simTime=2.05;vesselStepOrigins=new Map([[flare,[-8,0,700]]]);flare.pos=[8,0,700];
  const crossing=projectileImpact(own,[0,0,700],[0,0,700],null,1,.1);
  vesselStepOrigins=null;simTime=3.05;const expired=projectileImpact(foreign,from,to);
  return result([!before,foreignHit?.entity===flare,endpoint?.entity===flare,crossing?.fraction,!expired]);
 })()`));
 assert.deepEqual(out.slice(0,3),[true,true,true]);assert.ok(Math.abs(out[3]-.5)<1e-8);assert.equal(out[4],true);
});
test('pilot Y and automatic NPC launch require the exact plant draw and consume one available cartridge',()=>{
 const run=range();
 const out=JSON.parse(run(`(()=>{
  const pilotDraw=gunPowerPercent(flareSpec,ship());flight.energy=pilotDraw-.000001;
  keyFlight('KeyY',{});const denied=p.cm===8&&!world.some(e=>e.flareSpec);
  flight.energy=pilotDraw;keyFlight('KeyY',{});const exact=flight.energy===0&&p.cm===7;
  keyFlight('KeyY',{});const one=world.filter(e=>e.flareSpec).length===1;
  const bank=npcWeaponBank(gunner),draw=gunPowerPercent(flareSpec,npcWeaponHull(gunner));gunner.cmStock=1;
  shot(null,gunner);bank.energy=draw-.000001;updateNpcCountermeasures(gunner,.01);const npcDenied=gunner.cmStock===1;
  bank.energy=draw;updateNpcCountermeasures(gunner,.01);
  return result([denied,exact,one,npcDenied,gunner.cmStock,bank.energy,world.filter(e=>e.ownerEntity===gunner).length]);
 })()`));
 assert.deepEqual(out,[true,true,true,true,0,0,1]);
});
test('Y intercepts a fitted missile fired at another ship in a running flight',()=>{
 const run=range();
 const out=JSON.parse(run(`(()=>{
  flight.pos=[0,0,0];flight.vel=[0,0,0];flight.throttle=flight.speed=40;flight.energy=100;
  gunner.pos=[0,0,-94];gunner.vel=[0,0,0];gunner.yaw=0;gunner.fire=0;
  other.pos=[0,0,205];other.cmStock=0;gunner.cmStock=0;
  for(const craft of [gunner,other])craft.fittingHealth=Object.fromEntries(npcWeaponMounts(craft,true).map(m=>[m.key,0]));
  gunner.launcherIndex=U.secondaries.findIndex(s=>s.registry==='Javelin');gunner.missileStock=1;
  Math.random=()=>.01;fireCombatSalvo(gunner,other.pos,other,.02);
  const round=bolts.find(b=>b.missileIndex===gunner.launcherIndex&&b.source===gunner.id);
  keyFlight('KeyY',{});const flare=world.find(e=>e.flareSpec);
  const alienTarget=round.victim===other.id,diverted=round.decoy===flare.id,spec=guidedWarhead(round);
  for(let i=0;i<200&&round.age<round.ttl;i++)updateFlight(.01);
  return result([alienTarget,diverted,round.age===round.ttl,!flare.dead,
   dist(round.pos,flare.pos),spec.fuse+flare.r,p.cm,gunner.missileStock]);
 })()`));
 assert.deepEqual(out.slice(0,4),[true,true,true,true],JSON.stringify(out));
 assert.ok(Math.abs(out[4]-out[5])<.25,JSON.stringify(out));
 assert.deepEqual(out.slice(6),[7,0]);
});
test('an AI dropper requires its own incoming lock inside 999 m and may retry a missed diversion after 0.25 s',()=>{
 const run=range();
 const result=JSON.parse(run(`(()=>{
  gunner.cmStock=2;gunner.vel=[0,0,0];Math.random=()=>.999;
  const round=shot(null,other,[0,0,998]);updateNpcCountermeasures(gunner,.1);const unrelated=gunner.cmStock;
  round.lock=gunner.id;round.pos=[0,0,999];updateNpcCountermeasures(gunner,.1);const boundary=gunner.cmStock;
  round.pos=[0,0,998.999];updateNpcCountermeasures(gunner,.01);const first=gunner.cmStock;
  updateNpcCountermeasures(gunner,.249);const waiting=gunner.cmStock;
  updateNpcCountermeasures(gunner,.001001);
  return JSON.stringify([unrelated,boundary,first,waiting,gunner.cmStock,world.filter(e=>e.flareSpec).length]);
 })()`));
 assert.deepEqual(result,[2,2,1,1,0,2]);
});
