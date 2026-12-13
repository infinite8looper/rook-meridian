import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function reach(decision='print'){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.rank=5;p.system='Colorado';p.port='Pueblo Station';
 p.fennClaim={sent:true,met:true,kept:true,decision:'${decision}',inquiry:{tug:'Moth',recorder:'East'}};
 p.visited.push(p.system);spawnLocal();stationPage('bar');
 const act=k=>doAction('fenn:'+k),family=()=>p.fennClaim.family;
 const reload=()=>{save();startPilot('classic')};
 const meet=()=>{act('bench');act('door');act('invite')};
 const launchRide=()=>{stationTransition=(kind,port,done)=>done();act('fly')};
 const fenn=()=>world.find(e=>e.fennPilot),ride=()=>p.mission?.fennRide;
 const tick=(seconds,close=true)=>{for(let i=0;i<seconds*20&&fenn();i++){
  if(close)flight.pos=V.add(fenn().pos,[0,140,0]);radio=null;flyFenn(fenn(),.05);
 }};
 const scan=()=>{focusId=fenn().id;scanTarget()};
 const balance=p.credits`);
 return run;
}
test('the conversation requires the returned slips and a visit to Nell, even with stale controls',()=>{
 const r=reach();
 r("stationPage('concourse');act('bench');stationPage('bar');act('invite');act('fly')");
 assert.ok(r('!family()&&!p.mission'));
 r("act('bench');act('house');act('fly')");
 assert.ok(r("family().seal&&!p.mission&&ui.innerHTML.includes('Mum put it')"));
 r("act('name');act('door');reload();stationPage('bar')");
 assert.ok(r("family().door&&family().name&&ui.innerHTML.includes('use my name')"));
 r("act('invite');p.mission={source:'job',def:{title:'other'}};act('fly')");
 assert.equal(r('p.mission.def.title'),'other');
});
for(const choice of ['appeal','print'])test('two scans, actual time in company and a signed return after '+choice,()=>{
 const r=reach(choice);
 r("meet();launchRide();tick(2)");
 assert.ok(r("mode==='flight'&&target()===fenn()&&!ride().cold&&inInspectionRange(fenn())"));
 r("radio=null;contactFromKade()");
 assert.ok(r('!p.willardInvited&&p.mission.def.fennFlight'));
 r("flight.pos=V.add(fenn().pos,[0,850,0]);scan();tick(2,false)");
 assert.ok(r('!ride().cold'));
 r("tick(1);scan();tick(10);scan();flight.pos=V.add(fenn().pos,[0,1500,0]);tick(30,false)");
 assert.ok(r('ride().paused&&!ride().sampled&&Math.abs(ride().seconds-10)<.01'));
 assert.equal(r('ride().ranges.length'),10);
 r('const prior=fenn().pos.slice();reload()');
 assert.ok(r("fenn()&&dist(prior,fenn().pos)<.1&&Math.abs(ride().seconds-10)<.01"));
 r('tick(17);scan();tick(4)');
 assert.ok(r("step().kind==='dock'&&!fenn()&&world.some(e=>e.name==='Merrit Fenn'&&!e.mission)&&p.credits===balance"));
 r("p.port='Pueblo Station';progressStage();reload();stationPage('bar')");
 assert.ok(r("family().home&&p.credits===balance+420&&fennLog().includes('24 s')"));
 assert.ok(r("family().ranges.length===24&&family().ranges.every(d=>d<=310)&&ui.innerHTML.includes('One mark per second')"));
 assert.match(r('ui.innerHTML'),choice==='print'?/bundle of the evening/:/under the glass/);
 r("act('fly')");
 assert.ok(r('!p.mission'));
 r("finishLaunch();radio=null;contactFromKade();reload()");
 assert.ok(r("p.willardInvited&&p.willardCourse&&obj().destination==='New York'&&family().ranges.length===24"));
 assert.equal(r('p.fennClaim.decision'),choice);
});
test('launch orders can be displayed before the berth releases the ship',()=>{
 const r=reach();
 r("meet();stationTransition=()=>{};act('fly')");
 assert.match(r('fennOrders()[1]'),/outside the lock/);
 assert.equal(r('fennStatus()'),undefined);
});
test('a lost pilot leaves no warm strip or payment',()=>{
 const r=reach();
 r("meet();launchRide();tick(1);scan();tick(8);destroyShip(fenn(),false)");
 assert.ok(r('!p.mission&&!family().home&&p.credits===balance'));
});
