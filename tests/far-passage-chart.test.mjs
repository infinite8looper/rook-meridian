import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('both shipping lanes connect the surveyed Far Passage gates to the existing freeport berth',()=>{
 const {run}=game();
 run(`p.system='Bering';p.port=null;spawnLocal();enterFlight();
  const port=name=>laneRoutePort(name);
  const lanes=world.filter(e=>e.laneForward);
  const fixes=lanes.map(e=>e.gridRings.map(id=>getE(id).pos));
  const clear=lanes.every(e=>e.gridRings.every(id=>world.filter(o=>['planet','station'].includes(o.kind)).every(o=>dist(getE(id).pos,o.pos)>o.r+getE(id).r)));
  const fly=(e)=>{flight.pos=e.pos.slice();transitStart(e);const end=transit.end.slice();
   for(let i=0;transit&&i<6000;i++)updateTransit(.05);
   return !transit&&dist(flight.pos,end)<1};
  const rides=lanes.every(e=>fly(e)&&fly(getE(e.mate)));`);
 assert.deepEqual(JSON.parse(run("JSON.stringify(port('Freeport 2').pos)")),[-174,50,620]);
 assert.equal(run("port('Freeport 2').yaw"),Math.PI/2);
 assert.deepEqual(JSON.parse(run("JSON.stringify(port('Pacifica Base').pos)")),[-42788,50,7023]);
 assert.deepEqual(JSON.parse(run('JSON.stringify(fixes.map(r=>[r.length,r[0],r.at(-1)]))')),[
  [6,[-16521,50,35585],[-817,50,1532]],[7,[-24403,50,-38450],[-916,50,-66]]
 ]);
 assert.ok(run('clear&&rides'));
});

test('miners defend their own berth and the elevated wreck has two recoverable particle guns',()=>{
 const {run}=game();
 run(`p.system='Bering';p.port=null;spawnLocal();enterFlight();
  const watches=world.filter(e=>e.picket);
  const wreck=world.find(e=>e.outerWreck),loot=dawnManifest(wreck);
  const station=laneRoutePort('Pacifica Base');
  const fits=watches.every(e=>e.faction==='Unioners'&&defenseGunCount(e)===2&&Math.abs(e.maxHealth-1231.78864)<1e-8);
  const offsets=watches.map(e=>V.sub(e.pos,station.pos));`);
 assert.ok(run('fits'));assert.deepEqual(JSON.parse(run('JSON.stringify(offsets)')),[[1686,0,1266],[19,0,-2649]]);
 assert.deepEqual(JSON.parse(run('JSON.stringify(wreck.pos)')),[-42719,1050,26244]);
 assert.equal(run('Models.names[wreck.model]'),'Hawk');
 assert.equal(run("loot.length===1&&loot[0].count===2&&U.guns[loot[0].index].registry==='Adv. Tarantula'"),true);
});

test('existing pilots keep their old flight position and contract layout until the next eligible visit',()=>{
 const {run}=game();
 run(`p.system='Bering';p.port=null;p.loc={pos:[320,45,123]};spawnLocal(true);
  const legacy=flight.pos.join()==='320,45,123'&&!world.some(e=>e.outerWreck||e.picket);
  p.mission={source:'board',def:{system:'Bering',steps:[{kind:'visit',target:'Pacifica Base'}]},step:0};spawnLocal();const active=!chartedOuterWrecks();
  p.mission=null;p.port='Freeport 2';spawnLocal(true);const discovered=chartedOuterWrecks();
  p.port=null;flight.pos=[-42600,1050,26244];save();startPilot('free');`);
 assert.ok(run('legacy&&active&&discovered'));
 assert.equal(run('world.filter(e=>e.outerWreck).length'),1);
 assert.equal(run('world.filter(e=>e.picket).length'),2);
 assert.deepEqual(JSON.parse(run('JSON.stringify(flight.pos)')),[-42600,1050,26244]);
});

test('a trader can fly the direct cross-system order around the primary and reach the miners’ approach',()=>{
 const {run}=game();run(`p.system='Bering';p.port=null;spawnLocal();enterFlight();
  const star=frontierPrimary(),from=laneRoutePort('Freeport 2'),to=laneRoutePort('Pacifica Base');
  const heat=d=>environmentAt(V.add(star.lethalCenter,[d,0,0])).stellarDamage||0;
  const start=V.add(from.pos,[0,180,0]),axis=V.unit(V.sub(to.pos,start));
  const direct=raySphere(start,axis,star.lethalCenter,star.lethalRadius);
  const merchant={pos:start.slice(),r:8};
  let npcClearance=Infinity;for(let i=0;i<6000&&dist(merchant.pos,to.pos)>400;i++){
   const offset=V.sub(to.pos,merchant.pos),direction=V.unit(offset);
   const course=npcSceneryDetour(merchant,to,direction,V.len(offset))||direction;
   merchant.pos=V.add(merchant.pos,V.mul(course,12));npcClearance=Math.min(npcClearance,dist(merchant.pos,star.lethalCenter));
  }
  flight.pos=start;spawnClock=1e8;maneuver('goto',to);let minRange=Infinity;
  for(let i=0;i<12000&&flight.auto&&mode==='flight';i++){
   updateFlight(.05);minRange=Math.min(minRange,dist(flight.pos,star.lethalCenter));
  }
  const arrival=dist(flight.pos,to.pos);`);
 assert.equal(run('star.radius'),1000);
 assert.deepEqual(JSON.parse(run('JSON.stringify(star.lethalCenter)')),[-21388,50,-195]);
 assert.equal(run('heat(5999)'),100);assert.equal(run('heat(6001)'),0);
 assert.ok(run('direct!==null&&npcClearance>6000&&dist(merchant.pos,to.pos)<400'));
 assert.ok(run('minRange>6000&&arrival<500'),run('JSON.stringify({minRange,arrival,mode})'));
});
