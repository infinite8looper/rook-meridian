import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function letters(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};renderPortVista=()=>{};updateFlightConsole=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:4,rank:8,system:'Leeds',port:'Leeds',tobinGift:true,noonCopy:{post:'deep',stamp:'11:59:57'}});
 spawnLocal();mode='station';lastPortTab='dispatch';
 let index=-1;
 for(let visit=0;visit<220&&index<0;visit++){
  p.dispatchVisit=visit;index=terminalJobs().findIndex(j=>j.patrolCall?.mail);
 }
 if(index<0)throw Error('Missing sorting office');
 doAction('takeposting:'+index);finishApproach();
 const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b};
 const label=()=>helm()?.textContent,press=()=>doAction(helm().dataset.action);
 const office=()=>world.find(e=>e.sortingOffice&&!e.dead);
 const approach=d=>{flight.pos=V.add(office().pos,[0,0,d])};
 const sent=()=>p.log.filter(x=>x.includes('forwarding list to Els')).length;`);
 return run;
}

test('Orders fly to the sorting office and forward the list once, before the platform goes down',()=>{
 const run=letters();
 assert.equal(run("label()"),'Plot intercept');
 assert.equal(run("press();flight.pos=obj().pos.slice();updateBounty(.05);approach(2400);label()"),'Approach sorting office');
 assert.match(run("assignmentText()"),/Optional.*Scan the platform.*2\.0 km.*Els/);
 assert.ok(run("const go=helm().dataset.action;press();doAction(go);!helm()&&flight.auto===office().id&&flight.autoMode==='goto'"));
 assert.equal(run(`for(let n=0;n<400&&!canScanShip(office())&&mode==='flight';n++)updateFlight(.05);
 doAction(go);label()`),'Scan for Els');
 assert.ok(run("!sent()&&flight.auto===office().id&&canScanShip(office())"));
 assert.ok(run("const scan=helm().dataset.action;press();doAction(scan);sent()===1&&!helm()&&office().scanReport.activity.includes('Forwarding list')"));
 run("save();startPilot('classic');doAction(scan)");
 assert.ok(run("!helm()&&sent()===1&&p.mission.bounty.warned&&!p.noonCopy.mail"));
 assert.match(run("assignmentText()"),/Els has the forwarding list/);
});

test('select and scan respect changes of target, range, maneuver and the choice to let the letters go',()=>{
 const run=letters();
 run(`flight.pos=obj().pos.slice();updateBounty(.05);approach(2400);
 const go=helm().dataset.action,port=laneRoutePort('Leeds');focusId=port.id;doAction(go)`);
 assert.ok(run("!flight.auto&&target()===port&&label()==='Select sorting office'"));
 assert.ok(run("const select=helm().dataset.action;pilotCommand('goto');doAction(select);flight.auto===port.id&&target()===port&&!helm()"));
 assert.equal(run("pilotCommand('manual');press();approach(1200);label()"),'Scan for Els');
 assert.ok(run("const scan=helm().dataset.action;focusId=port.id;doAction(scan);!sent()&&target()===port&&!port.scanned"));
 assert.ok(run("press();approach(2400);doAction(scan);!sent()&&!office().scanned&&!flight.auto"));
 assert.ok(run("approach(1200);destroyShip(office(),false);doAction(scan);!sent()&&!helm()"));
 assert.ok(run("updateRadio(6);!p.mission&&p.noonCopy.mail.early===false"));
});
