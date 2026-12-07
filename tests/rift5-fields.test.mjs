import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fly(){const {run}=game();run("arrive('Omega-5');");return run}
test('Silent Front preserves the rotated minefield, its central clearing and the ice clearings at all five passages',()=>{
 const run=fly();
 assert.ok(run("chartedRift5()&&world.filter(e=>e.outerWreck).length===27&&!world.some(e=>e.kind==='planet')&&!world.some(e=>e.name==='Abandoned mine')"));
 assert.ok(run(`const [ice,mines]=rift5Fields;
  const longs=rift5MineAxes[0],near=V.add(mines.pos,V.mul(longs,15999)),outside=V.add(mines.pos,V.mul(longs,16001));
  const labels=local=>environmentAt(rift5Point(local)).labels;
  rift5InMineBoundary(near)&&!rift5InMineBoundary(outside)&&mines.contains(near)&&ice.contains(outside)&&
  !ice.contains(near)&&!mines.contains(rift5Clearing)&&!ice.contains(rift5Clearing)&&
  !labels(rift5Clearing).some(s=>s.includes('Silent Front'))&&labels(near).some(s=>s.includes('minefield'))`));
 assert.ok(run('rift5IcePockets.every(pocket=>!ice.contains(pocket.slice(0,3)))'));
 assert.ok(run('ice.contains([88000,0,0])&&!ice.contains([91000,0,0])'));
});

test('the mine cubes alternate three live spikes with four ice rocks and apply the stronger source blast',()=>{
 const run=fly();
 run(`flight.pos=rift5Point(V.add(rift5MineCenter,V.mul(rift5MineAxes[0],12500)));populateRiftMineCells([flight]);riftMobileRocks(0);
  const row=[...flight.riftCells.values()].find(rows=>rows.some(e=>e.riftSpike));
  const mine=row[1],origin=mine.pos.slice();flight.pos=V.add(origin,[0,70,0]);p.hull=100000;
  const events=[];const send=distributeAreaBlast;
  distributeAreaBlast=(event,...rest)=>{if(event.shot.source===mine.id)events.push([event.hull,event.radius,dist(event.center,origin)]);return send(event,...rest)};
  updateRift41Minefields(.01);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(row.map(e=>e.riftSpike?0:e.r*2))')),[90,0,60,90,0,0,60]);
 assert.deepEqual(JSON.parse(run('JSON.stringify(events[0])')),[3500,200,0]);
 assert.ok(run("mine.damageId.startsWith('rock/Omega-5/')&&mine.nextPulse>simTime&&flight.riftDust.every(piece=>V.len(piece.vel)<=.2)"));
 run("save();startPilot('free');updateRift41Minefields(.01);");
 assert.ok(run("const saved=[...flight.riftMines].find(e=>e.riftSpike===mine.riftSpike);saved&&saved.nextPulse>simTime&&saved.inside.includes('pilot')"));
 run("flight.pos=rift5Point([35000,0,27000]);populateRiftMineCells([flight]);riftMobileRocks(0);");
 assert.ok(run('const iceRow=[...flight.riftCells.values()].find(list=>list.length);iceRow.every(e=>e.ice&&!e.riftSpike)&&iceRow.length===6&&flight.riftDust.length===10&&flight.riftDust.some(piece=>V.len(piece.vel)>1)'));
});

test('old pilots can leave their generated planet before the new survey retires it',()=>{
 const {run}=game();
 run("p=newPilot('free');p.system='Omega-5';p.port=sys().planet;p.outerWreckSurveys={'Omega-5':true};spawnLocal(true);");
 assert.ok(run("!chartedRift5()&&world.some(e=>e.name===p.port&&e.kind==='planet')"));
 run("arrive('Colorado');arrive('Omega-5');");
 assert.ok(run("chartedRift5()&&world.filter(e=>e.kind==='hole').length>=5&&!world.some(e=>e.kind==='planet')"));
});

test('Go To flies the mined south approach to Salt Rind without triggering a spike',()=>{
 const run=fly();
 run(`const wreck=world.find(e=>e.name==='Salt Rind');flight.pos=V.sub(wreck.pos,[0,0,1350]);
  flight.yaw=flight.pitch=flight.roll=0;flight.direction=V.basis();flight.vel=[0,0,0];flight.throttle=0;
  const initialShield=p.shield,initialHull=p.hull;let triggered=false;
  populateRiftMineCells([flight]);maneuver('goto',wreck);
  for(let i=0;i<480&&mode==='flight'&&flight.auto;i++){
   updateFlight(1/30);
   for(const mine of flight.riftMines)if(mine.inside?.includes('pilot'))triggered=true;
  }`);
 assert.ok(run("mode==='flight'&&!flight.auto&&dist(flight.pos,wreck.pos)<110"));
 assert.ok(run('!triggered&&p.shield===initialShield&&p.hull===initialHull'));
});
