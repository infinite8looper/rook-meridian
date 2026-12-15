import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sailing(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};arrive('Colorado');
 const origin=()=>laneRoutePort('Pueblo Station'),desk=()=>laneRoutePort('Fort Bush');
 const gate=()=>laneRoutePort('gate:New York'),wind=()=>chairShip();
 const reload=()=>{save();startPilot('free')},nextStage=()=>updateTransit(transit.duration-transit.age);
 const order=key=>doAction('chair:'+key),release=()=>{
  finishLaunch();for(let i=0;i<500&&wind().npcPort;i++)updateNpcPort(wind(),.05)
 };
 const jump=()=>{wind().pos=gate().pos.slice();flight.pos=V.add(gate().pos,[300,0,-400]);departAsterFreight(wind(),gate())};
 dockAt(origin());`);
 assert.ok(run("chairAvailable()&&ui.innerHTML.includes('chair:book')"));
 assert.ok(run("order('book');order('book');reload();p.chairRun.phase==='booked'"));
 return run;
}

test('Windfall uses the booked hold, survives both gate tunnels and signs while Rook waits inside',()=>{
 const run=sailing();
 assert.ok(run(`release();reload();const mark=p.chairRun.birth;
  wind().hullBirth===mark&&npcCargo(wind())['Gate/Lane Parts']===p.chairRun.count`));
 assert.ok(run(`flight.pos=V.add(wind().pos,[0,0,-150]);openPage('log');
  ui.innerHTML.includes('chair:scan')&&ui.innerHTML.includes('chair:join')`));
 assert.ok(run(`order('scan');order('join');reload();mode==='flight'&&getE(flight.auto)===wind()&&wind().scanReport.cargo['Gate/Lane Parts']===p.chairRun.count`));
 assert.ok(run(`jump();reload();getE(flight.auto)===gate()&&flight.autoMode==='dock'`));
 assert.ok(run("transitStart(gate());reload();transit.passagePhase==='launch'"));
 assert.ok(run("nextStage();reload();transit.passagePhase==='out'"));
 assert.ok(run("nextStage();reload();transit.passagePhase==='in'&&wind().hullBirth===mark"));
 assert.ok(run(`nextStage();reload();p.system==='New York'&&getE(flight.auto)===wind()&&
  world.filter(q=>q.chairRun&&!q.dead).length===1&&!p.asterDispatches?.some(t=>t.ship.chairRun)`));
 assert.ok(run(`manualFlight();wind().pos=berthFrame(desk(),wind()).exit;wind().vel=[0,0,0];
  dockAt(desk());reload();chairNote().includes('still inbound')&&!ui.innerHTML.includes('chair:slip')`));
 assert.ok(run(`for(let i=0;i<600&&wind();i++)updatePortDeparture(.05);
  !wind()&&p.chairRun.phase==='signed'&&ui.innerHTML.includes('chair:slip')`));
 assert.ok(run(`reload();const price=p.credits,units=p.chairRun.scan;
  order('window');order('slip'+(units-12));p.credits===price&&p.chairRun.wrong&&!p.chairRun.matched`));
 assert.ok(run(`order('slip'+units);reload();ui.innerHTML.includes('chair:window')`));
 assert.ok(run(`order('window');order('home');reload();p.credits===price+1000&&p.chairRun.choice==='window'&&!wind()`));
 assert.ok(run(`order('hand');p.chairRun.phase==='home'`));
 assert.ok(run(`arrive('Colorado');dockAt(origin());order('hand');ui.innerHTML.includes('stayed awake')`));
 assert.ok(run(`reload();p.chairRun.phase==='done'&&
  chairLog().includes('stayed awake')&&!chairDesk().includes('chair:book')`));
});

test('Unscanned shipment keeps its slip after a long delay but earns only base pay',()=>{
 const run=sailing();
 assert.ok(run(`release();jump();ageAsterDispatches(620);reload();p.asterDispatches.some(t=>t.ship.chairRun)`));
 assert.ok(run(`transitStart(gate());while(transit)nextStage();reload();
  p.chairRun.phase==='signed'&&!wind()&&p.chairRun.scan==null`));
 assert.ok(run(`dockAt(desk());const price=p.credits;order('slip'+p.chairRun.received);order('home');reload();
  p.credits===price+800&&chairLetter(p.chairRun).includes('green stripe')`));
});

test('An interrupted sailing can be rebooked without charging or rewarding Rook',()=>{
 const run=sailing();
 assert.ok(run(`release();const old=wind(),price=p.credits;old.dead=true;destroyShip(old,false);reload();
  !wind()&&p.chairRun.phase==='lost'`));
 assert.ok(run(`dockAt(origin());order('book');release();p.credits===price&&p.chairRun.phase==='flight'&&
  world.filter(e=>e.chairRun&&!e.dead).length===1`));
});

test('Miri’s directions select the right gate and change to the actual berth in Red Mesa',()=>{
 const run=sailing();
 assert.ok(run(`release();jump();chairTrace()==='New York'&&chairFix()===gate()`));
 assert.ok(run(`ageAsterDispatches(900);transitStart(gate());while(transit)nextStage();
  chairFix()===desk()&&p.chairRun.phase==='signed'`));
 assert.ok(run(`dockAt(desk());order('slip'+p.chairRun.received);order('window');
  residentRoom().aside({name:'Sgt. Alec Thane'}).includes('varnish')`));
 assert.ok(run(`finishLaunch();openPage('log');ui.innerHTML.includes('chair:locate')`));
 assert.ok(run(`order('locate');page==='map'&&getE(chart.selected)===laneRoutePort('gate:Colorado')`));
 assert.ok(run(`arrive('Colorado');chairFix()===origin()`));
 assert.ok(run(`dockAt(origin());order('hand');reload();residentRoom().aside({id:'iven'}).includes('photograph')`));
});

test('The same carrier waits through a save at another port and survives a long absence before departure',()=>{
 const run=sailing();
 assert.ok(run(`release();const mark=p.chairRun.birth;dockAt(laneRoutePort('Denver'));reload();
  wind().hullBirth===mark&&p.chairRun.phase==='flight'`));
 assert.ok(run(`finishLaunch();rememberAsterCall();ageAsterDispatches(1700);wind().dead=true;
  receiveAsterDispatches({previous:'Kepler',e:laneRoutePort('gate:Kepler')});
  chairTrace()==='New York'&&p.asterDispatches.filter(t=>t.ship.hullBirth===mark).length===1`));
});

function payroll(){
 const run=sailing();
 assert.ok(run(`const cash=p.credits;
  order('brief');lastPortTab==='dispatch'&&ui.innerHTML.includes('Friday’s pay')&&ui.innerHTML.includes('job:0')&&jobs()[0].chairPayroll`));
 assert.ok(run(`doAction('job:0');while(mode==='station'&&flight.portRequest)updatePortDeparture(.05);
  if(mode==='approach')finishApproach();reload();
  p.mission.def.chairPayroll&&p.mission.courier.variant===0&&p.mission.surveyedPassages&&
  !wind()&&p.chairRun.phase==='booked'&&chairNote().includes('loading tender')`));
 run(`const near=e=>{flight.pos=V.add(e.pos,[0,0,-50]);focusId=e.id};
  const collectSeal=()=>{near(obj());hail();updateCourier(1);near(obj());collect(true);updateSalvageTractor(1.1)}`);
 return run;
}

test('Friday’s pay leaves the ordinary jobs in place and waits for a released cargo unit',()=>{
 const run=sailing();
 assert.ok(run(`const held=p.chairRun,normal=()=>jobs().filter(j=>!j.chairPayroll).map(j=>j.title).join('/');
  const offered=normal();delete p.chairRun;const same=offered===normal();p.chairRun=held;
  p.cargo={grain:holdSize()};order('brief');doAction('job:0');
  same&&!p.mission&&p.chairRun.phase==='booked'&&contractRestriction(jobs()[0]).includes('cargo unit')`));
 assert.ok(run(`p.cargo={};p.fennClaim={inquiry:{tug:'Marigold'}};jobs()[0].brief.includes('Marigold')`));
});

test('A paid courier case and a signed shipment survive the same crossing and settle independently',()=>{
 const run=payroll();
 assert.ok(run(`collectSeal();reload();wind().docked&&courierLoad()===1&&p.chairRun.phase==='flight'&&chairFlightOrders()[1].includes('rendezvous')`));
 assert.ok(run(`openPage('log');order('meet');reload();getE(flight.auto).chairMark&&flight.autoMode==='goto'`));
 assert.ok(run(`for(let i=0;i<600&&wind().npcPort;i++)updateNpcPort(wind(),.05);
  near(wind());openPage('log');order('scan');order('join');reload();
  !world.some(e=>e.chairMark&&!e.dead)&&getE(flight.auto)===wind()&&wind().scanReport.cargo['Gate/Lane Parts']>0`));
 assert.ok(run(`jump();reload();getE(flight.auto)===gate()&&courierLoad()===1`));
 assert.ok(run(`transitStart(gate());while(transit){nextStage();reload()}
  p.system==='New York'&&wind()===getE(flight.auto)&&obj().courierRelay&&p.mission.step===1`));
 assert.ok(run(`manualFlight();openPage('log');order('plot');flight.localCourse.destination===obj().id`));
 assert.ok(run(`manualFlight();near(obj());scanTarget();reload();const code=p.mission.courier.counterfoil;
  code.startsWith('F-')&&obj()===desk()&&courierLoad()===1`));
 assert.ok(run(`wind().pos=berthFrame(desk(),wind()).exit;wind().vel=[0,0,0];dockAt(desk());
  for(let i=0;i<600&&wind();i++)updatePortDeparture(.05);
  reload();courierDeskReady()&&p.chairRun.phase==='signed'&&!wind()`));
 assert.ok(run(`doAction('dock:dispatch');doAction('courierdesk:call');doAction('courierdesk:F-0');
  p.credits===cash&&!p.chairRun.payroll&&p.mission.courier.called`));
 assert.ok(run(`const charges=chairCharges(p.mission.courier),valid=charges.filter(row=>row.code===code);
  const cancel=row=>doAction('courierdesk:cancel-'+row.time);
  cancel(charges.find(row=>row.code!==code));ui.innerHTML.includes('Different counterfoil')&&p.credits===cash`));
 assert.ok(run(`cancel(valid[0]);reload();p.mission.courier.dispute.includes('first weighing')&&!p.chairRun.payroll`));
 assert.ok(run(`doAction('dock:dispatch');cancel(valid[1]);cancel(valid[1]);reload();
  p.credits===cash+2650&&!p.mission&&courierLoad()===0&&p.chairRun.payroll.code===code`));
 assert.ok(run(`doAction('dock:concourse');order('slip'+p.chairRun.scan);order('home');reload();
  p.credits===cash+3650&&chairLetter(p.chairRun).includes(code)&&chairLetter(p.chairRun).includes('green stripe')`));
});

test('Breaking a courier seal before castoff leaves the unpaid booking at Verdant Reach',()=>{
 const run=payroll();
 assert.ok(run(`near(obj());hail();updateCourier(1);damageCourierPacket(obj(),100);reload();
  !p.mission&&!wind()&&p.credits===cash&&chairNote().includes('held your booking')`));
 assert.ok(run(`dockAt(origin());release();reload();!!wind()&&!p.chairRun.payroll`));
});

test('A separate courier assignment cannot leave a dispatched ship stranded on the far side',()=>{
 const run=sailing();
 assert.ok(run(`release();jump();dockAt(origin());let job;
  for(boardSeed=0;!job&&boardSeed<350;boardSeed++)job=jobs().find(d=>d.kind==='Courier'&&d.system==='New York'&&!contractRestriction(d));
  startMission('job',0,job);finishApproach();ageAsterDispatches(180);transitStart(gate());while(transit)nextStage();reload();
  p.mission.def.title===job.title&&p.chairRun.phase==='signed'&&!chairTrace()&&!wind()`));
 assert.ok(run("abandonContract();reload();!p.mission&&p.chairRun.phase==='signed'&&!p.chairRun.payroll"));
});

test('A pilot who beats Windfall to Juniper Reach can wait at Receiving through Continue',()=>{
 const run=sailing();
 assert.ok(run(`release();const mark=wind().hullBirth;flight.pos=V.add(wind().pos,[0,0,-150]);scanShip(wind());
  const count=wind().scanReport.cargo['Gate/Lane Parts'];
  transitStart(gate());while(transit)nextStage();reload();
  const call=p.asterCalls.find(c=>c.system==='Colorado'),until=call.chairDeparture-call.age;
  !wind()&&until>30&&until<200&&chairFix()===desk()&&chairNote().includes('flew ahead')`));
 assert.ok(run(`dockAt(desk());reload();ui.innerHTML.includes('expected gate clearance')`));
 assert.ok(run(`ageAsterDispatches(until+.1);reload();
  chairTrace()==='New York'&&p.asterDispatches[0].scheduled&&!wind()&&!ui.innerHTML.includes('chair:slip')`));
 assert.ok(run(`for(let i=0;i<240&&!wind();i++)updatePortDeparture(.05);
  reload();wind().hullBirth===mark&&!wind().backhaul&&!chairTrace()&&wind().scanReport.cargo['Gate/Lane Parts']===count`));
 assert.ok(run(`for(let i=0;i<3200&&wind();i++)updatePortDeparture(.05);
  !wind()&&p.chairRun.phase==='signed'&&p.chairRun.scan===count&&
  ui.innerHTML.includes('chair:slip'+count)&&p.asterWaybills.filter(b=>b.carrier.includes('Windfall')).length===1`));
});

test('Receiving holds the unscanned drum without pulling Rook out of the bar or issuing a scan receipt',()=>{
 const run=sailing();
 assert.ok(run(`release();const mark=wind().hullBirth;
  transitStart(gate());while(transit)nextStage();dockAt(desk());
  doAction('dock:market');lastPortTab==='market'&&!wind()`));
 assert.ok(run(`for(let i=0;i<4800&&!wind();i++)updatePortDeparture(.05);
  lastPortTab==='market'&&wind()?.hullBirth===mark`));
 assert.ok(run(`doAction('dock:bar');
  for(let i=0;i<3200&&wind();i++)updatePortDeparture(.05);
  lastPortTab==='bar'&&p.chairRun.phase==='signed'&&!ui.innerHTML.includes('chair:slip')`));
 assert.ok(run(`doAction('dock:concourse');const count=p.chairRun.received;
  ui.innerHTML.includes('chair:slip'+count)&&count>0`));
 assert.ok(run(`reload();!wind()&&p.chairRun.scan==null&&p.chairRun.received===count&&
  !p.asterWaybills?.some(b=>b.carrier.includes('Windfall'))&&ui.innerHTML.includes('chair:slip'+count)`));
});

test('Taking the gate back before the booked clearance cancels the timetable and resumes the same hull',()=>{
 const run=sailing();
 assert.ok(run(`release();const mark=wind().hullBirth;
  transitStart(gate());while(transit)nextStage();ageAsterDispatches(4);reload();
  transitStart(laneRoutePort('gate:Colorado'));while(transit)nextStage();reload();
  p.system==='Colorado'&&wind().hullBirth===mark&&!chairTrace()`));
 assert.ok(run(`ageAsterDispatches(700);!p.asterDispatches&&world.filter(q=>q.chairRun&&!q.dead).length===1`));
});

test('Booking first and accepting an unrelated commission still releases one Windfall',()=>{
 const run=sailing();
 assert.ok(run(`let j;
  for(boardSeed=0;!j&&boardSeed<350;boardSeed++)j=jobs().find(d=>!d.chairPayroll&&d.kind==='Courier'&&d.system==='New York'&&!contractRestriction(d));
  startMission('job',0,j);finishApproach();reload();
  !!wind()&&p.chairRun.phase==='flight'&&p.mission.def.title===j.title&&obj().courierRole==='loader'`));
 assert.ok(run(`const id=wind().hullBirth;abandonContract();reload();
  !p.mission&&wind().hullBirth===id&&world.filter(q=>q.chairRun&&!q.dead).length===1`));
});

test('Continuing a pre-fix pilot stranded at Juniper Reach settles the old dispatch once',()=>{
 const run=sailing();
 assert.ok(run(`release();flight.pos=V.add(wind().pos,[0,0,-100]);scanShip(wind());jump();
  const deferred=p.asterDispatches;delete p.asterDispatches;
  transitStart(gate());while(transit)nextStage();
  dockAt(desk());
  !!p.chairRun.birth`));
 // Reproduce the on-disk record directly so a new traffic tick cannot
 // resolve the dispatch before the load path is exercised.
 assert.ok(run(`save();const old=JSON.parse(localStorage.getItem(slotKey('free')));
  old.chairRun.phase='flight';old.asterDispatches=deferred;old.asterDispatches[0].age=700;
  delete old.asterCrossing;delete old.asterWaybills;
  localStorage.setItem(slotKey('free'),JSON.stringify(old));startPilot('free');
  !chairTrace()&&!wind()&&p.chairRun.phase==='signed'&&ui.innerHTML.includes('chair:slip')`));
 assert.ok(run("reload();p.asterWaybills.length===1&&p.chairRun.scan===p.chairRun.received"));
});
