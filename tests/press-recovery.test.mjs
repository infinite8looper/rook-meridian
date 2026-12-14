import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function inYard(){
 const run=game(true);
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:9,system:'Frankfurt',port:null,forgeSurvey:1,kesselPlans:'Rook',
  amberWatches:{missing:[2]},mission:{source:'story',index:9,step:10,n:0,system:'Frankfurt',kesselRevision:2,kesselLost:['press1']}});
 spawnLocal();enterFlight();kesselPhase('attack');
 const pod=(slot=2)=>world.find(e=>!e.dead&&e.yardPatient===pressFlightNames[slot].split(' ')[1]);
 const patient=(slot=2)=>p.mission.yardPatients.find(w=>w.pressSlot===slot);
 const eject=(slot,distance)=>{
  const e=expeditionShip('rebel'+slot);
  e.pos=V.add(tractorOrigin(),[distance,-e.r-8,0]);e.vel=[0,0,0];
  detonateForgeShip(e.expeditionRole);
 };
 const advance=dt=>{updateSalvageTractor(dt,true);updateYardPods(dt,false)};
 const resume=()=>{save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')};
 eject(2,800);`);
 return run;
}
test('a Press pilot stays distinct from the harbour watch and a live tow resumes from its real position',()=>{
 const run=inYard();
 assert.equal(run('pod().name'),'Ira Voigt · escape pod');
 assert.ok(run("!expeditionShip('rebel2')&&pod().yardTow&&yardPodReadings()[0].ready"));
 run('collect();advance(.7);const at=pod().pos.slice(),haul=pod().tractor.haul;resume()');
 assert.ok(run('haul>0&&haul<1&&pod().tractor.haul===haul&&dist(at,pod().pos)<.01'));
 assert.ok(run('flight.tractorTargets.has(pod())&&world.filter(e=>!e.dead&&e.yardTow).length===1'));
 run("advance(.8);resume()");
 assert.ok(run("!pod()&&patient().state==='aboard'&&pressWatchLog(true).includes('Safe aboard')"));
 assert.match(run('pressWatchLog(true)'),/bearings for 2/);
 assert.ok(run("p.mission.kesselLost.includes('rebel2')&&p.mission.kesselLost.includes('press1')"));
});
test('manual pod selection and Go To remain independent through reload, including after signal loss',()=>{
 const run=inYard();
 run("eject(3,2700);focusId=pod(3).id;resume()");
 assert.ok(run("target()===pod(3)&&!flight.auto"));
 run("maneuver('goto',pod(3));eject(4,1900)");
 assert.ok(run("target()===pod(3)&&getE(flight.auto)===pod(3)"));
 run("focusId=pod().id;resume()");
 assert.ok(run("target()===pod()&&getE(flight.auto)===pod(3)&&flight.autoMode==='goto'"));
 run("patient(3).oxygen=.1;advance(.2);resume()");
 assert.ok(run("target()===pod()&&!pod(3)&&!flight.auto"));
});
test('range and oxygen constrain the rescue without blocking the crossing or inventing deaths',()=>{
 const run=inYard();
 run('eject(3,1700);patient().oxygen=1.1;collect()');
 assert.ok(run('pod().tractor&&!pod(3).tractor'));
 run('advance(1);advance(.2);resume()');
 assert.ok(run("patient().state==='lost'&&!pod()&&pod(3)&&!pod(3).tractor"));
 run('closePressWatch()');
 assert.ok(run('!p.mission.yardPatients&&!p.amberWatches.aboard.length&&!yardPodReadings().length'));
 assert.match(run('pressWire()'),/any of the five/);
 assert.doesNotMatch(run('nightFerryRegister()'),/Sick bay|dead/i);
});
test('an older signed flight restores the tug order only when the log records one',()=>{
 const run=inYard();
 run("delete p.amberWatches;resume()");
 assert.equal(run("p.amberWatches"),undefined);
 run("log('Amber Rest · Sent the tug to search for harbour interceptor 2. No word yet.');resume()");
 assert.equal(run("String(p.amberWatches.missing)"),'2');
 run("p.log=[];resume()");
 assert.match(run('pressWatchLog(true)'),/bearings for 2/);
});
test('the names carried across reach the receiving desk and the late edition after the mission ends',()=>{
 const run=inYard();
 run(`eject(1,600);eject(0,2200);collect();advance(2);closePressWatch();
 Object.assign(p,{system:'Hamburg',port:'Battleship Night Ferry',kesselAnjaLost:true,kesselShipTotal:6,kesselShipsDestroyed:6});
 p.mission={source:'story',index:9,step:12,n:0,system:p.system,kesselRevision:2,tidalBoarded:true,kesselLine:'copies',kesselLost:['anja']};
 spawnLocal();stationPage('kessel')`);
 assert.match(run('ui.innerHTML'),/Jens Palm<b>Sick bay/);
 assert.match(run('ui.innerHTML'),/Ira Voigt<b>Sick bay/);
 assert.match(run('ui.innerHTML'),/Mohn<b>No reply/);
 run(`kesselRoomAction('next');kesselRoomAction('next');p.chapter=10;p.mission=null;mountViewer=()=>{};
 const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')`);
 assert.match(run('kesselLog()'),/Crossed aboard/);
 const report=run("availablePortReports().find(a=>a.id==='amber-shift').body.at(-1)");
 assert.match(report,/Jens Palm, Ira Voigt/);
 assert.match(report,/2 pods/);
 assert.doesNotMatch(report.split('still taking calls')[1],/Ira|Jens/);
});
