import assert from 'node:assert/strict';
import test from 'node:test';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function raid(){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:null,mission:{
 source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:2}});
 spawnLocal();enterFlight();
 const raidState=()=>lairState(),raidWatch=()=>raidState().plasmaWatch;
 const helmLabel=()=>helmButton().hidden?'':helmButton().textContent;`);
 return run;
}

test('Night Ferry warns about radiation before the plasma sortie and updates as reserves are bought',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,system:'Omicron Beta',port:ferryName,credits:190000,bots:1,bats:0,
  mission:{source:'story',index:11,step:1,n:0,system:'Omicron Beta',lairRevision:1,lairChart:2}});
  spawnLocal();stationPage('concourse');
  const stock=k=>{for(let i=0;i<10&&p[k]<ship().repairCapacity;i++)doAction('supply:'+k)};
  const card=()=>ui.innerHTML;`);
 assert.match(run('card()'),/Radiation.*hull.*shields/);
 assert.match(run('card()'),/Repair &amp; resupply.*nanobots and shield batteries/);
 run("doAction('service');stock('bots');doAction('dock:concourse')");
 assert.match(run('card()'),/Repair &amp; resupply.*stock up on shield batteries/);
 run("doAction('service');stock('bats');doAction('dock:concourse');resume()");
 assert.ok(run('p.bots===ship().repairCapacity&&p.bats===ship().repairCapacity'));
 assert.doesNotMatch(run('card()'),/stock up on/);
 assert.match(run('card()'),/Save nanobots for the passage/);
 run("p.mission=null;p.system='New York';spawnLocal();stationPage('concourse')");
 assert.doesNotMatch(run('card()'),/Save nanobots for the passage|Radiation.*hull.*shields/);
});

test('Orrel gives the pilot a survey fix, then the helm retires it when the attack begins',()=>{
 const run=raid();
 assert.match(run('brief()'),/Orrel.*collapse/);
 assert.equal(run('helmLabel()'),'');
 run("raidWatch().heard.push('ferry');updatePlasmaApproach(raidState(),.1);resume();clearFlightTarget()");
 assert.match(run('helmLabel()'),/Select Plasma survey fix/);
 run('tapHelm()');
 assert.equal(run('helmLabel()'),'Fly to survey fix');
 run('const old=helmButton().dataset.action;tapHelm()');
 assert.ok(run("flight.auto===obj().id&&helmLabel()===''"));
 run("flight.pos=plasmaPoint(-1373,100,-2037);updatePlasmaApproach(raidState(),.1);doAction(old)");
 assert.ok(run('!flight.auto&&!obj()'));
 assert.match(run('brief()'),/Evade fire/);
 run('resume()');
 assert.match(run('brief()'),/Evade fire/);
 run("const threat=world.find(e=>e.plasmaGuard);threat.cloak=0;threat.pos=V.add(flight.pos,[0,0,200]);clearFlightTarget()");
 assert.equal(run('helmLabel()'),'Target attacker');
 run('tapHelm()');
 assert.ok(run("isHostile(target())&&helmLabel()===''"));
});

test('the generator tally and next order survive Continue without steering into an in-range target',()=>{
 const run=raid();
 run("Object.assign(raidWatch(),{clock:100,foldAt:30,contactAt:80,revealAt:90});cellPhase('feeds');clearFlightTarget()");
 assert.match(run('brief()'),/3 of 3/);
 run('tapHelm()');
 assert.equal(run('helmLabel()'),'Approach generator');
 run('const first=obj();flight.pos=V.add(first.pos,[0,0,150])');
 assert.equal(run('helmLabel()'),'');
 run("hurt(first,3750)");
 assert.match(run("brief()"),/Strafe and fire · 50% hull/);
 run("hurt(first,1e5);resume()");
 assert.match(run('brief()'),/2 of 3/);
 assert.ok(run("obj().lairFeed&&obj().expeditionRole!==first.expeditionRole"));
 run("for(const e of lairFoes('feed'))hurt(e,1e5)");
 assert.equal(run("helmLabel()"),'');
 assert.doesNotMatch(run("brief()"),/Kade|live/);
});

test('the vent lock suppresses helm input and the chamber offers a tractor only in clear reach',()=>{
 const run=raid();
 run(`Object.assign(raidWatch(),{clock:150,foldAt:40,contactAt:105,revealAt:115,shieldsDown:131});
 p.mission.ferryClear=true;raidState().lost.push('feed0','feed1','feed2');cellPhase('lip');
 flight.pos=obj().pos.slice();updateLairFlight(.1);const notes=[];notify=msg=>notes.push(msg);resume()`);
 assert.match(run('brief()'),/vent to open/);
 assert.equal(run('notes.at(-1)'),run("'Flight log restored · '+lairOrders()[0]"));
 assert.ok(run("!radio?.line?.startsWith('Flight log restored')"));
 assert.equal(run('helmLabel()'),'');
 run("for(let i=0;i<55;i++)updateLairFlight(.1);clearFlightTarget();tapHelm()");
 assert.equal(run('helmLabel()'),'Enter chamber');
 run("flight.pos=V.add(coreCell,[0,0,50]);updateLairFlight(.1);clearFlightTarget();tapHelm()");
 assert.equal(run('helmLabel()'),'Tractor power cell');
 run("tapHelm();resume()");
 assert.match(run('brief()'),/beam clear/);
 assert.equal(run('helmLabel()'),'');
 run("updateSalvageTractor(1.1)");
 assert.ok(run("p.cellCustody==='Rook'&&raidState().phase==='coreExit'"));
});

