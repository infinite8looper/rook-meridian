import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('Kepler');p.rep.Xenos=0;renderer.card=()=>{};mountViewer=()=>{counter.view=null};
 const anchor=()=>laneRoutePort('Nome Base'),berth=(slot,craft=flight)=>cobaltDockFrame(anchor(),slot,craft);
 const reload=()=>{save();startPilot('free')},pick=size=>{p.ship=U.ships.findIndex(h=>h.mooring===size)};
 const request=slot=>{flight.pos=berth(slot).exit.slice();flight.vel=[0,0,0];focusId=anchor().id;keyFlight('F3',{})};
 const advance=t=>{const s=flight.sequence;s.t=t;worldClock+=t;approachPose(s,t/s.duration)};
 const state=()=>JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll,flight.sequence?.t,p.cobaltBay]);`);
 return run;
}

test('FragC approach fixes, aperture directions and the two moving pressure doors agree with the dock target',()=>{
 const run=visit();
 const lengths=JSON.parse(run('JSON.stringify([0,1,2].map(i=>{const b=berth(i,null);return [dist(b.mount,b.entry),dist(b.mount,b.exit),b.trigger]}))'));
 for(const [i,[a,b,radius]] of lengths.entries()){
  assert.ok(Math.abs(a-[58.06,58.06,250.24][i])<.01);
  assert.ok(Math.abs(b-[91.12,91.12,300.95][i])<.01);
  assert.equal(radius,i===2?5:2.5);
 }
 assert.ok(run('Math.abs(Math.acos(V.dot(berth(0).axis,berth(1).axis))*180/Math.PI-119.71)<.01'));
 run(`const trace=i=>{const b=berth(i,null);return berthSurface(anchor(),b.entry,V.unit(V.sub(b.mount,b.entry)),dist(b.entry,b.mount))};
 const doors=()=>{const points=[];visitCobaltDocks(anchor(),{mesh(name,model,pos){if(name==='Cobalt lift door')points.push(pos)}});return points};
 const shut=doors();reserveShutters(anchor(),8,0);worldClock+=10/3;`);
 assert.ok(run('!trace(0)&&!!trace(1)&&trace(2).distance>250&&shutterOpening(anchor(),2)===1'));
 assert.ok(run('const moved=doors();Math.abs(dist(moved[0],shut[0])-43.69029)<1e-6&&dist(moved[2],shut[2])===0'));
 assert.ok(run('reserveShutters(anchor(),8,1);worldClock+=10/3;!trace(1)'));
 assert.ok(run(`U.ships.every((h,index)=>{if(h.mooring!=='medium')return true;p.ship=index;
  const b=berth(2),socket=freightSocket(h),facing=[V.mul(b.basis[0],-1),b.basis[1],V.mul(b.axis,-1)];
  return dist(mountToWorld([socket.seat[0],socket.seat[1],socket.reach],b.inside,facing,1),b.mount)<1e-7})`));
});

for(const slot of [0,1,2])test('normal clearance, station and departure resume at Cobalt '+('ABC'[slot]),()=>{
 const run=visit();
 if(slot===2)run("pick('medium')");
 assert.ok(run(`request(${slot});mode==='approach'&&p.cobaltBay===${slot}&&flight.sequence.berthRoute.frame.slot===${slot}`));
 assert.ok(run('const r=flight.sequence.berthRoute;dist(dockingRoutePose(r,r.brake+r.hold+r.arcTime+r.final.duration).pos,r.frame.entry)<1e-7'));
 assert.ok(run('advance(flight.sequence.berthRoute.duration*.72);const inbound=state();reload();state()===inbound'));
 assert.ok(run("finishApproach();reload();mode==='station'&&p.port==='Nome Base'"));
 assert.ok(run(`portVistaPlan('Kepler',anchor()).berthNumber===${slot}+1`));
 assert.ok(run(`launch();flight.sequence.kind==='launch'&&Boolean(flight.sequence.mooring)===${slot===2}`));
 assert.ok(run('advance(flight.sequence.duration*.45);const outbound=state();reload();state()===outbound'));
 assert.ok(run(`finishApproach();mode==='flight'&&!p.port&&dist(flight.pos,berth(${slot}).exit)<.01`));
});

test('two fighter approaches run at once and an earlier arrival keeps its ticket across a regional visitor reload',()=>{
 const run=visit();
 run(`const visitor=()=>world.find(e=>e.regionalSlot===1),named=()=>world.find(e=>e.asterCobalt);
 const guest=visitor();guest.pos=berth(0).exit;guest.vel=[0,0,0];startNpcPortVisit(guest,anchor());
 const hawk=createAsterXeno('cobalt-trader',0,74,berth(1).exit);hawk.cobaltGood='Food Rations';startNpcPortVisit(hawk,anchor());
 p.asterTraffic={wait:15,next:75};request(0);`);
 assert.ok(run("visitor().harborBay===0&&named().harborBay===1&&mode==='flight'&&flight.portRequest?.kind==='dock'"));
 assert.ok(run(`updateNpcPort(visitor(),.27);const position=visitor().pos.slice(),ticket=flight.portRequest.ticket;reload();
  flight.portRequest.ticket===ticket&&dist(position,visitor().pos)===0&&visitor().npcPort.age===.27&&named().npcPort.phase==='approach'`));
 assert.ok(run('updateNpcPort(visitor(),visitor().npcPort.duration);!portCorridorBusy(anchor())&&named().npcPort.phase==="approach"'));
 assert.ok(run('updateFlight(.05);mode==="approach"&&p.cobaltBay===0'));
});

test('external medium traffic holds the physical moor until it backs clear and a large ship receives no clearance',()=>{
 const run=visit();
 run(`pick('medium');const transport=()=>world.find(e=>e.asterTrade==='transport');
 const e=createAsterTrader(0,'transport',0,27,false,false,berth(2).exit);p.asterTraffic={wait:15,next:28};
 e.pos=berth(2,e).exit;e.vel=[0,0,0];startNpcPortVisit(e,anchor());updateNpcPort(e,e.npcPort.berthRoute.duration+freightLatchTime/2);`);
 assert.ok(run('e.npcPort.phase==="approach"&&Math.abs(cobaltJawClosure(anchor())-.5)<1e-6'));
 assert.ok(run('updateNpcPort(e,1);!e.docked&&e.npcPort.phase==="docked"&&cobaltJawClosure(anchor())===1'));
 assert.ok(run('request(2);mode==="flight"&&flight.portRequest?.kind==="dock"'));
 assert.ok(run('const pose=e.pos.slice(),ticket=flight.portRequest.ticket;reload();dist(transport().pos,pose)===0&&flight.portRequest.ticket===ticket&&portCorridorBusy(anchor())'));
 assert.ok(run('updateNpcPort(transport(),6);transport().npcPort.phase==="launch"&&portCorridorBusy(anchor())'));
 assert.ok(run('updateNpcPort(transport(),.5);cobaltJawClosure(anchor())>0&&cobaltJawClosure(anchor())<1'));
 assert.ok(run('updateNpcPort(transport(),10);!portCorridorBusy(anchor())'));
 assert.ok(run('updateFlight(.05);mode==="approach"&&flight.sequence.mooring'));
 const large=visit();assert.ok(large("pick('large');request(0);!dockingAllowed(anchor())&&!flight.sequence&&!flight.portRequest"));
});

test('older current-visit saves finish their single-berth visit before adopting the three original sockets on return',()=>{
 const run=visit();
 assert.ok(run(`delete p.cobaltDockLayout;anchor().cobaltDocks=false;const old=berthFrame(anchor()).inside.slice();
  reload();!anchor().cobaltDocks&&dist(berthFrame(anchor()).inside,old)===0`));
 assert.ok(run("arrive('Colorado');arrive('Kepler');anchor().cobaltDocks&&dist(berthFrame(anchor()).inside,old)>30"));
});
