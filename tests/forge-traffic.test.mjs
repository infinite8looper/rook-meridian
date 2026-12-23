import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('Forge traffic');
  p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
  p.system='Frankfurt';p.port=null;
  p.mission={source:'story',index:9,step:10,n:0,system:p.system,kesselRevision:2};
  spawnLocal();enterFlight();kesselPhase('attack');
  const s=expeditionState(),r=s.forgeSortie,dt=1/20;
  const otto=expeditionShip('otto'),anja=expeditionShip('anja');
  const wing=expeditionShips().filter(e=>!e.expeditionFoe);
  const guards=expeditionShips().filter(e=>e.capital);
  const radii=new Map(guards.map(e=>[e,contactTree(vesselHullMesh(e)).radius*e.scale]));
  r.clock=90;r.stagedAt=53;
  for(const e of wing){
   const role=e.expeditionRole;
   r.pilots[role]={mark:forgeBuoys.inbound.length,clear:true};
   e.pos=V.add(forgeBreaks[role]||(e.passSlot%2?forgeBreaks.left:forgeBreaks.right),[0,40*(e.passSlot||0),0]);
  }`);
 return run;
}

test('the seven Forge pilots strafe outside the flagships and keep separate courses after a kill',()=>{
 const run=sortie();
 run(`let margin=Infinity,pair=Infinity;
  const attackers=new Set(),salvo=fireCombatSalvo;
  fireCombatSalvo=(e,...args)=>{attackers.add(e);return salvo(e,...args)};
  for(let i=0;i<1050;i++){
   const before=wing.map(e=>e.pos.slice());r.clock+=dt;
   if(i===640)expeditionShip('forgeWatch0').dead=true;
   for(const [j,e] of wing.entries()){
    if(!moveForgeStrike(e,s,dt))throw Error('unguarded attack run '+e.name);
    for(const a of guards)if(!a.dead)
     margin=Math.min(margin,segmentGap(before[j],e.pos,a.pos)-radii.get(a)-e.r);
    for(let k=0;k<j;k++){
     const a=wing[k],shift=V.sub(a.pos,before[k]);
     pair=Math.min(pair,segmentGap(V.add(before[j],shift),e.pos,a.pos));
    }
   }
  }`);
 assert.equal(run('attackers.size'),7);
 assert.ok(run('margin>10'),String(run('margin')));
 assert.ok(run('pair>30'),String(run('pair')));
});

test('Otto clears all eleven escape lights and leaves the transit line open for Rook',()=>{
 const run=sortie();
 run(`s.phase='outbound';r.impactAt=r.clock;
  otto.pos=[-23500,-265,-46200];
  const hole=forgeEscapeHole(),points=forgeBuoys.outbound;
  for(let i=0;i<1800;i++)moveForgeStrike(otto,s,dt);
  const entry=V.unit(V.sub(hole.pos,points.at(-1)));
  const centreLine=segmentGap(points.at(-1),V.add(hole.pos,V.mul(entry,240)),otto.pos);`);
 assert.equal(run('r.ottoExit'),11);
 assert.ok(run('centreLine>60&&dist(otto.pos,hole.pos)<hole.r+900'));
});

test('Riveter clears the pickets on all six final runs and holds at the plating until the last call',()=>{
 const run=sortie();
 run(`s.phase='outbound';r.finalRun=true;
  const start=[-23600,-650,-45620];
  function runInto(slip){
   anja.pos=start.slice();r.impactSlip=slip;delete r.riveterLeg;
   let gap=Infinity;
   const target=expeditionShip('prototype'+(slip-1));
   for(let i=0;i<410;i++){
    const from=anja.pos;moveForgeStrike(anja,s,dt);
    for(const a of guards)if(a!==target)
     gap=Math.min(gap,segmentGap(from,anja.pos,a.pos)-radii.get(a)-anja.r);
   }
   const hit=orientedMeshContact(vesselHullMesh(target),target.pos,V.basis(target.yaw,target.pitch,target.roll),
    target.scale,anja.pos,V.unit(V.sub(target.pos,anja.pos)));
   return [gap,hit?.distance,anja.dead||!!r.impactAt];
  }`);
 for(const n of [3,4,5,6,7,9]){
  const [margin,distance,lost]=run('runInto('+n+')');
  assert.ok(margin>0,'slip '+n+' clearance '+margin);
  assert.ok(distance>7&&distance<9,'slip '+n+' plating '+distance);
  assert.ok(!lost);
 }
 run("r.heard.push('pressGoodbye');moveForgeStrike(anja,s,dt)");
 assert.ok(run("r.impactAt===r.clock&&p.kesselAnjaLost&&!expeditionShip('anja')"));
});

test('all four reserve wings can close on the same two ships without stacking',()=>{
 const run=sortie();
 run(`r.reserves=[true,true,true,true];buildForgeGuard(s);
  const reserves=expeditionShips().filter(e=>e.forgeInterceptor!=null);
  let closest=Infinity,passes=0;
  for(let i=0;i<500;i++){
   flight.pos=V.add(forgeBuoys.inbound.at(-1),[-270*i*dt,0,370]);
   otto.pos=V.add(flight.pos,[0,-50,-120]);
   const before=reserves.map(e=>e.pos.slice());
   for(const [j,e] of reserves.entries()){
    if(!moveForgeGuard(e,s,dt)){
     flyForgeInterceptor(e,e.passSlot===1?otto.pos:flight.pos,dt);passes++;
    }
    for(let k=0;k<j;k++){
     const a=reserves[k],shift=V.sub(a.pos,before[k]);
     closest=Math.min(closest,segmentGap(V.add(before[j],shift),e.pos,a.pos));
    }
   }
  }`);
 assert.ok(run('reserves.length===12&&passes>0'));
 assert.ok(run('closest>20'),String(run('closest')));
});

test('a late pilot can reach the survey point and clear the passage without recalling the wing into the mines',()=>{
 const run=sortie();
 run(`s.phase='survey';r.pilots={};
  otto.pos=V.add(forgeRally,[0,200,0]);anja.pos=forgeRally.slice();
  for(const e of wing)if(e.expeditionRole.startsWith('rebel'))e.pos=V.add(forgeWingStart,[0,0,85*e.passSlot]);
  const move=()=>{r.clock+=dt;for(const e of wing)if(!moveKesselShip(e,dt))throw Error(e.name)};
  for(let i=0;i<1200;i++)move();
  const staged=wing.every(e=>dist(e.pos,forgeRally)<900);
  s.phase='inbound';flight.pos=forgeBuoys.inbound[0].slice();
  for(let i=0;i<2000;i++)move();
  const spots=wing.map(e=>e.pos.slice());
  for(let i=0;i<100;i++)move();
  const waiting=wing.every((e,i)=>dist(spots[i],e.pos)<1&&dist(e.pos,forgeBuoys.inbound.at(-1))<1350
   &&wing.every(q=>q===e||dist(q.pos,e.pos)>40));`);
 assert.ok(run('staged'));
 assert.ok(run('waiting'));
});
