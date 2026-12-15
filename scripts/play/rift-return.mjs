// Advance the real traffic to its return launch, then place the pilot
// astern once. From F4 onwards the entire local flight simulation runs.
import assert from 'node:assert/strict';
import {game} from './seed-chapter.mjs';

const port=process.argv[2]||'pale';
assert.ok(['pale','willow'].includes(port),'Use pale or willow');
const {run}=game();
const result=JSON.parse(run(`Math.random=seeded('return-${port}');
p=newPilot('free');p.hullRegistry=3;arrive('Omega-3');
const crew=world.filter(q=>q.riftLine),home=laneRoutePort('Freeport 1');
const away=laneRoutePort(riftWatches.find(w=>w.key==='rift/${port}').port);
const lead=crew.find(e=>riftRoute(e).loads&&riftDestination(e)===away);
const dt=.05;
for(let n=0;n<3700;n++){
 worldClock+=dt;simTime+=dt;
 for(const e of crew){if(e.npcLane)updateNpcLane(e,dt);else updateNpcRoute(e,dt)}
 if(lead.routeLeg===1&&!lead.npcPort&&dist(lead.pos,away.pos)>560)break;
}
if(getE(lead.routeDestination)!==home||lead.routeLeg!==1)throw Error('Missing return launch');
flight.pos=mountToWorld([-36,0,-74],lead.pos,V.basis(lead.yaw,lead.pitch),1);
flight.vel=lead.vel.slice();flight.yaw=lead.yaw;flight.pitch=lead.pitch;flight.direction=V.basis(lead.yaw,lead.pitch);
focusId=lead.id;keyFlight('F4',{});
const legs=[],fields=new Set(),orders=[];
let closest=Infinity,farthest=0,seconds=0;
for(let i=0;i<8400&&mode==='flight';i++){
 if(i===38||i===53){
  focusId=lead.id;keyFlight('F4',{});
  orders.push(flight.auto===lead.id&&flight.autoMode==='formation'?'rejoin':'release');
 }
 worldClock+=dt;simTime+=dt;seconds=(i+1)*dt;updateFlight(dt);
 const gap=dist(lead.pos,flight.pos);
 const phase=lead.npcPort?.phase||(transit?.formation===lead.id?'lane':flight.auto===lead.id?'joined':'free');
 if(flight.miningDrift)fields.add(flight.miningDrift.site.field);
 if(phase!==legs.at(-1))legs.push(phase);
 farthest=Math.max(farthest,gap);closest=Math.min(closest,gap);
 if(lead.dead||lead.docked||i>100&&phase==='free')break;
}
JSON.stringify({ship:lead.name,cargo:lead.cargo,mode,orders,legs,fields:[...fields],seconds,closest,farthest,
 docked:lead.docked&&getE(lead.npcPort.port)===home,hull:p.hull})`,480000));
console.log(result);
assert.equal(result.mode,'flight');
assert.deepEqual(result.orders,['release','rejoin']);
assert.deepEqual(result.legs.slice(0,3),['joined','free','joined']);
assert.equal(result.legs.filter(phase=>phase==='lane').length,port==='pale'?2:0);
assert.ok(result.fields.includes('Needlework'));
assert.ok(result.fields.includes(port==='pale'?'Lampblack Reach':'Sootfall'));
assert.equal(result.docked,true);
assert.ok(result.closest>15&&result.farthest<1000);
