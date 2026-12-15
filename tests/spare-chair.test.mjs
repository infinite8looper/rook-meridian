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
