import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const geography=`
 const colony=()=>laneRoutePort('Toledo');
 const dusk=()=>laneRoutePort('hole:Omicron Beta');
 const enterVerge=()=>{
  arrive('Omicron Beta');
  finishPortalTransit({e:laneRoutePort('hole:Omicron Minor'),axis:[1,0,0]});
 };
 const survey=()=>JSON.stringify([colony().pos,colony().r,colony().texture,colony().landingRing,
  navigationPoint(colony()),dusk().pos,laneRoutePort('gate:Omicron Major').pos,
  regionArt(),hazardZones.map(z=>z.name),environmentAt(colony().pos).sensorRange]);
 const clear=()=>[dusk(),laneRoutePort('Order Anchorage')].every(e=>
  chartMiningFields().some(f=>f.field==='Juniper glass'&&f.voids.some(v=>v.r===700&&dist(e.pos,v.pos)<.01))&&
  world.every(q=>!q.juniperCell||dist(q.pos,e.pos)>=700+q.r));`;

test('Free Flight enters the same Juniper orbit through Hollow Dusk without receiving any campaign events',()=>{
 const {run}=game();
 run(geography+`enterVerge();const before=survey(),release=flight.pos.slice();`);
 assert.ok(run("chartedJuniper()&&regionArt()==='plasma'&&colony().texture==='ice'&&colony().r===2000"));
 assert.ok(run("dist(colony().pos,cellColony)<.01&&dist(berthFrame(colony()).mouth,juniperFix(1500,0,-2191))<.01"));
 assert.ok(run("world.some(e=>e.juniperCell)&&clear()&&world.every(e=>!e.juniperCell||dist(e.pos,release)>e.r+400)"));
 assert.ok(run("environmentAt(release).sensorRange===1500&&environmentAt(colony().pos).sensorRange===19500"));
 run("save();startPilot('free')");
 assert.ok(run("survey()===before&&dist(flight.pos,release)<.01&&clear()"));
 assert.ok(run("!p.mission&&!p.juniperFerryChart&&!p.evacFerryMoored&&!p.folioAwake&&!laneRoutePort(ferryName)&&!world.some(e=>e.cellPortal||e.colonyWatch!=null)"));
 run("maneuver('dock',colony())");
 assert.ok(run("flight.auto===colony().id&&flight.autoMode==='dock'&&dist(navigationPoint(colony()),colony().pos)>colony().r"));
 run(`p=newPilot('classic');Object.assign(p,{chapter:13,juniperSurvey:1,juniperFerryChart:1,evacFerryMoored:true});
  stationFerry('Omicron Minor');spawnLocal();enterFlight();enterVerge()`);
 assert.ok(run("laneRoutePort(ferryName)&&survey()===before&&clear()"));
});

test('an earlier airborne Free Flight pilot retains the old planet until returning to the system',()=>{
 const {run}=game();
 run(geography+`p.system='Omicron Minor';flight.pos=[16400,-1800,22800];save();startPilot('free');`);
 assert.ok(run("!chartedJuniper()&&!colony().landingRing&&dist(flight.pos,colony().pos)>colony().r"));
 assert.ok(run("!world.some(e=>e.juniperCell)&&!hazardZones.includes(juniperBank)"));
 run("save();startPilot('free')");
 assert.ok(run("!chartedJuniper()&&dist(flight.pos,[16400,-1800,22800])<.01"));
 run("enterVerge()");
 assert.ok(run("chartedJuniper()&&dist(cellColony,colony().pos)<.01&&clear()"));
});

test('a legacy pilot docked at Juniper receives the survey on first reload and launches clear of the new ring',()=>{
 const {run}=game();
 run(geography+`mountViewer=()=>{};p.system='Omicron Minor';p.port='Toledo';mode='station';save();startPilot('free');`);
 assert.ok(run("p.port==='Toledo'&&chartedJuniper()&&dist(cellColony,colony().pos)<.01&&colony().landingRing&&!p.mission"));
 run("launch();finishApproach()");
 assert.ok(run("mode==='flight'&&dist(flight.pos,colony().pos)>colony().r+250"));
});

test('a signed job keeps the legacy chart at Order Anchorage until a docked reload without the contract',()=>{
 const {run}=game();
 run(geography+`mountViewer=()=>{};p.system='Omicron Minor';p.port='Order Anchorage';mode='station';
  const posted=jobs()[0];p.mission={source:'job',def:posted,system:p.system,step:0,n:0};
  save();startPilot('free');`);
 assert.ok(run("p.port==='Order Anchorage'&&p.mission.source==='job'&&p.mission.step===0&&step().kind===posted.steps[0].kind"));
 assert.ok(run("!chartedJuniper()&&dist(colony().pos,[1270,-850,3650])<.01&&colony().r===1140&&!colony().landingRing"));
 run("p.mission=null;save();startPilot('free')");
 assert.ok(run("p.port==='Order Anchorage'&&chartedJuniper()&&dist(cellColony,colony().pos)<.01&&colony().r===2000&&clear()"));
});

test('the sunlit world shares the plasma sky column while traffic and sensor limits still respond to the bank',()=>{
 const {run}=game();
 run(geography+`enterVerge();const bank=environmentAt(flight.pos),near=environmentAt(colony().pos);
  const worldLight=Math.exp(-bank.density*bank.orbitalColumn);
  const trafficLight=Math.exp(-bank.density*.65*bank.sensorRange);`);
 assert.ok(run('bank.skyFogPath===bank.orbitalColumn&&worldLight>.15&&worldLight<.35'));
 assert.ok(run('Math.abs(trafficLight-.05)<1e-7&&bank.sensorRange===1500&&near.sensorRange===19500'));
 assert.ok(run('near.orbitalColumn===bank.orbitalColumn&&near.density<bank.density'));
 assert.ok(run('!environmentAt(V.add(juniperBank.pos,[80000,0,0])).orbitalColumn'));
});
