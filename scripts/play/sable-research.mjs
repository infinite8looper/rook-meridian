// Continue a signed.json from small-change-home. Flight checkpoints are
// game saves, so each route can be resumed without staging the convoy.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
import {fly} from './pilot.mjs';

export default async function research(play){
 const read=play.evaluate,press=paperControl(play);
 const save=async label=>{
  await play.shot(label);
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+label+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const go=async code=>{
  if(process.env.TAP){
   if(!await read('flight.consolePage'))await press('console:Helm');
   if(!await read("flight.consolePage==='Nav'"))await press('console:Nav');
   await press('flightcmd:'+code);
  }else await play.tap(code);
 };
 const follow=async code=>{await go('KeyN');await go(code)};
 const roster=async()=>{
  if(!await read('flight.consolePage'))await press('console:Helm');
  if(!await read("flight.consolePage==='Nav'"))await press('console:Nav');
  await press('flightcmd:convoy','.flight-console');
  await play.waitFor("flight.consolePage==='Returns'&&flight.sensorBand==='Convoy'");
  assert.deepEqual(await read("bandContacts('Convoy').map(e=>e.passageRole)"),
   await read("['lead','wing','kade'].filter(role=>sensorVisible(passageShip(role)))"));
 };
 const form=async()=>{
  // Follow the same alternate join order shown in the cockpit when a
  // bridge refuses formation after a direct hit.
  const id=await read("['lead','wing'].map(passageShip).find(e=>e&&!isHostile(e))?.id");
  assert.ok(id,'Both bridges refused formation. Follow Alder manually.');
  if(await read("flight.autoMode==='formation'&&flight.auto==="+id))return;
  await roster();await press('livereturn:'+id);await play.shot('roster');
  await press('flightcmd:convoywing');
  await play.waitFor("flight.autoMode==='formation'&&flight.auto==="+id,2500);
 };
 const scan=async()=>{
  await roster();
  const before=await read('[flight.auto,focusId,objectiveId]');
  await press('carrierscan','.console-returns');
  await play.waitFor('p.passageScanned',3000);
  assert.deepEqual(await read('[flight.auto,focusId,objectiveId]'),before);
  await save('filed');
  await press('console:close');
  if(process.env.RELOAD){
   await play.loadSave(play.output+'/filed.json');
   assert.ok(await read("flight.autoMode==='formation'&&flight.auto===passageShip('lead').id&&p.passageScanned"));
   await play.shot('resumed');
  }
 };
 await play.loadSave(process.env.AMBER_PILOT);
 const input=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8'));
 const original=input.pilot||input,crossing=original.mission?.passage;
 if(crossing?.phase==='travel'&&crossing.mark===5&&crossing.formationRole){
  const role=crossing.formationRole;
  assert.ok(await read(`flight.autoMode==='formation'&&flight.auto===passageShip(${JSON.stringify(role)}).id`));
  assert.ok(await read('!p.mission.passage.cover&&!p.mission.passage.depotLoss&&!p.mission.passage.depotTape'));
  const gear=await read('recordDepotEquipment()');
  for(const key of new Set([...await read('depotEquipment'),'hull','credits','missiles','bots','bats','cm','mines'])){
   const value=Object.hasOwn(gear,key)?gear[key]:await read('p.'+key+'??null');
   assert.deepEqual(value,original[key]??null,'Restored '+key);
  }
  for(const name of ['lead','wing','kade']){
   const health=await read(`passageShip('${name}')?.health??null`);
   assert.equal(health,crossing.lost.includes(name)?null:crossing.poses[name].health,name);
  }
  play.note('Matched the surviving bridges, formation, stores and fittings to the saved flight.');
 }
 if(process.env.RETRY_DEPOT){
  const side=process.env.RETRY_DEPOT;
  assert.ok(['split','lead','wing'].includes(side));
  assert.ok(await read("mode==='dead'&&!!p.mission?.passage?.depotLoss"));
  await press(side==='split'?'respawn':'depotretry:'+side);
  await play.waitFor("mode==='flight'&&p.mission.passage.phase==='fight'");
  assert.equal(await read("p.mission.passage.cover||'split'"),side);
 }
 const account=await read('[p.weighHouse,p.rellStatement]');
 if(await read("step()?.willardMeeting==='moon'")){
  assert.ok(await read("p.mission.canteenPhase==='accepted'"));
  await press('dock:bar');await press('warning:open');
  for(let i=0;i<8&&await read("step()?.willardMeeting==='moon'");i++)await press('warning:next');
 }
 if(await read("p.port==='California Minor'")){
  assert.ok(await read('borderBriefingAvailable()'));
  await press('launch');await play.wait(1000);await save('brief');
  if(process.env.BRIEF_ONLY){play.assertNoErrors();return}
  await press('borderlaunch');
 }
 await play.waitFor("mode==='flight'&&!flight.sequence||p.port==='Willard Research Station'",45000);
 let prior='',last=0,checked=false;
 const since=Date.now();
 while(Date.now()-since<560000){
  const row=await read(`(()=>{
   const s=p.mission?.passage||{},lead=passageShip('lead'),wing=passageShip('wing');
   return {mode,port:p.port,step:p.mission?.step,phase:s.phase,mark:s.mark,approach:s.approachCall,
    hull:p.hull,shield:p.shield,lead:lead?.health,wing:wing?.health,auto:flight.autoMode,transit:!!transit,
    gap:lead&&Math.round(dist(flight.pos,lead.pos)),objective:obj()?.name,target:target()?.name,
    range:obj()&&Math.round(dist(flight.pos,obj().pos)),age:Math.round(s.age),orders:step()?.barrera&&passageOrders()};
  })()`);
  const key=[row.phase,row.mark,row.approach,row.step].join('-');
  if(prior!==key||Date.now()-last>7000){
   play.note(JSON.stringify(row));last=Date.now();
   if(row.step===4&&!row.port){
    play.note(JSON.stringify(await read('pilotBerthQueue()||flight.portRequest||null')));
    if(!checked&&row.range<180&&row.mode==='flight'&&await read('!!pilotBerthQueue()')){
     checked=true;
     await play.shot('berth');
     if(process.env.RELOAD_BERTH){
      const ahead="world.filter(e=>e.paleArrivalRole&&e.npcPort?.ticket<flight.portRequest?.ticket).map(e=>e.paleArrivalRole).sort()";
      assert.deepEqual(await read(ahead),['kade','lead','wing']);
      const finishes="['lead','wing','kade'].map(role=>npcHullFinish(world.find(e=>e.paleArrivalRole===role)))";
      const paint=await read(finishes);
      const saved=await read("save();JSON.parse(localStorage.getItem(slotKey('classic')))");
      await play.loadSave(saved);
      assert.deepEqual(await read(ahead),['kade','lead','wing']);
      assert.deepEqual(await read(finishes),paint,'Retain hull finishes through a berth reload');
      await play.shot('queue-resumed');
     }
    }
   }
  }
  assert.notEqual(row.mode,'dead');
  if(row.port){assert.equal(row.port,'Willard Research Station');break}
  if(key!==prior){
   await save(key);prior=key;
   if(row.step===4){
    if(row.auto!=='dock'&&row.mode==='flight')await follow('F3');
   }
   else if(row.phase==='border'&&!row.transit)await follow('F3');
   else if(row.phase==='meet')await follow('F2');
   else if(row.phase==='travel'){
    if(row.approach)await follow('F3');else await form();
   }
   else if(row.phase==='fight'){
    if(process.env.HOLD_REPORT){
     await play.waitFor("obj()?.passageFoe&&dist(flight.pos,obj().pos)<1600",45000);
    }
    if(process.env.COVER){
     await roster();
     await press('livereturn:'+await read("passageShip('lead').id"));
     await press('flightcmd:cover');
     await play.waitFor("p.mission.passage.cover==='lead'");
     await play.wait(460);await save('cover');
     await press('flightcmd:report');
     assert.ok(await read("!flight.consolePage&&target()?.passageFoe&&passageOpponent(target())===passageShip('lead')"));
     await play.shot('reported');
    }
    if(process.env.COMPARE_TARGETS){
     // Let the screen separate from the carriers. R must follow the local
     // scope, even with the convoy's priority contact still in range.
     if(process.env.TAP){
      if(!await read('flight.consolePage'))await press('console:Helm');
      await press('console:Combat');
     }
     // A second pilot can overtake the first during paperControl's 210 ms
     // settle. Read the scope at the instant the real command completes.
     await read(`(()=>{
      const find=findTarget,mission=missionTarget;
      findTarget=function(...args){
       const result=find(...args);
       window.depotRanges=[target(),nearest(world.filter(radioThreat)),obj()].map(e=>
        [e?.passageRole,e&&Math.round(dist(flight.pos,e.pos))]);
       findTarget=find;
       return result;
      };
      missionTarget=function(...args){
       const result=mission(...args);
       window.depotPriority=target()===obj()&&target()?.passageFoe;
       missionTarget=mission;
       return result;
      };
      return true;
     })()`);
     await play.waitFor(`(()=>{
      const near=nearest(world.filter(radioThreat)),order=obj();
      return near?.passageFoe&&order?.passageFoe&&dist(near.pos,flight.pos)+250<dist(order.pos,flight.pos);
     })()`,45000);
     if(process.env.TAP)await press('flightcmd:KeyR','.flight-console');
     else await play.tap('KeyR');
     const ranges=await read('window.depotRanges');
     play.note('Selected, scope and convoy '+JSON.stringify(ranges));
     assert.ok(ranges?.every(([role])=>role?.startsWith('raider')));
     assert.deepEqual(ranges[0],ranges[1]);
     assert.notEqual(ranges[0][0],ranges[2][0]);
     await play.shot('nearest');
     await go('KeyN');
     assert.ok(await read('window.depotPriority'));
     await play.shot('priority');
     assert.ok(await read("currentManeuver()==='wing'"));
     const mark=await read('target().id');
     if(process.env.TAP){
      assert.equal(await read(`document.querySelector('.flight-console [data-action="flightcmd:F4"]').textContent`),'Break away');
      await press('flightcmd:F4','.flight-console');
     }else await play.tap('F4');
     assert.ok(await read("currentManeuver()==='manual'&&target()?.id==="+mark));
     await play.shot('free');
     play.assertNoErrors();return;
    }
    if(process.env.TAP){
     assert.ok(await read("p.passageScanned&&bandContacts('Convoy').length===3"));
     break;
    }
    // A distant objective can draw the escort kilometres out of position.
    // Give the caller time to identify an inbound run before breaking away.
    if(process.env.HOLD_SLOT){
     await play.waitFor("obj()?.passageFoe&&dist(flight.pos,obj().pos)<800",45000);
     await play.shot('inbound-run');
    }
    if(process.env.BREAK_SLOT&&await read("currentManeuver()==='wing'")){
     await play.tap('F4');
     await play.waitFor("currentManeuver()==='manual'");
    }
    let clear=false,report=0;
    const stats=await fly(play,{maxMs:270000,tickMs:process.env.HOLD_REPORT?60:120,noBurn:!!process.env.BREAK_SLOT,until:()=>clear,wantTarget:s=>s.tg?.hostile,onTick:async(s,stats)=>{
     const [phase,priority,closing,attacking]=await read("[p.mission?.passage?.phase,objectiveId,!!obj()?.passageFoe&&!!passageOpponent(obj()),!!target()?.passageFoe&&!!passageOpponent(target())]");
     clear=phase!=='fight';
     // When a marked inbound goes down, the scope can select a nearby
     // fighter automatically. Return to a carrier attacker in that case.
     const switchMark=process.env.HOLD_REPORT?!attacking:s.tg?.dist>550;
     if(!clear&&s.tg?.id!==priority&&(!s.tg?.hostile||switchMark&&closing&&Date.now()>report)){
      await play.tap('KeyN');report=Date.now()+3200;
     }
     if(stats.ticks%70===0)play.note(JSON.stringify([s.hull,s.shield,s.tg?.name,
      await read(`[p.mission?.passage?.age,world.filter(e=>e.passageRole&&!e.dead).map(e=>[e.passageRole,Math.ceil(e.health),Math.ceil(e.shield),passageOpponent(e)?.passageRole,Math.round(dist(e.pos,flight.pos))])]`)]));
    }});
    play.note(JSON.stringify(stats));
    assert.ok(clear,'Convoy did not clear the depot');
    if(process.env.RETRY_DEPOT){
     assert.ok(await read("mode==='flight'&&!p.mission.passage.depotTape&&!p.mission.passage.depotLoss&&p.mission.passage.mark===5"));
     await save('clear');
     await play.loadSave(play.output+'/clear.json');
     assert.ok(await read("mode==='flight'&&p.mission.passage.phase==='travel'&&!!passageShip('lead')&&!world.some(e=>e.passageFoe&&!e.dead)"));
     await play.shot('clear-resumed');
     play.assertNoErrors();return;
    }
   }
  }
  if(row.phase==='travel'&&await read("passageScanCandidate()&&inInspectionRange(passageScanCandidate())"))await scan();
  await play.wait(650);
 }
 assert.deepEqual(await read('[p.weighHouse,p.rellStatement]'),account);
 if(process.env.TAP)assert.equal(await read('p.mission.passage.phase'),'fight');
 else{
  if(process.env.RELOAD_BERTH)assert.ok(checked);
  assert.ok(await read("p.port==='Willard Research Station'&&!!p.passageArrival"));
  await save('arrival');
  const reply=account[1].signed?'listen':'read';
  await press('freightdesk:'+reply);await save('statement');
  await press('freightdesk:continue');await save('receipt');
  assert.equal(await read('p.passageStatement'),reply);
  if(process.env.RELAUNCH){
   await play.loadSave(play.output+'/receipt.json');
   await press('launch');
   await play.waitFor('p.heardFreightReceipt',45000);
   assert.equal(await read('p.mission.sunwardFlight.air'),reply==='read'?'filed':'kept');
   await save('acknowledged');
   await play.waitFor("p.mission.sunwardFlight.air==='launch'",20000);
   assert.deepEqual(await read('[p.weighHouse,p.rellStatement]'),account);
  }
 }
 play.assertNoErrors();
}
