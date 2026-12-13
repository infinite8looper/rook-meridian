import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Azure retains the original chart, landing axis and passages above its enlarged globe',()=>{
 const {run}=game();
 run(`p.slot='classic';p.chapter=13;arrive('Kyushu');const coast=laneRoutePort('Kyushu'),b=berthFrame(coast),hole=laneRoutePort('hole:Hokkaido');
  const forward=V.unit([-33,0,2186]),planetMargin=e=>dist(e.pos,coast.pos)-coast.r-e.r;
  const mouths=azurePorts.every(([name,x,z])=>dist(chartOrigin(laneRoutePort(name)),[x,0,z])<1e-7);
  const closeSolid=Math.min(...world.filter(e=>e!==coast&&['station','planet','gate','hole','rock','lane','installation','wreck'].includes(e.kind)).map(planetMargin));
  const lanesClear=azureLanes.every(route=>route.rings.every(([x,z],i,rings)=>{
   const [x2,z2]=rings[i+1]||rings[i];return segmentGap([x,0,z],[x2,0,z2],coast.pos)>coast.r+100;
  }));
  const airlockClear=segmentGap(b.inside,V.add(b.exit,V.mul(b.axis,2000)),coast.pos)-coast.r;`);
 assert.ok(run('mouths&&lanesClear&&closeSolid>1800&&airlockClear>1800'));
 assert.ok(run('coast.r===45000&&coast.scale===45000&&coast.orbitalChart.body===2000'));
 assert.ok(run('dist(chartOrigin(coast),[-34256,0,-43455])===0&&dist(b.mouth,[-34289,0,-41269])<1e-7&&dist(b.axis,forward)<1e-12'));
 assert.ok(run('dist(hole.pos,[-24405,0,-78369])===0&&dist(hole.pos,coast.pos)-coast.r>14200'));
 assert.ok(run('azureSuns.every(s=>dist(coast.pos,s.pos)>coast.r+s.lethalRadius)&&dist(coast.pos,vesperCenter)>coast.r+10800'));
});

test('an old pilot inside the relocated volume keeps their saved flight until a safe revisit',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Kyushu');const c=laneRoutePort('Kyushu');
  const oldCenter=V.sub(c.landingRing,V.mul(c.orbitalChart.axis,c.r+920));
  const lower=c.pos.slice(),saved=V.add(lower,[0,8000,0]);
  delete p.azureLowerOrbit;flight.pos=saved.slice();save();startPilot('free');
  const first=dist(flight.pos,saved)===0&&dist(laneRoutePort('Kyushu').pos,oldCenter)===0;
  save();startPilot('free');const second=dist(flight.pos,saved)===0&&!p.azureLowerOrbit;
  arrive('Hokkaido');arrive('Kyushu');const moved=dist(laneRoutePort('Kyushu').pos,lower)===0&&p.azureLowerOrbit===1;
  flight.pos=V.add(laneRoutePort('hole:Hokkaido').pos,[0,260,0]);const clean=flight.pos.slice();
  save();startPilot('free');const retained=dist(flight.pos,clean)===0&&dist(laneRoutePort('Kyushu').pos,lower)===0;`);
 for(const name of ['first','second','moved','retained'])assert.ok(run(name),name);
});

test('Kade finds a route from the patrol, lets the pilot detour, then replots from the ferry berth',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:7,metHasumi:true,rank:14,system:'Kyushu',port:null});
 spawnLocal();mode='flight';flight.pos=[67070,-152,-24275];plotYardInvitation();
 const entry=yardApproachLane(),firstLeg=entry.name,range=dist(entry.pos,flight.pos);
 const fromPatrol=p.yardCoastRoute.length;save();startPilot('classic');`);
 assert.equal(run("firstLeg===yardApproachLane().name&&range<15000&&fromPatrol===3"),true);
 run(`const shared=yardApproachLane();plotLocalCourse(laneRoutePort('Kyushu'));
 const local=flight.localCourse,sharedLeg=local.nextLane===shared.id;
 flight.pos=getE(shared.mate).pos.slice();
 const handedOff=!exitYardApproach(shared)&&flight.localCourse===local;
 const next=yardApproachLane().laneRoute;
 flight.localCourse=null;p.port='Kyushu';flight.pos=navigationPoint(laneRoutePort('Kyushu'));finishLaunch();`);
 assert.equal(run('sharedLeg&&handedOff'),true);
 assert.equal(run('next'),'Tsushima Depot → Kyushu');
 assert.equal(run('yardApproachLane().laneRoute'),'Kyushu → gate:New Tokyo');
 run("flight.pos=laneRoutePort('gate:New Tokyo').pos.slice();plotHoshinLanes()");
 assert.equal(run("!yardApproachLane()&&routeTarget().destination==='New Tokyo'"),true);
});
