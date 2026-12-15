import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(side='Tau-29'){
 const {run}=game();
 run(`mountViewer=renderWorld=overlayFlight=resizeOverlay=renderPortVista=()=>{};
 Math.random=seeded('channel');p.rep.Outcasts=20;arrive('${side}');
 const office=()=>laneRoutePort(ternStops[p.system].port),job=()=>p.ternPost,lead=ternShip;
 const act=doAction,restore=()=>{save();act('slot:'+p.slot)};
 const gate=()=>laneRoutePort('gate:'+ternStops[p.system].next);
 function sail(){
  act('launch');
  for(let i=0;i<500&&lead().npcPort;i++){
   if(mode==='station')updatePortDeparture(.1);
   else if(mode==='approach')approachFrame(.1);
   else if(mode==='flight'){worldClock+=.1;flyTern(lead(),.1)}
  }
 }
 function pass(follow=true){
  flight.pos=gate().pos.slice();
  if(!follow)manualFlight();
  departTern(lead(),gate());
  transitStart(gate());
  while(transit)updateTransit(transit.duration-transit.age);
 }
 function scan(){
  flight.pos=V.add(lead().pos,[0,200,0]);act('log');act('tern:scan');act('contactwing:'+lead().id);
 }
 function deliver(){
  const e=lead();
  e.docked=true;e.npcPort={phase:'docked',age:0,duration:6,port:office().id};
  receiveDriftWorker(e,office());
 }
 dockAt(office());`);
 return run;
}

for(const side of ['Tau-29','Tau-31'])test(side+' restores a booked carrier on the surveyed rail before launch',()=>{
 const run=setup(side);
 assert.ok(run("ui.innerHTML.includes('tern:book')"));
 run("act('tern:book');restore();updateNpcPort(lead(),90)");
 assert.ok(run("lead().npcPort.holdDocked&&lead().docked&&job().phase==='booked'"));
 assert.ok(run('dist(lead().npcPort.berthRoute.frame.inside,berthFrame(office(),lead()).inside)<.001'));
 run('sail()');
 assert.ok(run("job().phase==='outbound'&&!lead().npcPort&&dist(lead().pos,flight.pos)<600"));
});

test('one scanned freighter carries its damage and signatures across two gates and only pays at home',()=>{
 const run=setup();
 run("act('tern:book');sail();lead().health=71;scan();const id=JSON.stringify(scannedVesselId(lead()));pass()");
 assert.ok(run("lead().health===71&&lead().scanReport.cargo.Polymers===42&&flight.auto===lead().id"));
 assert.equal(run('JSON.stringify(scannedVesselId(lead()))'),run('id'));
 run("deliver();manualFlight()");
 assert.ok(run("job().phase==='loading'&&lead().npcPort.duration===28&&!lead().scanReport"));
 assert.match(run('ternLog()'),/EMPTY RETURNS/);
 run("lead().docked=false;lead().npcPort=null;loadDriftWorker(lead());scan();pass(false)");
 assert.ok(run("lead().cargo['Gate/Lane Parts']===38&&flight.auto!==lead().id"));
 run("deliver();dockAt(office());restore()");
 assert.equal(run("job().phase"),'filed');
 assert.equal(run("p.notebook[JSON.stringify(['vessel',JSON.parse(id)])].waybills.length"),2);
 assert.equal(run("const start=p.credits;act('tern:pay');restore();act('tern:pay');p.credits-start"),3600);
});

test('an unscanned load or an expired rendezvous closes the copy and permits a new booking',()=>{
 const run=setup();
 run("act('tern:book');sail();pass(false);deliver();dockAt(office())");
 assert.ok(run("job().phase==='lost'&&!lead()&&!job().receipts.length"));
 run("act('tern:reset');act('tern:book');sail();departTern(lead(),gate());checkTern(89)");
 assert.ok(run("job().phase==='gate'&&!job().crossing.follow"));
 run('checkTern(2);restore()');
 assert.ok(run("job().phase==='lost'&&!job().crossing"));
});

test('an active contract keeps the receiving office from taking a booking',()=>{
 const run=setup();
 assert.ok(run("p.mission={source:'board'};ternAction('book');!job()&&!lead()&&!ternDesk()"));
});
