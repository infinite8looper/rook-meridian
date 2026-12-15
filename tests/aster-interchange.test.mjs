import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {interchange,opposingInterchange} from '../scripts/play/aster-interchange.mjs';

test('F4 holds the same carrier through two couplings, cruise and four Continue points in each direction',()=>{
 for(const south of [true,false])assert.ok(interchange(south)<120);
});

test('the slow pilot can fall back, rejoin after an outage and hold clear while the gate queue changes leaders',()=>{
 for(const south of [false,true])assert.ok(opposingInterchange(south,null,30,'divert')<125);
});

test('a missed formation brakes on signal loss while ships behind it can reach the next live ring',()=>{
 opposingInterchange(true,null,30,'miss');
});

test('a patrol turning across the gate at 60 Hz clears the escort and the pilot behind it',()=>{
 assert.ok(interchange(true,null,60)<120);
});

test('opposing four-ship files clear the interchange and both single bores, even after a late arrival',()=>{
 for(const delay of [-7,0,20]){
  const {run}=game();
  run(`Math.random=seeded('rush');arrive('Kepler');flight.pos=[0,17000,0];
   const state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:44};
   const dt=1/30,delay=${delay};
   function spawn(south){
    const rng=Math.random;let rolls=[.71,.85,south?.9:.1,.1,.9];Math.random=()=>rolls.shift()??.4;
    spawnAsterTrade(state,6,south,false,south?asterTradeCenter:asterNorthCenter);Math.random=rng;
   }
   const ships=()=>world.filter(e=>e.asterTrade&&e.asterGroup>=44&&!e.dead);
   const stages=new Set();let minimum=Infinity,departed=0;
   for(let i=0;i*dt<155;i++){
    if(i===30*Math.max(0,-delay))spawn(true);
    if(i===30*Math.max(0,delay))spawn(false);
    if(i===30*(Math.abs(delay)+1)){save();startPilot('free')}
    const all=ships();
    if(!all.length&&departed===8)break;
    simTime+=dt;worldClock+=dt;
    const from=all.map(e=>e.pos.slice());
    for(const e of all){
     if(!updateNpcLane(e,dt))flyAsterTrade(e,dt);
     if(e.npcLane)stages.add(e.asterSerial+'/'+e.asterLeg);
     if(e.dead)departed++;
    }
    for(let j=0;j<all.length;j++)for(let k=j+1;k<all.length;k++){
     const e=all[j],o=all[k];if(e.dead||o.dead)continue;
     const delta=V.sub(o.pos,from[k]);
     const gap=segmentGap(V.add(from[j],delta),e.pos,o.pos);
     minimum=Math.min(minimum,gap);
     if(gap<vesselReach(e)+vesselReach(o)&&movingVesselHit(o,from[j],e.pos,delta,e))
      throw Error('Contact at '+i*dt+' between '+e.name+' and '+o.name);
    }
   }`,120000);
  assert.ok(run('departed===8&&stages.size===16&&minimum>90'),run('JSON.stringify({delay,minimum,departed,rides:stages.size})'));
 }
});

test('F4 catches a departing grid after 0.6 seconds and a matched wing at speed without snapping',()=>{
 for(const time of [.72,4]){
  const {run}=game();
  run(`Math.random=seeded('coupling');arrive('Kepler');
   const entry=asterLaneEnd(true,true),exit=asterLaneEnd(true,false),axis=V.unit(V.sub(exit.pos,entry.pos));
   p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:45};
   let train=createAsterTrader(3,'transport',0,44,false,false,entry.pos.slice());
   Object.assign(train,{vel:V.mul(axis,90),yaw:Math.atan2(axis[0],axis[2]),pitch:0,roll:0});
   startNpcLane(train,entry,exit);train.npcLane.age=${time};
   Object.assign(train,npcLanePose(train.npcLane,${time}));
   const frame=V.basis(train.yaw,train.pitch);
   flight.pos=mountToWorld(${time<1?'[0,0,-96]':'[26,50,-13]'},train.pos,frame,1);
   Object.assign(flight,{vel:train.vel.slice(),direction:frame,speed:V.len(train.vel),yaw:train.yaw,pitch:train.pitch,roll:0});
   focusId=train.id;const start=flight.pos.slice();keyFlight('F4',{});`);
  assert.ok(run("transit?.formation===train.id&&dist(start,flight.pos)===0"));
  run(`for(let i=0;i<48;i++){
    const before=flight.pos,old=train.pos;
    updateFormationLane(1/60);updateNpcLane(train,1/60);
    if(movingVesselHit(train,before,flight.pos,V.sub(train.pos,old)))throw Error('Contact on join at '+i);
    if(i===12){
     const drift=JSON.stringify([flight.pos,flight.vel,transit.joinDrift]);
     save();startPilot('free');train=getE(transit.formation);
     if(drift!==JSON.stringify([flight.pos,flight.vel,transit.joinDrift]))throw Error('Lost velocity on reload');
    }
   }`);
  assert.ok(run('dist(V.sub(flight.pos,train.pos),transit.slot)<.001&&dist(flight.vel,train.vel)<.001'));
  if(time>1){
   run("manualFlight(false);flight.vel=[0,0,0];focusId=train.id;keyFlight('F4',{})");
   assert.ok(run('!transit&&flight.auto===train.id'));
  }
 }
});

