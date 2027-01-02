import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function shift(){
 const {run}=game();
 run(`
 mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('shift');
 arrive('Tau-23');flight.pos=[-14310,190,22680];flight.vel=[0,0,0];
 const boat=n=>world.find(e=>e.cedarHaul?.beryl===n&&!e.dead);
 const rig=n=>world.find(e=>e.berylRig===n);
 const restore=()=>{save();startPilot(p.slot)};
 function advance(n,goal,dt=.05){
  for(let i=0;i<n;i++){
   worldClock+=dt;
   for(const e of [boat(1),boat(2)])flySaffronPatrol(e,dt);
   if(goal?.())return true;
  }
  return false;
 }
 startBerylHaulage();
 `);
 return s=>run(s,120000);
}
test('loaded ships pass each other clear of the unbuilt relay and work both return legs',()=>{
 const run=shift();
 run(`
 const solids=world.filter(e=>e.channelLamp||e.constructionFrame||e.verdantBattery);
 let separation=Infinity,clearance=Infinity,pass=Infinity;
 const loads=new Set();
 advance(5200,()=>{
  const a=boat(1),b=boat(2);
  if(!a.docked&&!b.docked){
   separation=Math.min(separation,dist(a.pos,b.pos)-a.r-b.r);
   if(a.cruise&&b.cruise)pass=Math.min(pass,dist(a.pos,b.pos));
  }
  for(const e of [a,b]){
   if(e.npcPort?.phase==='approach')loads.add(e.cedarHaul.beryl+'/'+JSON.stringify(e.cargo));
   for(const item of solids)clearance=Math.min(clearance,dist(e.pos,item.pos)-e.r-item.r);
  }
 });
 `);
 assert.ok(run('separation>70&&clearance>45&&pass<700'),run('JSON.stringify({separation,clearance,pass})'));
 assert.deepEqual(JSON.parse(run('JSON.stringify([...loads].sort())')),['1/{"Beryllium":128}','1/{"Water":64}','2/{"Beryllium":96}','2/{"Oxygen":48}']);
 assert.ok(run('boat(1).dead=true;restore();startBerylHaulage();!boat(1)&&!!boat(2)'));
});
test('a saved scan follows the same hull through coupling, unloading and a cold release',()=>{
 const run=shift();
 assert.ok(run(`advance(230,()=>!boat(1).npcPort);doAction('log');
 ui.innerHTML.includes('berylscan:'+boat(1).id)&&!ui.innerHTML.includes('64 × Water')`));
 assert.ok(run(`doAction('berylscan:'+boat(1).id);ui.innerHTML.includes('64 × Water')`));
 assert.ok(run(`doAction('contactwing:'+boat(1).id);restore();
 flight.auto===boat(1).id&&boat(1).scanReport.cargo.Water===64`));
 assert.ok(run(`manualFlight();advance(2500,()=>boat(1).npcPort?.phase==='approach')`));
 assert.ok(run(`advance(51);const where=boat(1).pos.slice();restore();
 dist(where,boat(1).pos)<.001&&advance(500,()=>boat(1).npcPort?.phase==='docked')`));
 assert.ok(run(`restore();const signed=p.asterWaybills[0];
 signed.port===rig(1).name&&signed.lines[0].received===64&&p.notebook[signed.registration].waybills.length===1`));
 assert.ok(run(`advance(710,()=>boat(1).npcPort?.phase==='launch');advance(45);restore();
 boat(1).cargo.Beryllium===128&&!boat(1).scanReport&&npcDrivePower(boat(1))===0`));
 assert.ok(run(`const eye=berylRailCamera(rig(1)).eye;let gap=Infinity,turn=0,yaw=boat(1).yaw;
 advance(1000,()=>{
  const e=boat(1);gap=Math.min(gap,dist(e.pos,eye)-e.r);
  turn=Math.max(turn,Math.abs(normAngle(e.yaw-yaw)));yaw=e.yaw;
  return !e.npcPort;
 },1/60);
 gap>150&&turn<.03&&!boat(1).npcPort&&p.asterWaybills.length===1`),run('JSON.stringify({gap,turn})'));
});
test('a pilot on the upper rail can watch an independent lower-rail release',()=>{
 const run=shift();
 assert.ok(run(`p.ship=U.ships.findIndex(c=>c.mooring==='large');
 dockAt(rig(2));doAction('dock:skidWindow');
 p.port===rig(2).name&&ui.innerHTML.includes('Loading rail')&&!portCorridorBusy(rig(2))`));
 assert.ok(run(`for(let i=0;i<610;i++)updatePortDeparture(.05);
 boat(2).npcPort.phase==='launch'&&npcDrivePower(boat(2))===0`));
 assert.ok(run(`for(let i=0;i<125;i++)updatePortDeparture(.05);
 !boat(2).npcPort&&!boat(2).docked&&boat(2).cargo.Beryllium===96`));
});

test('the receiving gallery shows the shift board and keeps the launch clear of its window',()=>{
 const run=shift();
 assert.ok(run(`const port=laneRoutePort(berylReceiver);dockAt(port);
 ui.innerHTML.includes('Read the shift board')`));
 assert.ok(run(`doAction('log');page==='log'&&ui.innerHTML.includes('Glass Finch')&&!ui.innerHTML.includes('berylscan:')`));
 run(`doAction('back');const cam=dockVista.camera;
 let closest=Infinity,seen=0,previous=boat(1).pos.slice(),jump=0;
 for(let i=0;i<16*60;i++){
  updatePortVista(1/60,true);
  const e=boat(1);
  if(!e.docked){
   const rel=V.sub(e.pos,cam.eye),z=V.dot(rel,cam.basis[2]);
   if(z>0&&Math.abs(V.dot(rel,cam.basis[0]))<z*1.22)seen++;
   closest=Math.min(closest,V.len(rel)-e.r);
   // The boat is gathering way into cruise by the end of the view. Compare
   // each step with her own speed.
   jump=Math.max(jump,dist(V.add(previous,V.mul(e.vel,1/60)),e.pos));
  }
  previous=e.pos.slice();
 }`);
 assert.ok(run('seen>30&&closest>25&&jump<.5'),run('JSON.stringify({seen,closest,jump})'));
});

test('new seam fragments leave the release arc free without removing the surrounding mining field',()=>{
 const run=shift();
 assert.ok(run(`const vessel=boat(2),fix=berthFrame(rig(2),vessel).exit;
 berylChipConflict(vessel,V.add(fix,[260,0,0]),1)&&!berylChipConflict(vessel,V.add(fix,[540,0,0]),1)`));
 assert.ok(run(`flight.pos=fix;updateFrontierMining(.05);
 const pieces=()=>world.filter(e=>!e.dead&&e.miningDrifter);
 !pieces().some(e=>dist(e.pos,fix)<300)`));
 assert.ok(run(`flight.pos=V.add(fix,[900,0,0]);updateFrontierMining(.05);
 pieces().some(e=>dist(e.pos,flight.pos)<130)`));
});

test('a stationary pilot beside the cutter has no sweep, even below the motion tolerance',()=>{
 const run=shift();
 assert.ok(run(`const hold=[9993,2,19708];flight.pos=hold.slice();flight.vel=[0,0,0];
 const works=rig(1);hasStrikeGeometry(works)&&hasFixedBerth(works)&&dist(hold,works.pos)<strikeRadius(works)+16`));
 run(`sweepFlightSolids(hold,hold,.05);sweepFlightSolids(hold,V.add(hold,[1e-8,0,0]),.05)`);
 assert.equal(run('dist(hold,flight.pos)'),0);
});
