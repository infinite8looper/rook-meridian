import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Four Winds connects all three full-size gates through clear, bidirectional freight lines',()=>{
 const {run}=game();
 run(`p=newPilot('free');arrive('Shikoku');
 const gates=world.filter(e=>e.kind==='gate'),lines=world.filter(e=>e.laneForward);
 const bodies=world.filter(e=>['planet','station','star','gate','hole','rock'].includes(e.kind));
 const distanceToLine=(a,b,c)=>{
  const d=V.sub(b,a);
  return dist(c,V.mix(a,b,clamp(V.dot(V.sub(c,a),d)/V.dot(d,d),0,1)));
 };`);
 assert.ok(run("gates.length===3&&lines.length===3"));
 assert.ok(run(`lines.every(e=>{
  const end=getE(e.mate),rings=e.gridRings.map(getE);
  return end.mate===e.id&&rings.length>=10&&
   rings.every((r,i)=>r.surveyedPath&&r.gridIndex===i&&(!i||dist(r.pos,rings[i-1].pos)<=7501))&&
   bodies.every(body=>distanceToLine(e.pos,end.pos,body.pos)>body.r+60);
 })`));
 assert.ok(run(`gates.every(a=>gates.every(b=>{
  if(a===b)return true;
  const plan=npcLanePlan(a,b,true);
  return plan.entries.length===2&&dist(a.pos,getE(plan.entries[0]).pos)<1900&&
   dist(b.pos,getE(plan.exits[1]).pos)<1900&&dist(getE(plan.exits[0]).pos,getE(plan.entries[1]).pos)<3000;
 }))`));
 run("p.mission={source:'story'}");
 assert.ok(run('!fourWindsLanes()'));
});

test('the inbound Four Winds ride restores its direction, velocity and onward gate request',()=>{
 const {run}=game();
 run(`p=newPilot('free');arrive('Shikoku');
 const origin=laneRoutePort('gate:Kepler'),dest=laneRoutePort('gate:New Tokyo');
 flight.pos=V.add(origin.pos,[0,0,-900]);
 plotLocalCourse(dest,true);
 for(let i=0;i<1200&&!transit;i++)updateFlight(.05);`);
 assert.ok(run('transit?.lane&&flight.localCourse?.requestDock'));
 run(`updateTransit(4);
 const state=()=>JSON.stringify([transit.age,transit.axis,flight.pos,flight.vel,
  flight.localCourse.itinerary.map(id=>gridKey(getE(id))),getE(flight.localCourse.destination).destination]);
 const initial=state();save();updateTransit(.05);const next=state();startPilot('free');`);
 assert.ok(run('initial===state()&&flight.localCourse.requestDock'));
 assert.ok(run('updateTransit(.05);next===state()'));
});
