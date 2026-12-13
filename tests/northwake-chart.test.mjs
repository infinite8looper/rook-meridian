import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

const hub=[-18146,50,22391];
const mapped=([x,z])=>[x+hub[0],hub[1],z+hub[2]];
function flight(){
  const {run}=game();run("arrive('Hudson');const port=laneRoutePort;");return run;
}
const json=(run,expression)=>JSON.parse(run('JSON.stringify('+expression+')'));

test('Northwake holds both rock bases, an uninhabited ice world and four reciprocal openings on one chart',()=>{
 const run=flight();
 for(const [name,x,z,yaw] of [
  ['Barrow Base',17972,-21771,0],['Dawson Base',17081,13626,0],['Atka',-21825,848,0],
  ['gate:Hamburg',1294,36378,20],['gate:Texas',-2052,-36423,160],['hole:Texas',-16196,-26617,180],['hole:Bering',25719,16622,90]
 ]){
  const ref='port('+JSON.stringify(name)+')';
  assert.deepEqual(json(run,ref+'.pos'),mapped([x,z]),name);
  assert.equal(run(ref+'.yaw'),yaw*Math.PI/180);
 }
 assert.ok(run("port('Atka').uninhabited&&port('Atka').r===2000&&port('Atka').texture==='ice'&&!dockingAllowed(port('Atka'))"));
 assert.equal(run("world.filter(e=>e.kind==='wreck').length"),0);
 for(const [neighbor,kind] of [['Bering','hole'],['Texas','hole'],['Texas','gate'],['Hamburg','gate']]){
  const [system,offset,nose]=json(run,`(()=>{arrive('${neighbor}');const e=world.find(q=>q.destination==='Hudson'&&q.kind==='${kind}');
   flight.pos=e.kind==='gate'?builtGatePoint(e,builtGateDockMount):holeDockMount(e);
   maneuver('dock',e);while(transit)updateTransit(.12);
   const destination=port('${kind}:${neighbor}'),basis=V.basis(destination.yaw,destination.pitch,destination.roll);
   return [p.system,localWeaponAxis(V.sub(flight.pos,destination.pos),basis),V.dot(flight.direction[2],basis[2])];})()`);
  assert.equal(system,'Hudson');
  assert.ok(Math.abs(Math.hypot(offset[0],offset[1])-500)<1e-7);
  assert.ok(Math.abs(offset[2]+350)<1e-7&&nose<-.999999);
  assert.equal(run('flight.speed'),0);
 }
});

test('twelve lane relays carry traffic both ways between the gates and Atka orbit',()=>{
 const run=flight();
 const chains=[
  [[28,33868],[-3743,27384],[-7514,20901],[-11285,14418],[-15055,7935],[-18826,1452]],
  [[-2939,-34062],[-6165,-27292],[-9392,-20521],[-12618,-13751],[-15845,-6980],[-19071,-210]]
 ];
 const paths=json(run,"world.filter(e=>e.laneForward).map(e=>e.gridRings.map(id=>getE(id).pos))");
 assert.deepEqual(paths,chains.map(chain=>chain.map(mapped)));
 assert.ok(run(`world.filter(e=>e.laneForward).every(e=>[e,getE(e.mate)].every(start=>{
  flight.pos=start.pos.slice();interact(start);if(!transit)return false;
  const expected=transit.end.slice();let minimum=Infinity;
  for(let i=0;i<2500&&transit;i++){updateTransit(.08);minimum=Math.min(minimum,dist(flight.pos,port('Atka').pos));}
  return !transit&&dist(expected,flight.pos)<1&&minimum>2100;
 }))`));
});

test('all six two-gun rock platforms protect their own bases and retain combat damage and losses',()=>{
 const run=flight();
 const expected=[[17959,-20338],[16496,-21068],[19632,-21095],[15699,12222],[18732,12042],[18791,14369]];
 run("const all=()=>world.filter(e=>e.picket&&!e.dead);const guards=all();");
 assert.deepEqual(json(run,'guards.map(e=>e.pos)'),expected.map(mapped));
 assert.deepEqual(json(run,'guards.map(e=>e.faction)'),['Xenos','Xenos','Xenos','Liberty Rogues','Liberty Rogues','Liberty Rogues']);
 assert.ok(run(`guards.every((e,i)=>{
  const own=port(i<3?'Barrow Base':'Dawson Base'),other=port(i<3?'Dawson Base':'Barrow Base');
  const victim={pos:V.add(e.pos,[0,0,160]),vel:[0,0,0]};
  for(let j=0;j<40;j++)updateDefenseBattery(e,victim,.05);
  return dist(e.pos,own.pos)<2400&&dist(e.pos,other.pos)>32000&&defenseGunCount(e)===2
   &&Math.abs(e.maxHealth-1231.78864)<1e-8&&e.batteryReload.every(time=>time>0)
   &&bolts.some(b=>b.source===e.id);
 })`));
 run(`hurt(guards[0],80,0,'energy',false);hurt(guards[5],1e6,0,'energy',false);
  const hp=guards[0].health;save();startPilot('free');`);
 assert.ok(run("all().length===5&&all()[0].health===hp&&!all().some(e=>e.name===guards[5].name)"));
});

