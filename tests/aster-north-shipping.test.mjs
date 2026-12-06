import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function survey(){
 const {run}=game();
 run(`arrive('Kepler');flight.pos=asterNorthCenter.slice();spawnClock=1e6;
 const ships=()=>world.filter(e=>e.asterTrade&&!e.dead);
 const nearby=()=>world.filter(e=>isFlightVessel(e)&&dist(e.pos,flight.pos)<3000);
 const draw=(south,seq,dt=15)=>{const original=Math.random;Math.random=()=>seq.shift()??.4;
  try{return updateAsterTrade(dt,south)}finally{Math.random=original}};
 const advance=(group,dt)=>{for(const e of group)if(!e.dead&&!updateNpcLane(e,dt))flyAsterTrade(e,dt)};`);
 return run;
}
const json=(run,expr)=>JSON.parse(run('JSON.stringify('+expr+')'));

test('northern population uses its own 30,520 m box and saved clock, with open space at the freeport interchange',()=>{
 const run=survey();
 assert.ok(run(`const bx=[Math.cos(asterNorthYaw),0,-Math.sin(asterNorthYaw)],bz=[Math.sin(asterNorthYaw),0,Math.cos(asterNorthYaw)];
  [[bx,259.9,true],[bx,260.1,false],[[0,1,0],260,true],[[0,1,0],260.1,false],[bz,15259.9,true],[bz,15260.1,false]]
  .every(([axis,n,inside])=>insideAsterTrade(V.add(asterNorthCenter,V.mul(axis,n)),false)===inside)`));
 assert.ok(run("draw(false,[.99],6)&&p.asterTraffic.northWait===9&&p.asterTraffic.wait===15"));
 assert.ok(run("flight.pos=asterTradeCenter;draw(true,[.99],5)&&p.asterTraffic.wait===10&&!draw(false,[.1],20)&&p.asterTraffic.northWait===9"));
 assert.ok(run("flight.pos=V.mix(asterLaneEnd(true,false).pos,asterLaneEnd(false,false).pos,.5);!draw(true,[.1],9)&&!draw(false,[.1],9)"));
 assert.ok(run("save();startPilot('free');p.asterTraffic.wait===10&&p.asterTraffic.northWait===9"));
 assert.ok(run("flight.pos=asterNorthCenter;draw(false,[.35],9)&&!ships().length&&p.asterTraffic.northWait===15"));
 assert.ok(run("delete p.asterTraffic.northWait;save();startPilot('free');draw(false,[.1],1)&&p.asterTraffic.northWait===14&&p.asterTraffic.wait===10"));
});

test('the corporate and Zoner branches share one northern roll and retain the four original company weights',()=>{
 for(const [roll,fleetRoll,company] of [[.239999,.25999,'Kishiro Technologies'],[.01,.26,'Synth Foods'],[.01,.42,'Samura Industries'],[.01,.68,'Universal Shipping']]){
  const run=survey();
  run(`draw(false,[${roll},${fleetRoll},.1,.1,.9,.1]);`);
  assert.deepEqual(json(run,'ships().map(e=>[e.faction,e.asterTrade,e.asterLeg,!!e.npcLane])'),[[company,'transport','north',true]]);
 }
 for(const [roll,ships] of [[.24,1],[.349999,1],[.35,0]]){
  const run=survey();
  run(`draw(false,[${roll},.1,.9,.1,.9]);`);
  assert.equal(run("world.filter(e=>e.asterTrade&&e.faction==='Zoners').length"),ships);
 }
});

