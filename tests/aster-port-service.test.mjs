import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function harbor(){
 const {run}=game();run(`arrive('Kepler');const port=laneRoutePort('Ames Research Station');flight.pos=V.add(port.pos,[0,1650,0]);spawnClock=1e6;
  const state=p.asterTraffic={wait:1e6,northWait:1e6,portWait:1e6,next:0};
  const guests=()=>world.filter(e=>e.asterTrade&&!e.dead);
  const trader=(group,slot=0)=>guests().find(e=>e.asterGroup===group&&e.asterSlot===slot);
  function until(test,n=8000){for(let i=0;i<n&&!test();i++)updateFlight(.05);return !!test()}
  function reload(){save();startPilot('free')}
  function arrival(roles,zoner){spawnAsterPortArrival(state,roles,zoner?4:0,roles[1]==='transport',true,port)}
  const stock=CommodityMarkets.stock(p.system,port.name);
 `);return run;
}
test('a Dromedary docks in a pressure berth, exchanges its cargo once and departs with its spent stores intact',()=>{
 const run=harbor();
 run(`const original=Math.random,rolls=[.27,.05,.9,0,.1];Math.random=()=>rolls.shift()??.5;
  p.asterTraffic.portWait=0;updateAsterFreeport(.1);Math.random=original;p.asterTraffic.portWait=1e6;
  const dromedary=()=>trader(0);dromedary().cargo={Diamonds:71};dromedary().missileStock=0;`);
 assert.ok(run("dromedary().asterLeg==='port-inbound'&&until(()=>dromedary().asterVisit?.phase==='approach')"));
 assert.ok(run(`const fix=dromedary().pos.slice(),bay=dromedary().asterVisit.slot;reload();
  bay<'E'&&dist(dromedary().pos,fix)<1e-7&&dromedary().asterVisit.slot===bay&&dromedary().cargo.Diamonds===71`));
 assert.ok(run("until(()=>dromedary().asterVisit?.phase==='service')&&dromedary().docked"));
 run('updateFlight(.3);const left=dromedary().asterVisit.time;reload()');
 assert.ok(run('dromedary().docked&&dromedary().asterVisit.time===left&&dromedary().cargo.Diamonds===71'));
 assert.ok(run("until(()=>dromedary().asterVisit?.phase==='release')&&!dromedary().docked&&dromedary().missileStock===0&&stock.includes(Object.keys(dromedary().cargo)[0])"));
 assert.ok(run("const cargo=JSON.stringify(dromedary().cargo);reload();until(()=>dromedary().asterLeg==='cross')&&JSON.stringify(dromedary().cargo)===cargo"));
});
test('two external medium sockets receive a pair of four-pod carriers and a queued third resumes after reload',()=>{
 const run=harbor();
 run(`arrival(['transport','transport'],false);
  const visitor=createAsterTrader(0,'transport',0,state.next++,false,true,V.add(port.pos,[0,820,0]));
  visitor.asterLeg='port-inbound';const originals=guests().map(e=>e.name);
  for(const e of guests()){e.cargo={Diamonds:83};e.fittingHealth={t0:0}}
  const visit=(e,phase)=>e.asterVisit?.phase===phase;
  const busy=e=>e.asterVisit?.slot;
  const queue=()=>guests().filter(e=>visit(e,'queue'));
 `);
 assert.ok(run("until(()=>queue().length===1&&guests().filter(busy).length===2)"));
 assert.ok(run("const occupied=guests().filter(busy).map(e=>e.asterVisit.slot).sort().join('');occupied==='EF'"));
 assert.ok(run("const first=queue()[0].name,ticket=queue()[0].asterVisit.ticket;reload();queue()[0].name===first&&queue()[0].asterVisit.ticket===ticket"));
 assert.ok(run("until(()=>guests().some(e=>visit(e,'service')))"));
 assert.ok(run(`const m=guests().find(e=>visit(e,'service')),b=asterDockFrame(port,m.asterVisit.slot,m),s=freightSocket(m);
  const coupling=mountToWorld([s.seat[0],s.seat[1],s.reach],m.pos,V.basis(m.yaw,m.pitch,m.roll),1);
  scanShip(m);!m.docked&&m.cargo.Diamonds===83&&dist(coupling,b.mouth)<.001&&m.scanReport?.destination===port.name&&m.scanReport.activity.includes(m.asterVisit.slot)`));
 assert.ok(run("until(()=>guests().some(e=>e.name===first&&visit(e,'service')))"));
 assert.ok(run("until(()=>guests().every(e=>e.asterLeg!=='port-inbound'))&&guests().every(e=>e.fittingHealth.t0===0&&!e.cargo.Diamonds)"));
});

test('the visiting hulls sweep clear of the freeport body and each assigned bay or external coupling',()=>{
 const run=harbor();
 const obstructions=JSON.parse(run(`JSON.stringify((()=>{
  const collisions=[],drom=createAsterTrader(4,'freighter',0,10,false,false,port.pos),
   carrier=createAsterTrader(0,'transport',0,11,false,false,port.pos);
  for(const e of [drom,carrier])for(const slot of asterServiceSlots(e)){
   const b=asterDockFrame(port,slot,e),inward=V.mul(b.axis,-1);
   Object.assign(e,{pos:b.inside,yaw:Math.atan2(inward[0],inward[2]),pitch:Math.asin(inward[1]),roll:-deckRoll(b.basis)});
   // At full extension the external coupling intentionally contacts the jaw.
   const end=e.mooring?V.add(b.inside,V.mul(b.axis,3)):b.inside;e.pos=end;
   const sweep=fittedShipSweep(b.exit,end,part=>visitVesselSolids(e,part));
   const collision=berthBodyContact(port,sweep.mesh)||sweep.mesh(Landmarks.berthGallery(),berthFrame(port).mouth,berthFrame(port).basis,1);
   if(collision)collisions.push([slot,collision.distance]);
  }
  return collisions;
 })())`));
 assert.deepEqual(obstructions,[]);
});
