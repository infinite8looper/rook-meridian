import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function patrol(){
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:12,n:0,system:p.system,foundryRevision:6};buildStage(false);
 const state=p.mission.assault,center=patrolAnchor(step());
 const pod=()=>{mode='dead';p.hull=0;respawn()}`);
 return run;
}
test('recovery at the depot retains damage and losses and returns the pilot facing a clear local approach',()=>{
 const run=patrol();
 run(`flight.pos=V.add(center,[320,-10,150]);Object.assign(state,{approach:'base',engaged:true,down:[0]});buildStage(false);
  const west=()=>world.find(e=>!e.dead&&e.depotSlot===1);
  west().health=119;west().shield=0;
  const before=p.credits;pod();`);
 assert.ok(run('mode==="flight"&&p.credits===before-250&&p.hull===maxHull()'));
 assert.ok(run('west()===obj()&&west().health===119&&!world.some(e=>e.depotSlot===0)'));
 assert.ok(run('Math.abs(dist(flight.pos,west().pos)-2350)<.01&&V.dot(flight.direction[2],V.unit(V.sub(west().pos,flight.pos)))>.999'));
 assert.ok(run("!sweepFlightSolids(flight.pos,forwardPoint(180))&&radio.line.includes(west().name)"));
 run("const restored=flight.pos.slice();startPilot('classic')");
 assert.ok(run('dist(restored,flight.pos)<.01&&west().health===119'));
});
test('a loss on the way to the recorder keeps the flight local without skipping the search',()=>{
 const run=patrol();
 run(`flight.pos=V.add(obj().pos,[17000,1000,-400]);const lost=flight.pos.slice();pod();`);
 assert.ok(run("p.mission.assault.approach==='signal'&&dist(flight.pos,lost)<500&&dist(flight.pos,obj().pos)>16000"));
});

test('the patrol can draw a battery off Rook, hold a crossing pass through Continue and lose the track',()=>{
 const run=patrol();
 run(`Object.assign(state,{approach:'base',engaged:true,inbound:true});buildStage(false);
  const post=()=>world.find(e=>!e.dead&&e.depotSlot===0);
  const wing=()=>depotRallyShip(1);
  const place=(q,d)=>{q.pos=V.add(post().pos,[0,d,0]);q.vel=[0,0,0]};
  const targetNow=()=>depotBatteryTarget(post());
  for(const q of world)if(q.depotFlight!=null||q.patrolRole==='ward')place(q,1800);
  place(flight,450);place(depotRallyShip(3),120);
  const protectedRun=targetNow()===flight;
  place(wing(),300);
  for(let i=0;i<160&&!bolts.length;i++)updateDefenseBattery(post(),targetNow(),.025);
  const diverted=bolts.some(b=>b.who==='enemy'&&b.victim===wing().id);
  place(flight,285);
  const held=targetNow()===wing();
  rememberDepotRally();save();startPilot('classic');`);
 assert.ok(run('protectedRun&&diverted&&held'),run('JSON.stringify({protectedRun,diverted,held})'));
 assert.equal(run('post().batteryTrack'),'wing1');
 assert.ok(run('targetNow()===wing()'));
 run('place(flight,195)');
 assert.ok(run('targetNow()===flight'));
 run('place(flight,510);targetNow();wing().dead=true');
 assert.ok(run('targetNow()===flight'));
 run('p.mission.assault.rally.impactAt=0');
 assert.ok(run('targetNow()===depotRallyShip(3)'));
});
