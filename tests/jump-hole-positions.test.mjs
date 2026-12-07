import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the 136 ordinary surveyed holes carry their local coordinates and yaw without changing the two Hamburg mouth identities',()=>{
 const {run}=game();
 run(`const all=Object.values(jumpHoleCharts).flat();arrive('Hamburg');
  const pair=world.filter(q=>q.kind==='hole'&&q.destination==='Frankfurt').map(q=>[q.portalIndex,q.pos,q.yaw,q.holeChart.nickname]);
  arrive('Frankfurt');const backs=world.filter(q=>q.kind==='hole'&&q.destination==='Hamburg').map(q=>[q.portalIndex,q.pos,q.yaw,q.holeChart.nickname]);`);
 assert.equal(run('all.length'),136);
 assert.ok(run("all.every(r=>r.pos.length===3&&r.pos.every(Number.isFinite)&&Number.isFinite(r.yawDegrees))"));
 for(const [label,records] of [['pair',[[0,[56799,0,6118],90,'Rh02_to_Rh04_hole'],[1,[70538,0,-28103],50,'Rh02_to_Rh04_holeb']]],
   ['backs',[[0,[-28116,0,-33754],-90,'Rh04_to_Rh02_hole'],[1,[-32167,0,-46628],-90,'Rh04_to_Rh02_holeb']]]]){
  const values=JSON.parse(run('JSON.stringify('+label+')'));
  assert.deepEqual(values,records.map(([i,pos,deg,nick])=>[i,pos,deg*Math.PI/180,nick]));
 }
});

test('ordinary single and parallel gate/hole routes use original height and each active local chart frame',()=>{
 const {run}=game();
 run(`p.slot='classic';p.chapter=13;
  const hole=name=>world.find(e=>e.kind==='hole'&&e.destination===name);
  arrive('Edinburgh');const vertical=hole('Leeds').pos.slice();const angle=hole('Leeds').yaw;
  arrive('Stuttgart');const st=hole('Dresden').pos.slice();
  arrive('Cortez');const c=hole('California').pos.slice(),gate=laneRoutePort('gate:California');
  const parallel=gate.kind==='gate'&&gate.id!==hole('California').id&&dist(gate.pos,c)>2000;
  arrive('California');const ca=hole('Cortez'),copper=dist(ca.pos,passagePoint(-64445,0,19053));
  arrive('Colorado');const co=hole('Galileo'),watch=dist(co.pos,watchSurveyPoint(-12517,-61475));
  const br=V.sub(laneRoutePort('gate:New York').pos,watchPort().pos);
  const coYaw=normAngle(co.yaw-co.holeChart.yawDegrees*Math.PI/180-Math.atan2(br[0],br[2])+Math.atan2(43546,59638));
  const turned=Math.abs(normAngle(co.yaw-co.holeChart.yawDegrees*Math.PI/180))>.01;
  p.brasswaterSurvey=1;spawnLocal();const oldCo=hole('New York');
  const oldCoYaw=normAngle(oldCo.yaw-oldCo.holeChart.yawDegrees*Math.PI/180-Math.atan2(br[0],br[2])+Math.atan2(43546,59638));
  arrive('New York');const ny=hole('Colorado'),slate=dist(ny.pos,slateSurveyPoint(-55281,0,-61828));
  p.hearthSurvey=1;spawnLocal();const oldNy=hole('Texas'),oldNyYaw=normAngle(oldNy.yaw-oldNy.holeChart.yawDegrees*Math.PI/180-2.43);
  arrive('Dublin');p.bellHoleSurvey=true;spawnLocal();
  const dublin=dist(hole('New London').pos,bellSurveyPoint(11378,0,-19607));
  const mirror=hole('New London'),reflected=normAngle(mirror.yaw+mirror.holeChart.yawDegrees*Math.PI/180);
  arrive('Unknown Gamma');const companionExit=hole('Omicron Gamma');`);
 assert.deepEqual(Array.from(run('vertical')),[31516,-139,-23373]);
 assert.deepEqual(Array.from(run('st')),[117186,50,29131]);
 assert.deepEqual(Array.from(run('c')),[30345,50,-9754]);
 assert.ok(run('turned&&Math.abs(coYaw)<1e-9&&Math.abs(oldCoYaw)<1e-9&&Math.abs(oldNyYaw)<1e-9&&Math.abs(reflected)<1e-9'));
 assert.ok(run('parallel&&copper<1e-8&&watch<1e-8&&slate<1e-8&&dublin<1e-8&&companionExit.yaw===0'));
});

test('a legacy airborne encounter stays in place until a fresh visit, with one discovery and notebook entry after migration',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.chapter=12;p.mission=null;p.port=null;p.system='Cortez';spawnLocal();enterFlight();
  const port=()=>world.find(q=>q.kind==='hole'&&q.destination==='California');
  const original=port().pos.slice(),originalYaw=port().yaw;flight.pos=V.add(original,[0,18,-80]);p.chapter=13;
  rememberLocation(port());observeContact(port(),'Personal survey');
  const key=locationKey(port()),shipFix=flight.pos.slice(),book=Object.keys(p.notebook).filter(k=>p.notebook[k].type==='hole');
  save();startPilot('classic');
  const before=port().yaw===originalYaw&&dist(port().pos,original)===0&&dist(flight.pos,shipFix)===0&&!p.jumpHoleSurveys?.Cortez;
  arrive('California');arrive('Cortez');const published=port().pos.slice();observeContact(port(),'Personal survey');
  save();startPilot('classic');const restored=p.localDiscoveries[key],post=Object.keys(p.notebook).filter(k=>p.notebook[k].type==='hole');
  `);
 assert.ok(run('before&&dist(original,published)>1000&&dist(port().pos,published)===0'));
 assert.ok(run('!!restored&&dist(restored.position,published)===0&&Object.keys(p.localDiscoveries).filter(k=>k===key).length===1'));
 assert.ok(run('book.length===1&&post.length===1&&book[0]===post[0]'));
});
