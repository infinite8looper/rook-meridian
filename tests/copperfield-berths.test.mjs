import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`p=newPilot('free');p.system='Stuttgart';spawnLocal();enterFlight();mountViewer=()=>{};
 const ports=()=>copperfieldWorlds.map(w=>laneRoutePort(w.name));`);
 return run;
}

test('each double berth stays on its chart datum and every moving part clears the ground on both approaches',()=>{
 const run=visit();
 const results=JSON.parse(run(`JSON.stringify(ports().map((port,i)=>{
  const frame=berthFrame(port),def=copperfieldWorlds[i],center=copperfieldPoint(def.ring),parts=new Map();
  const slots=[0,1].map(harborBay=>planetRingFrame(port,{harborBay}));
  let clearance=Infinity;
  for(const slot of [0,1])reservePlanetRing(port,25,slot);
  for(let sample=0;sample<=16;sample++){
   planetRingParts(port,frame,(key,build,at,basis,scale)=>{
    if(!parts.has(key))parts.set(key,build().p);
    const vertices=parts.get(key);
    for(let j=0;j<vertices.length;j+=3){
     const v=mountToWorld(vertices.slice(j,j+3),at,basis,scale);
     clearance=Math.min(clearance,dist(v,port.pos)-port.r);
    }
   });worldClock+=.25;
  }
  return [dist(frame.ringCenter,center),dist(slots[0].mouth,slots[1].mouth),clearance,
   slots.every(q=>V.dot(V.unit(V.sub(q.exit,q.mouth)),port.orbitalChart.axis)>.999999)];
 }))`));
 for(const [originError,separation,clearance,aligned] of results){
  assert.ok(originError<1e-7&&Math.abs(separation-198.515)<1e-7&&aligned);
  assert.ok(clearance>80,`Lowest moving component is ${clearance} m above ground`);
 }
});

test('the police and resort use their own gun trails, scans, disabled mounts, visitors and door clocks through Continue',()=>{
 const run=visit();
 run(`const [capital,resort]=ports(),people=world.filter(e=>e.regionalSlot!=null).slice(0,2);
 const frame=(port,slot)=>planetRingFrame(port,{harborBay:slot});
 for(const [i,port] of ports().entries()){
  const npc=people[i];npc.pos=frame(port,1).exit;queueNpcBerth(npc,port,true);
  reservePlanetRing(port,10+i*6,i);worldClock+=.7;
  const m=builtGateGunMounts(port,true)[i],q=builtGateGunPose(port,m);
  const from=V.add(q.muzzle,V.mul(q.axis,10)),to=V.sub(q.muzzle,V.mul(q.axis,2));
  const bolt={who:'player',damage:npcFittingStrength(m)+1,shieldDamage:0};
  const hit=projectileImpact(bolt,from,to);if(hit?.mount!==m)throw Error('Missed '+port.name);
  resolveProjectileContact(bolt,hit);scanBuiltGate(port);
 }
 const state=()=>JSON.stringify(ports().map(port=>[port.ringBattery.id,port.ringBattery.crew,
  builtGateGunMounts(port,true)[0].spec.trail[0],port.scanReport.weapons.map(w=>w.condition),
  [0,1].map(slot=>planetRingOpening(port,slot)),world.filter(e=>e.npcPort?.port===port.id).map(e=>e.regionalSlot)]));
 const before=state();flight.pos=capital.landingRing.slice();const audio=planetRingAudioState();
 save();startPilot('free');const after=state();`);
 assert.deepEqual(JSON.parse(run('after')),JSON.parse(run('before')));
 const [capital,resort]=JSON.parse(run('after'));
 assert.deepEqual(capital.slice(0,4),['Rh03_01_docking_ring','hardest','#0d730d',[0,100,100,100]]);
 assert.deepEqual(resort.slice(0,4),['Rh03_02_docking_ring','easiest','#151ceb',[100,0,100,100]]);
 assert.ok(capital[5].length===1&&resort[5].length===1&&capital[5][0]!==resort[5][0]);
 assert.ok(run('audio.some(s=>s.slot===0&&Math.abs(s.age-1.4)<1e-8)'));
});

test('a save already flying the single-ring survey finishes its arrival before adopting the two double berths',()=>{
 const run=visit();
 run(`delete p.copperfieldBerths;p.port=null;p.loc={pos:[5000,900,2500]};spawnLocal(true);
 const old=ports().every((body,i)=>!body.planetRing&&dist(body.landingRing,copperfieldPoint(copperfieldWorlds[i].ring))<1e-7);
 p.mission={source:'job',def:{steps:[]}};arrive('New Berlin');arrive('Stuttgart');const signed=ports().every(body=>!body.planetRing);
 p.mission=null;arrive('New Berlin');arrive('Stuttgart');`);
 assert.ok(run('old&&signed&&ports().every(body=>body.planetRing)'));
});
