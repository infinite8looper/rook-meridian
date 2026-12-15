import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';
import {interchange} from '../scripts/play/aster-interchange.mjs';

test('F4 holds the same carrier through two couplings, cruise and four Continue points in each direction',()=>{
 for(const south of [true,false])assert.ok(interchange(south)<120);
});

test('a patrol turning across the gate at 60 Hz clears the escort and the pilot behind it',()=>{
 assert.ok(interchange(true,null,60)<120);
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