test('the lower lock offers a clearance course, then retires it when Ward calls the turn',()=>{
 const run=raid();
 run(`Object.assign(raidWatch(),{clock:200,foldAt:40,contactAt:105,revealAt:115,shieldsDown:131,exitAt:195});
 p.mission.ferryClear=true;p.mission.cellTaken=true;p.cellCustody='Rook';
 raidState().lost.push('feed0','feed1','feed2');flight.pos=lairOffset([0,-490,0]);
 cellPhase('keel');resume();clearFlightTarget();tapHelm()`);
 assert.equal(run('helmLabel()'),'Clear the lower lock');
 run('const go=helmButton().dataset.action;tapHelm()');
 assert.ok(run("flight.auto===obj().id&&obj().pos[1]<flight.pos[1]"));
 run("raidWatch().clock=211;updateLairFlight(.1);doAction(go);clearFlightTarget();tapHelm()");
 assert.equal(run('helmLabel()'),'Reach passage');
 run("flight.pos=V.add(cellPortal().pos,[0,0,390]);updateLairFlight(.1)");
 assert.equal(run('helmLabel()'),'Dock with passage');
 run(`tapHelm();
  for(let i=0;i<300&&!transit;i++)updateFlight(.05);
  const pose=()=>JSON.stringify([flight.pos,flight.vel,flight.yaw,flight.pitch,flight.roll,transit?.age]);
  if(transit)updateFlight(.45);
  const before=pose();`);
 assert.ok(run('transit?.age>0&&transit.e===cellPortal()'));
 run("resume()");
 assert.equal(run("pose()"),run("before"));
 assert.ok(run("transit?.e===cellPortal()&&transit.gate===cellPortal().id"));
 run("for(let i=0;i<100&&transit;i++)updateFlight(.05)");
 assert.ok(run("p.system==='Omicron Minor'&&p.mission.step===2&&!transit"));
});

test('Juniper marks visible attackers, respects manual selection and switches to landing at the ring',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
 mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:2,colonyWing:1}});
 spawnLocal();enterFlight();const homeState=()=>lairState(),helmLabel=()=>helmButton().hidden?'':helmButton().textContent;
 updateLairFlight(1.1);const ally=expeditionShip('kade'),first=colonyFoes()[0];focusId=ally.id;
 first.cloak=0;first.pos=V.add(flight.pos,[0,0,1300]);updateLairFlight(.1);`);
 assert.ok(run("obj()===first&&target()===ally"));
 assert.match(run('helmLabel()'),/^Select Choir/);
 run("tapHelm()");
 assert.ok(run('first.capital'));
 assert.equal(run('helmLabel()'),'Track gunboat');
 run("const second=colonyFoes()[1];second.cloak=0;second.pos=V.add(flight.pos,[0,0,50]);updateLairFlight(.1)");
 assert.ok(run('obj()===first'));
 run("first.fuseAt=2;updateLairFlight(.1)");
 assert.ok(run("obj()===second"));
 run("tapHelm()");
 assert.equal(run("helmLabel()"),'Pursue fighter');
 assert.match(run('brief()'),/\[1\] to track/);
 run("const chase=helmButton().dataset.action;tapHelm();doAction(chase)");
 assert.ok(run("getE(flight.auto)===second&&helmLabel()===''"));
 assert.match(run('brief()'),/Aim and fire/);
 run("cellPhase('homeward');clearFlightTarget();tapHelm()");
 assert.match(run('brief()'),/Juniper Beacon/);
 assert.doesNotMatch(run('brief()'),/Toledo/);
 assert.equal(run('helmLabel()'),'Approach Juniper Beacon');
 run("tapHelm();flight.pos=V.add(laneRoutePort('Toledo').landingRing,[0,0,2500]);updateLairFlight(.1)");
 assert.equal(run('helmLabel()'),'Request landing');
 run("tapHelm()");
 assert.ok(run("flight.autoMode==='dock'&&helmLabel()===''"));
 run("const notes=[];notify=msg=>notes.push(msg);resume()");
 assert.match(run('notes.at(-1)'),/Flight log restored · Land at Juniper Beacon with the cell/);
 assert.ok(run("!radio?.line?.startsWith('Flight log restored')"));
});

test('a manually chosen Juniper fighter remains the contact after Continue and other losses',()=>{
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
 mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:2,colonyWing:1}});
 spawnLocal();enterFlight();advanceUntil(()=>lairState().colonyRescue.clock>4,5);
 const pick=()=>expeditionShip('colony-0-4');
 focusId=pick().id;updateLairFlight(.03);tapHelm();resume()`);
 assert.ok(run("target()===pick()&&obj()===pick()&&getE(flight.auto)===pick()"));
 run("hurt(expeditionShip('colony-0-1'),1e5);updateLairFlight(.03)");
 assert.ok(run("target()===pick()&&obj()===pick()"));
 run("pick().fuseAt=5;updateLairFlight(.03)");
 assert.ok(run("obj()!==pick()&&visibleColonyFoe(obj())"));
});
