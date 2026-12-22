import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function untunedPilot(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:'Manhattan',paleWatch:{rescue:'the lab',openedGreeting:'pie',ferry:{early:true}}});
 p.mission={source:'story',index:3,step:1,system:p.system,n:0,departureRevision:2};
 spawnLocal();launch();finishApproach();
 let s=escapeState();s.pursuit=true;s.relieved=true;escapePhase('rescue');s.cue=2;
 const release=()=>{s.distress='abandon';s.boats=[660,820,1050].map(z=>({pos:V.add(flight.pos,[0,0,z]),vel:[0,0,21]}));restoreResoluteBoats(s)};
 const resume=()=>{save();startPilot('classic');s=escapeState()};
 const press=()=>doAction(escapeHelmControl().action);
 const rescueOrder=()=>escapeOrders().join(' ');
 const loot=()=>{keyFlight('KeyL',{});doAction('contactband:Loot')};
 const tickTow=()=>{for(let i=0;i<60;i++)updateSalvageTractor(1/30)};
 `);
 return run;
}

test('reading Jori’s letter without tuning leaves the manual Contacts rescue available after Continue',()=>{
 const run=untunedPilot();
 assert.ok(run(`release();resume();archivedOltLetter()&&!lifeboatReceiver()&&!consoleMarkup('Nav').includes('Locate lifeboat')`));
 assert.match(run('rescueOrder()'),/Optional.*Contacts.*Loot.*Go to contact/);
 assert.ok(run(`keyFlight('KeyN',{shiftKey:true});target()===obj()&&!escapeHelmControl()`));
 assert.ok(run(`loot();const chosen=bandContacts('Loot').find(e=>e.boatIndex===1);
  page==='contacts'&&ui.innerHTML.includes('contact:'+chosen.id)&&ui.innerHTML.includes(chosen.name)`));
 assert.ok(run(`doAction('contact:'+chosen.id);navChoice===chosen.id&&contactSummary(chosen).includes('Go to contact')`));
 assert.ok(run(`doAction('goto:'+chosen.id);mode==='flight'&&target()===chosen&&obj()!==chosen&&escapeHelmControl().key==='tow'`));
 assert.match(run('rescueOrder()'),/Tractor within 1.5 km/);
 assert.ok(run(`press();updateSalvageTractor(.1);resume();target()?.boatIndex===1&&flight.tractorTargets.size===1`));
 assert.match(run('rescueOrder()'),/Reeling in/);
 assert.ok(run('tickTow();wardMask()===2&&!p.paleWatch.receiver'));
 assert.match(run('rescueOrder()'),/1\/3 crews aboard.*Contacts/);
 assert.ok(run(`keyFlight('KeyB',{});tickTow();wardMask()===7`));
 assert.match(run('rescueOrder()'),/3\/3 crews aboard.*Wait/);
});

test('orders release flagship tracking on distress and keep Rook clear during evacuation',()=>{
 const run=untunedPilot();
 assert.ok(run(`keyFlight('KeyN',{});keyFlight('F2',{});s.distress='hit';
  flight.auto===escapeShip('flag').id&&escapeHelmControl().key==='manual'`));
 assert.match(run('rescueOrder()'),/Break away.*Esc/);
 assert.ok(run('press();!flight.auto'));
 assert.match(run('rescueOrder()'),/clear of the explosion/);
 assert.ok(run(`focusId=escapeShip('kade').id;keyFlight('F4',{});flight.autoMode==='formation'&&!rescueOrder().includes('Esc')`));
 assert.match(run('release();rescueOrder()'),/Stay clear of the Resolute.*0\/3.*B within 1\.5 km/);
});

test('academy Orders defer the lane shortcut during a tow and restore it after pickup',()=>{
 const run=untunedPilot();
 assert.ok(run(`release();s.lost.push('flag');escapePhase('academy');
  const join=escapeHelmControl();join.key==='dock'`));
 assert.ok(run(`keyFlight('KeyB',{});resume();doAction(join.action);flight.tractorTargets.size===3&&!wardMask()&&!transit&&!flight.auto&&!escapeHelmControl()`));
 assert.match(run('rescueOrder()'),/Reeling in/);
 assert.ok(run(`tickTow();wardMask()===7&&escapeHelmControl().key==='dock'&&escapeHelmControl().id===obj().id`));
});

test('Larch cover orders distinguish every survival outcome at the Cresset interchange',()=>{
 const run=untunedPilot();
 run(`s.phase='relay';const a=s.academyRun={open:true,flank:0,safe:[]};`);
 assert.match(run('rescueOrder()'),/Larch Four.*1.3 km.*5 s/);
 assert.match(run('a.flank=1;rescueOrder()'),/Larch Five/);
 assert.match(run('a.flank=2;rescueOrder()'),/Both Larch escorts are down/);
 assert.match(run('a.safe=[0];rescueOrder()'),/Four is clear. Five is down/);
 assert.match(run('a.safe=[1];rescueOrder()'),/Five is clear. Four is down/);
 assert.match(run('a.safe=[0,1];rescueOrder()'),/Four and Five are clear/);
});

test('a depleted ring retry can rewind to launch without keeping the rescue or paying for a kill twice',()=>{
 const run=untunedPilot();
 run(`p.havenStone={witness:'Kez Marr',evidence:'ladder'};p.havenWarrant=true;
 const originPoint=s.launchPilot,firstGun=p.gun,loseShip=()=>takeHit(10000,'laser');
 const restart=()=>{doAction('retryhearth');s=escapeState()};
 release();keyFlight('KeyB',{});tickTow();hurt(escapeShip('Kite0'),1e5);
 const kills=p.kills,credits=p.credits,receipt=JSON.stringify(storySalvageReceipts(p.mission));
 Object.assign(p,{hull:.304,bots:0,bats:0,projectorIntegrity:.2,gunWear:{[firstGun]:[.36]}});
 s.lost.push('flag');escapePhase('academy');resume();restart();`);
 assert.ok(run("s.phase==='academy'&&p.havenWarrant&&wardMask()===7&&s.paid.includes('Kite0')"));
 assert.ok(run(`loseShip();ui.innerHTML.includes('Retry from the last ring')&&ui.innerHTML.includes('Retry from Hearth launch')`));
 assert.ok(run(`doAction('respawn');s=escapeState();s.phase==='academy'&&wardMask()===7&&p.hull===.304&&p.bots===0&&p.bats===0&&
  p.projectorIntegrity===.2&&gunWear(firstGun,0)===.36`));
 assert.ok(run(`p.gunWear[firstGun][0]=.8;loseShip();restart();
  mode==='flight'&&s.phase==='launch'&&!s.academyRun&&!s.academyCheckpoint&&!s.boats&&!p.havenWarrant&&
  dist(flight.pos,originPoint.pos)<.001&&p.hull===originPoint.stores.hull&&p.shield===originPoint.stores.shield&&
  p.bats===originPoint.stores.bats&&p.bots===originPoint.stores.bots&&projectorIntegrity()===1&&gunWear(firstGun,0)===0&&
  !p.log.some(line=>line.includes('recovered the crew'))&&!world.some(e=>e.boatIndex!==undefined||e.academyWing)`));
 assert.ok(run(`resume();p.havenStone.evidence==='ladder'&&p.paleWatch.openedGreeting==='pie'&&
  !p.paleWatch.receiver&&obj()===escapeLane('Manhattan → Fort Bush')&&s.phase==='launch'`));
 assert.ok(run(`hurt(escapeShip('Kite0'),1e5);p.kills===kills&&p.credits===credits&&
  JSON.stringify(storySalvageReceipts(p.mission))===receipt`));
});

test('legacy ring saves without launch stores offer only the original retry',()=>{
 const run=untunedPilot();
 assert.ok(run(`escapePhase('academy');delete s.launchPilot;takeHit(10000,'laser');doAction('retryhearth');
  mode==='dead'&&ui.innerHTML.includes('Retry from the last ring')&&!ui.innerHTML.includes('Retry from Hearth launch')`));
});
