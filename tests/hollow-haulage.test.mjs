import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function shift(start=true){
 const {run}=game();
 run(`
 mountViewer=renderPortVista=renderWorld=overlayFlight=resizeOverlay=()=>{};
 Math.random=seeded('channel');arrive('Tau-29');
 flight.pos=[0,600,24000];flight.vel=[0,0,0];
 const boats=()=>world.filter(e=>!e.dead&&e.cedarHaul?.hollow);
 const boat=n=>boats().find(e=>e.cedarHaul.hollow===n);
 const rig=n=>world.find(e=>e.hollowRig===n);
 function advance(hulls,steps,until,dt=.1){
  for(let i=0;i<steps;i++){
   worldClock+=dt;
   for(const e of hulls)flySaffronPatrol(e,dt);
   if(until())return true;
  }
  return false;
 }
 const restore=()=>{save();startPilot(p.slot)};
 `);
 if(start)run('startHollowHaulage()');
 return code=>run(code,120000);
}
test('Brass Hollow has spanning condenser banks, an open approach and a matching notebook hull',()=>{
 const run=shift(false);
 run(`
 const receiver=laneRoutePort('Nago Station'),works=Models.station(receiver.model);
 const frame=berthFrame(receiver),axes=V.basis(receiver.yaw,receiver.pitch,receiver.roll);
 const line=(x,y)=>berthSurface(receiver,mountToWorld([x,y,-300],receiver.pos,axes,1),axes[2],500);
 const bookKey=JSON.stringify(['station',[p.system,receiver.name]]);
 recordObservation('station',[p.system,receiver.name],receiver.name,'Old report',{model:0});
 observeContact(receiver,'Landing clearance');
 const bookView=notebookModel(p.notebook[bookKey],renderer);
 let maxRadius=0;
 for(let i=0;i<works.p.length;i+=3)maxRadius=Math.max(maxRadius,Math.hypot(...works.p.slice(i,i+3))*receiver.scale);
 `);
 assert.ok(run('bookView.mesh===works&&maxRadius>100&&maxRadius<=frame.body'));
 assert.ok(run('[-1,1].every(sign=>[.73,1.09,1.45].every(x=>line(sign*x*receiver.scale,.76*receiver.scale)))'));
 assert.ok(run('!line(95,78)&&line(0,0).distance>300-frame.mouthRadius+20'));
});

test('an older airborne pilot keeps the original berth until a fresh visit',()=>{
 const run=shift(false);
 run(`p.hollowSurvey=1;spawnLocal(true);
 const terminal=()=>laneRoutePort('Nago Station');
 const oldMouth=berthFrame(terminal()).mouth;
 flight.pos=berthFrame(terminal()).exit;restore();`);
 assert.ok(run('terminal().model===0&&p.hollowSurvey===1&&dist(oldMouth,berthFrame(terminal()).mouth)<.01'));
 run(`arrive('Kyushu');arrive('Tau-29');restore()`);
 assert.ok(run('terminal().model===6&&p.hollowSurvey===2&&dist(oldMouth,berthFrame(terminal()).mouth)>70'));
});

