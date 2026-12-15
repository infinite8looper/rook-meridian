import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function silver(){
 const {run}=game();
 run(`Math.random=seeded('The last whistle');mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Leeds');dockAt(laneRoutePort('Glasgow Outpost'));
  const lighter=()=>shiftHull('rotor');`);
 return run;
}

test('a booked pump shipment waits for the pilot through a long desk visit and Continue',()=>{
 const run=silver();
 run(`doAction('pump:book');const tick=()=>updateNpcPort(lighter(),.05);
  for(let i=0;i<900;i++)tick();save();doAction('slot:'+p.slot);`);
 assert.ok(run("lighter().npcPort.phase==='docked'&&!lighter().npcPort.age&&p.pumpExchange"));
 assert.ok(run("world.filter(e=>e.cedarHaul?.shift==='rotor').length===1"));
 run(`doAction('launch');if(mode==='approach')finishApproach();
  for(let i=0;i<420&&lighter().npcPort;i++)tick();
  doAction('log')`);
 assert.ok(run("ui.innerHTML.includes('shiftscan:'+lighter().id)&&ui.innerHTML.includes('Crosshead')"));
 assert.equal(run("lighter().cargo['Engine Components']"),8);
});

test('all four ordinary manifests are local stock, with different hulls on the connecting lines',()=>{
 const run=silver();
 run(`const routes=shiftServices.map(s=>[s.route.registry,
  CommodityMarkets.stock('Leeds',s.site.name).includes(s.site.product),
  CommodityMarkets.stock('Leeds',s.receiver).includes(s.supply),
  gridRing([s.lane,0]).gridRings.length])`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(routes)')),[['Rhino',true,true,7],['Clydesdale',true,true,8]]);
});

test('a short, unscanned or misdirected load never authorizes the transfer or payment',()=>{
 const run=silver();
 run(`doAction('pump:book');const e=lighter(),station=laneRoutePort(shiftHub),start=p.credits;
  loadWorksCarrier(e);signShiftLoad(e,station);
  const unscanned=!p.pumpExchange.rotor;
  e.scanReport={cargo:{...e.cargo}};e.cargo['Engine Components']--;signShiftLoad(e,station);
  const short=!p.pumpExchange.rotor;
  e.cargo['Engine Components']++;signShiftLoad(e,laneRoutePort('Leeds'));
  const wrong=!p.pumpExchange.rotor;signShiftLoad(e,station);
  doAction('pump:wash');doAction('pump:book');`);
 assert.ok(run("unscanned&&short&&wrong&&p.pumpExchange.rotor&&!p.pumpExchange.received&&p.credits===start"));
 run(`dockAt(station);const next=shiftHull('bread');loadWorksCarrier(next);
  next.scanReport={cargo:{...next.cargo}};next.cargo['Engine Components']=0;signShiftLoad(next,laneRoutePort('Leeds'))`);
 assert.ok(run("next.cedarHaul.pump&&!p.pumpExchange.received"));
});

test('clock outcomes carry into Nell’s booking speech without putting a freighter in a campaign chapter',()=>{
 const run=silver();
 run("p.shiftClock={choice:'wall'}");
 assert.match(run('pumpDesk()'),/hanging over the pay window/);
 run("p.shiftClock.choice='crew'");
 assert.match(run('pumpDesk()'),/back pay/);
 run("p=newPilot('classic');p.chapter=6;arrive('Leeds');startShiftLines()");
 assert.ok(run('!shiftOpen()&&!lighter()&&!shiftHull("bread")&&!pumpDesk()'));
});

function transfer(){
 const run=silver();
 run(`doAction('pump:book');
  const cobalt=laneRoutePort(shiftHub),planet=laneRoutePort('Leeds'),firstHull=lighter(),credits=p.credits;
  const markCase=e=>e.scanReport={cargo:{...e.cargo},seal:e.cedarHaul.seal};
  loadWorksCarrier(firstHull);markCase(firstHull);receiveWorksCarrier(firstHull,cobalt);
  dockAt(cobalt);const ferry=shiftHull('bread');
  loadWorksCarrier(ferry);const seal=p.pumpExchange.seal;`);
 assert.ok(run("seal&&ferry.cedarHaul.seal===seal&&p.pumpExchange.caseAt==='aboard'"));
 return run;
}

test('an unsigned case occupies real hold space on the return and needs a fresh scan at Cobalt',()=>{
 const run=transfer();
 run("receiveWorksCarrier(ferry,planet);dockAt(planet);doAction('pump:wash')");
 assert.ok(run("p.credits===credits&&!p.pumpExchange.received&&p.pumpExchange.caseAt==='Leeds'"));
 assert.match(run('pumpDesk()'),/Unsigned/);
 run("loadWorksCarrier(ferry);markCase(ferry)");
 assert.deepEqual(JSON.parse(run('JSON.stringify(ferry.cargo)')),{'Food Rations':23,'Engine Components':1});
 run("receiveWorksCarrier(ferry,cobalt);loseShiftCase(ferry)");
 assert.ok(run("!ferry.cedarHaul.pump&&p.pumpExchange.caseAt===shiftHub&&!p.pumpExchange.lost"));
 run("loadWorksCarrier(ferry)");
 assert.ok(run("!ferry.scanReport&&ferry.cedarHaul.seal===seal&&ferry.cargo['Basic Alloy']===16"));
 run("markCase(ferry);receiveWorksCarrier(ferry,planet);loadWorksCarrier(ferry)");
 assert.ok(run("p.pumpExchange.received&&!ferry.cedarHaul.pump&&!ferry.cargo['Engine Components']"));
});

test('a different seal or missing alloy refuses delivery even with a scan',()=>{
 for(const change of ["ferry.scanReport.seal='NM-430'","ferry.cargo['Basic Alloy']--"]){
  const run=transfer();
  run("markCase(ferry);"+change+";receiveWorksCarrier(ferry,planet)");
  assert.ok(run("!p.pumpExchange.received&&p.pumpExchange.caseAt==='Leeds'&&p.credits===credits"));
 }
});

test('the log follows a recall through a change of system, Continue and a new departure',()=>{
 const run=transfer();
 run("arrive('Cambridge');save();doAction('slot:'+p.slot);doAction('log')");
 assert.ok(run("p.pumpExchange.caseAt===shiftHub&&p.pumpExchange.recalled&&!shiftHull('bread')"));
 assert.match(run("ui.innerHTML"),/Nell recalled the unsigned case/);
 run("arrive('Leeds');dockAt(laneRoutePort(shiftHub));const next=shiftHull('bread');for(let i=0;i<800;i++)updateNpcPort(next,.05)");
 assert.ok(run("next.npcPort.phase==='docked'&&!next.npcPort.age"));
 run("loadWorksCarrier(next);markCase(next);receiveWorksCarrier(next,laneRoutePort('Leeds'))");
 assert.ok(run("p.pumpExchange.received&&p.pumpExchange.seal===seal&&!next.cedarHaul.seal&&p.credits===credits"));
});

test('a destroyed ferry or missing case requires a new signed shipment and retires the old seal',()=>{
 for(const loss of ["destroyShip(ferry,false)","ferry.cargo['Engine Components']=0;receiveWorksCarrier(ferry,planet)"]){
  const run=transfer();
  run('markCase(ferry);'+loss);
  assert.ok(run("!p.pumpExchange.rotor&&p.pumpExchange.lost===seal&&!p.pumpExchange.received"));
  assert.match(run("shiftBrief()"),/Crosshead/);
  run("loadWorksCarrier(firstHull);receiveWorksCarrier(firstHull,laneRoutePort('Glasgow Outpost'));loadWorksCarrier(firstHull);markCase(firstHull);receiveWorksCarrier(firstHull,cobalt)");
  assert.ok(run("p.pumpExchange.rotor&&p.pumpExchange.seal!==seal&&p.credits===credits"));
 }
});

test('an earlier unnumbered pilot can finish a transfer in progress',()=>{
 const run=transfer();
 run("delete p.pumpExchange.caseAt;delete p.pumpExchange.seal;delete ferry.cedarHaul.seal;markCase(ferry);receiveWorksCarrier(ferry,planet)");
 assert.ok(run('p.pumpExchange.received'));
});
