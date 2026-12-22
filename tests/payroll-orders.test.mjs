import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function payroll(){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};showHome();
 Math.random=seeded('payroll orders');p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:'Leeds',rank:10,chapter:5,senetSheltered:true,greyhavenSurvey:1,credits:65000});
 beginStoryInterval();spawnLocal();
 p.pumpReceipt={system:p.system,port:pumpPort,filed:true,heard:true};
 p.notebook={pump:{type:'station',name:pumpPort,system:p.system,pumpNote:'heard'}};
 p.port=pumpPort;stationPage('dispatch');
 const offer=jobs().find(j=>nightShiftPosting(j,'payroll'));
 const fit=name=>{p.secondary=U.secondaries.findIndex(e=>e.name===name);p.missiles=2};
 const control=()=>custodyGuide().control;
 const tap=()=>doAction(control().action);
 const place=(goal,d)=>{manualFlight(false);focusId=goal.id;flight.pos=V.add(goal.pos,V.mul(flight.direction[2],-d))};
 function meet(){
  startMission('job',0,offer);finishApproach();arrive(offer.system);
  place(obj(),550);tap();place(obj(),3000);updateArrest(.05);
  return arrestShip('subject');
 }`);
 return run;
}

test('payroll preparation names the available launcher and separates an empty rack from a loaded one',()=>{
 const run=payroll();
 assert.match(run('custodyPrep(offer)'),/Yellowjacket.*Launchers.*Ammunition/);
 for(const name of ['Yellowjacket','Red Needle']){
  run(`fit('${name}')`);
  const description=run("Codex.describe('secondaries',U.secondaries[p.secondary])");
  assert.match(description,/five seconds/);
  assert.doesNotMatch(description,/six seconds|six-second|Wasp|Hornet/);
  assert.match(run('custodyPrep(offer)'),new RegExp(name+' cruise disruptor is loaded'));
  assert.match(run('p.missiles=0;custodyPrep(offer)'),/empty.*Ammunition/);
 }
});

test('courier Orders recheck target, interlock, shot in flight, hail distance and expiry',()=>{
 const run=payroll();
 run("fit('Yellowjacket');const courier=meet();place(courier,2500)");
 assert.equal(run('control().key'),'F2');
 run('tap();flight.cruise=true');
 assert.ok(run('!control()'));
 run('place(courier,1250);tap();flight.cruise=true');
 assert.equal(run('control()'),null);
 assert.match(run('custodyGuide().hint'),/cruise/);
 run('flight.cruise=false;const fire=control()');
 assert.equal(run('fire.key'),'KeyQ');
 run("focusId=arrestShip('wing0').id;doAction(fire.action)");
 assert.ok(run("p.missiles===2&&control().key==='KeyN'"));
 run('tap();doAction(fire.action);flight.missileCD=0;doAction(fire.action)');
 assert.ok(run('p.missiles===1&&bolts.some(b=>b.lock===courier.id&&b.disrupt)&&!control()'));
 run('bolts=[];disruptNpcCruise(courier);place(courier,701+courier.r)');
 assert.equal(run('courier.cruiseDisabled'),5);
 assert.equal(run('control().key'),'F2');
 run('place(courier,700+courier.r);const hailNow=control()');
 assert.equal(run('hailNow.key'),'KeyP');
 run('moveArrestShip(courier,5);doAction(hailNow.action)');
 assert.ok(run("!p.mission.arrest.paySheet&&p.mission.arrest.phase==='contact'"));
 run('disruptNpcCruise(courier);moveArrestShip(courier,4.95);place(courier,520);tap()');
 assert.ok(run("p.mission.arrest.paySheet&&p.mission.arrest.phase==='pod'&&obj().arrestPod"));
 assert.match(run('custodyGuide().hint'),/signed sheet/);
});

test('the courier scope follows the actual shot, target, receiver range and time left',()=>{
 const run=payroll();
 run("fit('Yellowjacket');const courier=meet();place(courier,1250);tap();const scope=()=>courierScope(courier)");
 assert.equal(run("scope().text"),'DISRUPT');
 run('tap()');
 assert.equal(run("scope().text"),'AWAY');
 run('bolts=[];disruptNpcCruise(courier);moveArrestShip(courier,1.4)');
 assert.equal(run("scope().text"),'CLOSE 3.6 s');
 assert.equal(run("scope().fraction"),.72);
 run('place(courier,570)');
 assert.equal(run("scope().text"),'HAIL 3.6 s');
 run("focusId=arrestShip('wing0').id");
 assert.ok(run("!scope()&&!courierScope(target())"));
 run("place(courier,570);moveArrestShip(courier,3.6)");
 assert.doesNotMatch(run("scope()?.text||''"),/HAIL|CLOSE/);
 run('disruptNpcCruise(courier);tap()');
 assert.ok(run("p.mission.arrest.paySheet&&!scope()"));
});
