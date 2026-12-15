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