test('all five shuttles complete both loads clear of the other ships, lights, tanks and excavators',()=>{
 const run=shift();
 run(`const ships=boats(),calls=new Set(),obstacles=world.filter(e=>e.channelLamp||e.veilPart||e.kind==='rock'||e.hollowRig);
 let gap=Infinity,pairSeen='';
 function compare(e,q){
  const d=dist(e.pos,q.pos)-e.r-q.r;
  if(d<gap){gap=d;pairSeen=e.name+' / '+q.name}
 }
 advance(ships,2300,()=>{
  for(const e of ships){
   if(e.docked)continue;
   const s=hollowService(e);
   if(e.npcPort?.phase==='approach'){
    const to=getE(e.npcPort.port);
    if(to.name===s.receiver&&e.cargo[s.site.product]===s.load)calls.add(e.name+' home');
    if(to.name===s.site.name&&e.cargo[s.supply]===s.quantity)calls.add(e.name+' supply');
   }
   for(const q of ships)if(q!==e&&!q.docked)compare(e,q);
   for(const q of obstacles)if(q.id!==e.npcPort?.port)compare(e,q);
  }
  return calls.size===10;
 })`);
 assert.equal(run('calls.size'),10,run('Array.from(calls).join()'));
 assert.ok(run('gap>0'),run('pairSeen+" "+gap'));
 assert.equal(run('p.asterWaybills?.length||0'),0);
});
for(const [name,slot,title] of [['Nago Station',2,'The tank run'],['Shinkaku Station',5,'First draw']]){
 test(name+' gallery sees a continuous release from beside the rail',()=>{
  const run=shift();
  assert.ok(run(`dockAt(laneRoutePort('${name}'));ui.innerHTML.includes('${title}')`));
  run(`const cam=dockVista.camera,e=boat(${slot});
  let gap=Infinity,visible=0,maxLeap=0,prev=e.pos;
  for(let i=0;i<16*60;i++){
   updatePortVista(1/60,true);
   if(!e.docked){
    const rel=V.sub(e.pos,cam.eye),z=V.dot(rel,cam.basis[2]);
    gap=Math.min(gap,V.len(rel)-e.r);
    if(z>0&&Math.abs(V.dot(rel,cam.basis[0]))<z)visible++;
    maxLeap=Math.max(maxLeap,dist(prev,e.pos));
   }
   prev=e.pos.slice();
  }`);
  assert.ok(run('gap>40&&visible>30&&maxLeap<2'),run('JSON.stringify({gap,visible,maxLeap})'));
 });
}
test('two signatures stay with the same hull across a coupling restore and return scan',()=>{
 const run=shift();
 run(`const five=()=>boat(5);
 function scan(){
  flight.pos=V.add(five().pos,[0,800,0]);
  doAction('log');doAction('hollowscan:'+five().id);doAction('back');
  flight.pos=[0,600,24000];
 }
 advance([five()],200,()=>!five().npcPort);scan();`);
 assert.equal(run("five().scanReport.cargo['Terraforming Gases']"),24);
 assert.ok(run(`advance([five()],1000,()=>five().npcPort?.phase==='approach'&&five().npcPort.age>1);
 const before=five().pos.slice();restore();
 dist(before,five().pos)<.01&&five().npcPort.phase==='approach'`));
 assert.ok(run(`advance([five()],800,()=>!five().npcPort);
 !five().scanReport&&five().cargo.Water===120&&p.asterWaybills.length===1`));
 assert.ok(run(`scan();flight.pos=V.add(five().pos,[0,800,0]);asterFreightFixes('Little Rain').size===1`));
 assert.ok(run(`flight.pos=[0,600,24000];advance([five()],1100,()=>five().docked);restore();
 const entry=p.notebook[p.asterWaybills[0].registration];
 entry.waybills.length===2&&entry.waybills[0].lines[0].received===120&&entry.waybills[1].lines[0].received===24&&
 observationNote(entry).includes('broad beans')&&observationNote(entry).includes('school greenhouse')`));
 assert.ok(run(`dockAt(laneRoutePort('Shinkaku Station'));ui.innerHTML.includes('Little Rain · Both legs signed')`));
});
test('a moving carrier begins braking on the frame the controller takes over, even when held',()=>{
 const run=shift();
 run(`const ship5=boat(5),rail=rig(5);
 const dt5=1/60;
 advance([ship5],800,()=>ship5.cedarHaul.final&&!ship5.npcPort);
 const fix5=berthFrame(rail,ship5).exit;
 advance([ship5],800,()=>dist(fix5,ship5.pos)<235,dt5);
 const prior5=ship5.pos.slice(),speed5=V.len(ship5.vel);
 save();
 flySaffronPatrol(ship5,dt5);`);
 assert.ok(run(`speed5>30&&ship5.npcPort.phase==='approach'&&ship5.npcPort.age===dt5&&
 dist(prior5,ship5.pos)>speed5*dt5*.9`));
 assert.ok(run(`startPilot(p.slot);
 const waiting5=boat(5);
 p.ship=U.ships.findIndex(h=>h.mooring==='medium');p.port=rig(5).name;
 flySaffronPatrol(waiting5,dt5);
 waiting5.npcPort.phase==='queue'&&dist(prior5,waiting5.pos)>speed5*dt5*.9`));
});
test('the upper rail camera clears the departing hull and an occupied lower rail gets priority',()=>{
 const run=shift();
 assert.ok(run(`p.ship=U.ships.findIndex(h=>h.mooring==='large');dockAt(rig(6));doAction('dock:skidWindow');
 ui.innerHTML.includes('Loading rail')&&!portCorridorBusy(rig(6))`));
 assert.ok(run(`const eye=berylRailCamera(rig(6)).eye;
 let gap=Infinity;
 for(let i=0;i<840;i++){updatePortDeparture(.05);gap=Math.min(gap,dist(boat(6).pos,eye)-boat(6).r)}
 !boat(6).npcPort&&gap>200`));
 assert.ok(run(`p.ship=U.ships.findIndex(h=>h.mooring==='medium');portCorridorBusy(rig(6),boat(6))`));
});
test('no new ships during story missions, on a visible rig or in place of a lost crew',()=>{
 const run=shift(false);
 assert.equal(run(`p.mission={source:'story'};startHollowHaulage();boats().length`),0);
 assert.ok(run(`p.mission=null;flight.pos=rig(6).pos.slice();startHollowHaulage();
 boats().length===5&&boat(6).docked&&boat(6).npcPort.port===laneRoutePort('Shinkaku Station').id`));
 assert.ok(run(`boat(4).dead=true;restore();startHollowHaulage();boats().length===4&&!boat(4)`));
});