test('all three rock fields stream their barren stencils, dynamic fragments and physical exclusions',()=>{
 const run=flight();
 run(`const raw=(x,z)=>[x-18146,50,z+22391];
  const occupied=liveMining.map(site=>{flight.pos=site.pos.slice();updateEnvironment(.1);
   const rocks=world.filter(e=>(e.miningCell||e.miningDrifter)&&!e.dead);
   return [site.field,rocks.filter(e=>e.miningCell).length,rocks.filter(e=>e.miningDrifter).length,
    [...new Set(rocks.filter(e=>e.miningCell).map(e=>2*e.r))].sort((a,b)=>a-b).join(),
    rocks.every(e=>e.ore===0&&!site.excluded(e.pos,e.r))];
  });`);
 const fields=json(run,'occupied');
 assert.deepEqual(fields.map(r=>[r[0],r[3]]),[['Sitka Field','10,30'],['Kenai Field','10,30,60'],['Wrangell Field','10,30,60']]);
 assert.ok(fields.every(r=>r[1]>100&&r[2]>0&&r[2]<=10&&r[4]));
 assert.ok(run(`liveMining.every(site=>!site.yield)&&[
  [0,-16192,-26592],[0,-24844,-13855],[0,-11005,-17136],[1,17970,-21765],[2,17084,13618],[2,25722,16625]
 ].every(([i,x,z])=>liveMining[i].excluded(raw(x,z),0))`));
 assert.ok(run(`[40,-40].every((yaw,i)=>{
  const site=liveMining[i+1],basis=V.basis(yaw*Math.PI/180);
  return insideMining(site,V.add(site.pos,V.mul(basis[2],19000)))&&!insideMining(site,V.add(site.pos,V.mul(basis[0],16000)));
 })`));
});

test('Northwake’s solar and planetary heat boundaries leave the nearby orbital lane ends safe',()=>{
 const run=flight();
 run(`const body=port('Atka'),solar=[-18150,50,22378];
  const at=(center,d)=>environmentAt(V.add(center,[d,0,0]));
  const sunHot=at(solar,4999),planetHot=at(body.pos,2074);`);
 assert.equal(run('sunHot.stellarDamage'),10000);
 assert.equal(run('planetHot.stellarDamage'),2000000);
 assert.equal(run('radiationReading(planetHot).label'),'ATMOSPHERIC ENTRY');
 assert.ok(run("!at(solar,5001).stellarDamage&&!at(body.pos,2076).stellarDamage&&world.filter(e=>e.kind==='lane').every(e=>!environmentAt(e.pos).stellarDamage)"));
});

test('legacy flight positions, ongoing jobs and the former Atka landing stay on the prior chart',()=>{
 const {run}=game();
 run(`p.system='Hudson';p.port=null;p.loc={pos:[456,72,-210]};spawnLocal(true);
  const old=flight.pos.join()==='456,72,-210'&&!chartedOuterWrecks()&&!world.some(e=>e.picket);
  p.mission={source:'board',def:{system:'Hudson',steps:[{kind:'visit',target:'Dawson Base'}]},step:0};
  p.port='Dawson Base';spawnLocal(true);const contract=!chartedOuterWrecks();p.mission=null;
  p.port='Atka';spawnLocal(true);const docked=!chartedOuterWrecks()&&!laneRoutePort('Atka').uninhabited;
  p.port='Barrow Base';spawnLocal(true);const acquired=chartedOuterWrecks();p.port=null;enterFlight();
  flight.pos=[-38492,50,22318];save();startPilot('free');`);
 assert.ok(run("old&&contract&&docked&&acquired&&chartedOuterWrecks()&&flight.pos.join()==='-38492,50,22318'&&world.filter(e=>e.picket).length===6"));
});

test('Go To and NPC routes steer clear of Atka’s atmosphere on a grazing course',()=>{
 for(const side of [1,-1]){
  const run=flight();
  run(`const targetGate=port('gate:Hamburg'),body=port('Atka');
   // Construct a line to the actual gate with a 2,066 m closest approach.
   const toGate=V.unit(V.sub(targetGate.pos,body.pos)),ratio=2066/dist(targetGate.pos,body.pos);
   const radial=V.add(V.mul(toGate,ratio),V.mul([toGate[2],0,-toGate[0]],${side}*Math.sqrt(1-ratio*ratio)));
   const touch=V.add(body.pos,V.mul(radial,2066)),axis=V.unit(V.sub(targetGate.pos,touch));
   flight.pos=V.sub(touch,V.mul(axis,900));flight.vel=V.mul(axis,70);flight.speed=70;flight.throttle=1;
   flight.yaw=Math.atan2(axis[0],axis[2]);flight.direction=V.basis(flight.yaw);
   const npc={pos:flight.pos.slice(),r:8},turn=npcSceneryDetour(npc,targetGate,axis,dist(npc.pos,targetGate.pos));
   maneuver('goto',targetGate);let minDistance=Infinity;
   for(let i=0;i<160&&mode==='flight';i++){updateFlight(.08);minDistance=Math.min(minDistance,dist(flight.pos,body.pos))}
  `);
  assert.ok(run("npc.orbitalDetour&&turn&&mode==='flight'&&p.hull>0&&minDistance>2075"));
 }
});

test('the local chart uses the selected port operator and actual docking access independent of system authority',()=>{
 const run=flight();
 run("p.rep['Liberty Rogues']=60;p.rep.Xenos=-90;const indigo=port('Dawson Base')");
 assert.match(run("chartControl(indigo)"),/Port operator.*Liberty Rogues · \+60.*Docking.*Eligible/);
 assert.match(run("chartControl(port('Barrow Base'))"),/Xenos · -90.*Refused/);
 assert.match(run("chartControl(world.find(e=>e.kind==='gate'))"),/System authority.*Xenos/);
 run("p.rep['Liberty Rogues']=-65");
 assert.match(run('chartControl(indigo)'),/Refused/);
 run("arrive('Galileo');p.ship=U.ships.findIndex(s=>s.mooring==='large');p.rep['Liberty Rogues']=60");
 assert.match(run("chartControl(port('Padua Base'))"),/\+60.*No large mooring/);
});