function crossing(south,scenario,hz,group=0){
 const {run}=game();
 run(`Math.random=seeded('tug');
  arrive('Kepler');const south=${south},scenario='${scenario}',dt=1/${hz},group=${group};
  flight.pos=V.add(south?asterTradeCenter:asterNorthCenter,[80,0,0]);
  const state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:group};
  const entry=asterLaneEnd(south,true),rng=Math.random;
  let rolls=[.71,.85,south?.9:.1,.1,.9];Math.random=()=>rolls.shift()??.4;
  spawnAsterTrade(state,6,south);Math.random=rng;
  if(scenario!=='pilot')flight.pos=[0,17000,0];
  const file=()=>world.filter(e=>e.asterGroup===group&&!e.dead);
  let ships=file(),minSeparation=Infinity,peakAcceleration=0,braked=false,curve=false;
  const served=new Set(),stages=new Set();
  if(ships.length!==4)throw Error('Missing convoy');
  if(scenario==='service')for(const e of ships)e.asterDestination='freeport';
  const trace=()=>JSON.stringify(ships.map(e=>[e.asterLeg,e.pos,e.vel,e.asterBrake,e.asterVisit,e.npcLane?.age]));
  for(let i=0;i*dt<175&&ships.some(e=>!e.dead);i++){
   simTime+=dt;worldClock+=dt;
   if(scenario==='disabled'&&i===Math.round(.2/dt))damageLane(entry,200);
   const old=ships.map(e=>e.pos.slice());
   for(const [j,e] of ships.entries())if(!e.dead){
    const vel=e.vel.slice();
    if(!updateNpcLane(e,dt))flyAsterTrade(e,dt);
    if(e.dead)continue;
    stages.add(e.asterLeg);
    if(e.asterVisit?.phase==='service')served.add(e.asterSlot);
    if(V.len(vel)>3&&V.len(e.vel)>3&&dist(old[j],e.pos)<1e-6)throw Error('Frozen moving ship at '+i);
    if(!e.npcLane&&!e.asterBrake)peakAcceleration=Math.max(peakAcceleration,dist(vel,e.vel)/dt);
   }
   for(const [j,e] of ships.entries())if(!e.dead&&!e.docked){
    for(let k=j+1;k<ships.length;k++){
     const other=ships[k];if(other.dead||other.docked)continue;
     const gap=dist(e.pos,other.pos);
     minSeparation=Math.min(minSeparation,gap);
     if(gap<e.r+other.r+12&&movingVesselHit(other,old[j],e.pos,V.sub(other.pos,old[k]),e))
      throw Error('Hull contact at '+i+' between '+j+' and '+k);
    }
   }
   if(!braked&&scenario==='disabled'&&ships[0].asterBrake||
      !curve&&scenario==='service'&&ships[2].asterVisit?.transfer?.age>1){
    const before=trace();save();startPilot('free');ships=file();
    if(before!==trace())throw Error('Discontinuous flight after reload');
    braked=scenario==='disabled';curve=scenario==='service';
   }
  }`,120000);
 assert.ok(run("ships.every(e=>e.dead)&&['south','north','cross','gate'].every(stage=>stages.has(stage))"));
 if(scenario==='service')assert.ok(run('curve&&served.size===4'));
 else if(scenario==='disabled')assert.ok(run('braked&&minSeparation>120'));
 else if(scenario==='clean')assert.ok(run('minSeparation>120&&peakAcceleration<1800'));
 else assert.ok(run('minSeparation>75'));
}

for(const [scenario,hz] of [['clean',60],['disabled',30],['pilot',60]]){
 test('both freight routes clear the interchange at '+hz+' Hz · '+scenario,()=>{
  for(const south of [true,false])crossing(south,scenario,hz);
 });
}
test('the inner escort rounds the upper freight coupling on arrival and departure',()=>{
 crossing(false,'service',30,11);
 crossing(true,'service',30);
});