test('Zoner freighters scan as peaceful traders with the D8 and D7 guns, magazines, hulls and cargo',()=>{
 const run=survey();run("draw(false,[.24,.1,.1,.95,.1]);const [lead,guard,wing,tail]=ships();");
 assert.deepEqual(json(run,'ships().map(e=>[U.ships[e.hullIndex].registry,e.pilotLevel,e.maxHealth,e.maxShield])'),
  [['Dromedary',8,168,231],['Hawk',8,211,433],['Startracker',7,115,231],['Startracker',7,115,231]]);
 assert.deepEqual(json(run,'ships().map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry))'),
  [['Helios','Helios',...Array(5).fill('Helios Turret')],Array(3).fill('Fury 2'),['Helios 2','Helios 2','Fury'],['Helios 2','Helios 2','Fury']]);
 assert.deepEqual(json(run,'ships().map(e=>[U.secondaries[e.launcherIndex]?.registry??null,e.missileStock,e.disruptorStock,e.mineStock,e.cmStock])'),
  [['Javelin',20,0,20,20],['Slingshot',20,5,20,20],[null,0,0,0,20],[null,0,0,0,20]]);
 assert.ok(run("ships().every(e=>!isHostile(e)&&e.cruise&&!e.npcLane&&Math.abs(V.len(e.vel)-565)<1e-6)&&Object.keys(npcCargo(lead)).every(g=>asterFreightGoods[4].includes(g))"));
 assert.ok(run("scanShip(lead)&&lead.scanReport.role==='Freeport trader'&&lead.scanReport.weapons.length===7&&lead.scanReport.launchers.length===1"));
 assert.ok(run("asterZonerSeats.every((seat,i)=>dist(ships()[i+1].pos,mountToWorld(seat,lead.pos,V.basis(lead.yaw),1))<1e-8)"));
 assert.ok(run("flight.pos=V.add(tail.pos,[0,20,-40]);maneuver('formation',tail);flight.auto===lead.id&&JSON.stringify(asterPlayerSeat(lead))==='[0,-50,-105]'"));
});

test('northern and southern arrivals coexist, share nearby traffic density and keep separate group names and ownership through reload',()=>{
 const run=survey();
 run("const inner=asterLaneEnd(true,false),along=V.unit(V.sub(asterLaneEnd(true,true).pos,inner.pos));flight.pos=V.add(inner.pos,V.mul(along,5200));draw(true,[.1,.8,.1,.9,.2,.1]);const southern=ships();flight.pos=asterLaneEnd(false,false).pos;");
 assert.ok(run("for(let i=0;i<300&&southern.some(e=>e.asterLeg!=='cross');i++)advance(southern,.1);southern.length===2&&southern.every(e=>e.asterLeg==='cross')"));
 // Fill all but one berth in the local traffic budget with existing vessels.
 run("const traffic=nearby();for(let i=traffic.length;i<5;i++)add('traffic','Local traffic '+i,V.add(flight.pos,[0,300,i*90]),{r:8});");
 assert.ok(run("nearby().length===5&&draw(false,[.24,.9,.1,.9,.1])&&ships().length===2"));
 assert.ok(run("draw(false,[.24,.9,.9,.1,.9])&&ships().length===3"));
 assert.ok(run("const zoner=ships().find(e=>e.faction==='Zoners');zoner.missileStock=13;zoner.fittingHealth={t2:0};southern[0].health=73;const before=JSON.stringify(ships().map(e=>[e.name,e.pos,e.npcLane?.age]));save();startPilot('free');before===JSON.stringify(ships().map(e=>[e.name,e.pos,e.npcLane?.age]))"));
 assert.ok(run("const z=ships().find(e=>e.faction==='Zoners');z.missileStock===13&&z.fittingHealth.t2===0&&ships()[0].health===73&&new Set(ships().map(e=>e.asterSerial)).size===3"));
});

test('fresh northern flights reach both gate openings, and cruising Zoners reacquire a repaired lane',()=>{
 for(const [outbound,cross,gate] of [[.9,false,'gate:Shikoku'],[.1,true,'gate:Colorado']]){
  const run=survey();
  run(`draw(false,[.24,${outbound},.9,.1,.9]);const lead=ships()[0],phases=new Set();`);
  assert.ok(run("for(let i=0;i<1600&&!lead.dead;i++){phases.add(lead.asterLeg);advance([lead],.1)}lead.dead"));
  assert.equal(run("phases.has('cross')&&phases.has('south')"),cross);
  assert.ok(run(`dist(lead.pos,laneRoutePort('${gate}').pos)<22`));
 }
 const run=survey();
 assert.ok(run("const relay=getE(asterLaneEnd(false,true).gridRings[2]);damageLane(relay,200);draw(false,[.1,.2,.1,.1,.9,.1])&&!ships().length"));
 assert.ok(run("draw(false,[.24,.9,.9,.1,.9]);const z=ships()[0];z.asterTrade==='freighter'&&z.cruise&&!z.npcLane"));
 assert.ok(run("advance([z],.2);save();startPilot('free');const passenger=ships()[0],ring=getE(asterLaneEnd(false,true).gridRings[2]);laneOffline(ring)&&passenger.cruise"));
 assert.ok(run("simTime=ring.disabledUntil+.01;updateLaneRepairs();for(let i=0;i<700&&!passenger.npcLane;i++)flyAsterTrade(passenger,.1);!!passenger.npcLane&&getE(passenger.npcLane.exit)===asterLaneEnd(false,true)"));
});
