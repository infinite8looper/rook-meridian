import test from 'node:test';
import assert from 'node:assert/strict';
import {wagerVisit} from '../scripts/play/wager-pilot.mjs';

function yard(){
 const run=wagerVisit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:9,port:null,system:'Frankfurt',forgeSurvey:1,
  mission:{source:'story',index:9,step:10,n:0,system:'Frankfurt',kesselRevision:2}});
  spawnLocal();enterFlight();updateKesselFlight(.05);kesselPhase('attack');manualFlight();
  const divert=()=>{refreshOrders();return $('#vale-service')};
  const eject=(slot,meters)=>{
   const pilot=expeditionShip('rebel'+slot);
   pilot.pos=V.add(tractorOrigin(),[meters,-pilot.r-8,0]);
   detonateForgeShip(pilot.expeditionRole);
   return world.find(e=>e.yardPatient===pressFlightNames[slot].split(' ')[1]);
  };
  const brand=eject(3,3900);`);
 return run;
}

test('the nearest pod is optional while firing and Shift+N only changes selection',()=>{
 const run=yard();
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
 run("keyFlight('KeyN',{});keyFlight('F2',{});const attack=target()");
 assert.ok(run("attack.kesselHull&&flight.auto===attack.id&&!divert().hidden"));
 assert.match(run('divert().textContent'),/Fly to Brand · 90s/);
 assert.match(run('brief()'),/\[Shift\+N\].*\[1\].*1.5 km/);
 run(`const stale=divert().dataset.action,voigt=eject(2,2500);
  doAction(stale);keys.add('ShiftLeft');keyFlight('KeyN',{shiftKey:true})`);
 assert.ok(run("!keys.has('ShiftLeft')&&target()===voigt&&flight.auto===attack.id&&divert().hidden"));
 assert.equal(run('helmButton().textContent'),'Approach Voigt');
 run("keyFlight('KeyN',{})");
 assert.ok(run('target()===attack&&flight.auto===attack.id'));
});

test('the optional course survives reload, tows in range, and leaves the escape light selected on request',()=>{
 const run=yard();
 run("const old=divert().dataset.action;kesselPhase('outbound');manualFlight();const light=obj().name;doAction(old)");
 assert.ok(run('!flight.auto&&!divert().hidden&&!helmButton().hidden'));
 run(`const live=divert().dataset.action;doAction(live);doAction(live);
  const pod=()=>world.find(e=>!e.dead&&e.yardPatient==='Brand');resume();`);
 assert.ok(run('target()===pod()&&flight.auto===pod().id&&divert().hidden'));
 run("flight.pos=V.add(pod().pos,[0,0,400]);manualFlight();doAction(live)");
 assert.ok(run("!flight.auto&&divert().hidden&&!pod().tractor"));
 assert.match(run("helmButton().textContent"),/Tractor all · Brand/);
 run("tapHelm();updateSalvageTractor(2,true);updateYardPods(2,false);keyFlight('KeyN',{})");
 assert.ok(run("p.mission.yardPatients[0].state==='aboard'&&!pod()&&target()===obj()&&obj().name===light"));
 assert.equal(run("helmButton().textContent"),'Approach light 1');
});

test('a lost beacon cannot change the course even if its control was visible when pressed',()=>{
 const run=yard();
 run('const old=divert().dataset.action,course=flight.auto;updateYardPods(91,false);doAction(old)');
 assert.ok(run("brand.dead&&divert().hidden&&flight.auto===course&&target()!==brand"));
});

test('the projected touch switch changes from approach to tractor and never fires a shot',()=>{
 const run=yard();
 run(`navigator.maxTouchPoints=1;ui.getBoundingClientRect=()=>({left:10,top:5,width:667,height:375});
  const ink=[],ctx={save(){},restore(){},setLineDash(){},strokeText(){},strokeRect(){},fillRect(){},fillText(text){ink.push(text)}};
  const drawAir=()=>{pressTouchSwitch=null;drawBridgeAir(667,375,ctx,()=>true,[])};
  const point=()=>({clientX:10+667*pressTouchSwitch.x,clientY:5+375*pressTouchSwitch.y,pointerId:2});
  const touchDown=e=>{touchPress={pressAction:pressTouchAction(e)}};
  drawAir();const switchAt=point();touchDown(switchAt)`);
 assert.ok(run("ink.includes('FLY TO BRAND')&&touchPress.pressAction&&!pressTouchAction({...switchAt,clientY:5})"));
 run('queueTouchShot(switchAt);drawAir()');
 assert.ok(run("flight.auto===brand.id&&!pressTouchSwitch&&!touchShot"));
 run("flight.pos=V.add(brand.pos,[0,0,380]);drawAir();const towAt=point();queueTouchShot(towAt)");
 assert.ok(run("ink.includes('TRACTOR ALL')&&!brand.tractor&&!touchShot"));
 run('touchDown(towAt);queueTouchShot(towAt);drawAir()');
 assert.ok(run('brand.tractor&&!pressTouchSwitch&&!touchShot'));
});

test('the pod strip on the glass names the moved objective key',()=>{
 const run=yard();
 run(`const glassText=[],glass=new Proxy({fillText(text){glassText.push(text)}},{get:(o,k)=>o[k]||(()=>{}),set:()=>true});
 const strip=()=>{glassText.length=0;drawBridgeAir(960,540,glass,()=>true,[]);return glassText.join(' ')}`);
 assert.match(run('strip()'),/\[SHIFT\+N\] · SELECT POD/);
 assert.match(run("swapPilotKey('KeyN','KeyJ');strip()"),/\[SHIFT\+J\] · SELECT POD/);
});
