import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// Start at the freight handover. Fast-forward distances and defeat the
// attackers at each encounter. Use actual decisions, calls and receipts.
function freight(arrival,scan,statement){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
  const takes=[];
  AudioDeck.speak=(line,speaker)=>takes.push(line);
  p=newPilot('classic');
  Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1,borderSurvey:1,
   passageArrival:'${arrival}',passageScanned:${scan}});
  p.mission={source:'story',index:2,n:0,system:p.system,willardRevision:7,
   step:ClassicStory[2].steps.findIndex(st=>st.convoyStop),
   passage:{phase:'hold',stationOrders:true,poses:{},lost:[],calls:[]}};
  spawnLocal();enterFlight();dockAt(defenseStation());
  const again=()=>{save();startPilot('classic')};
  const ticks=n=>{for(let i=0;i<n;i++){updateRadio(.1);updateSunwardFlight(.1)}};
  const table=k=>doAction('captain:'+k);
  const release=()=>{doAction('freightdesk:continue');again();finishLaunch()};
  doAction('freightdesk:${statement}');`);
 return run;
}
function intercept(run){
 run(`flight.pos=V.add(returnPorts().port.pos,[0,6501,0]);ticks(280);
  for(const i of [2,0,1]){doAction('sync:'+i);ticks(21)}
  ticks(160);
  for(const e of returnFighters())hurt(e,1e5,1e5,'kinetic',false);
  ticks(1);`);
 assert.ok(run("sunwardFlight().phase==='report'&&p.greyfinTrace"));
}
function meeting(run){
 run(`const sitDown=()=>{
   const port=returnPorts().moon;
   flight.pos=V.add(port.pos,[0,4300,0]);
   returnShip('kade').pos=V.add(flight.pos,[90,0,0]);
   for(let i=0;step().kind==='returnPatrol'&&i<1700;i++)ticks(1);
   dockAt(port);table('open');
   table('attach');table('next');table('next');
   table('clock-'+p.greyfinTrace.readings.indexOf('−11:00'));
   table('next');table('next');table('next');
  };sitDown()`);
 assert.ok(run("p.greyfinTrace.signed&&!p.greyfinRecord&&captainSequence()[p.mission.captainLine]==='brief'"));
}

for(const [arrival,scan,key,receipt] of [
 ['both',true,'scan','correction under her license'],
 ['leader',true,'lastScan','Iona’s sister'],
 ['both',false,'iona','Captain Iona'],
 ['leader',false,'alder','yard notice']
]){
 test('Greyfin keeps the '+key+' exhibit from the table through the relief register',()=>{
  const run=freight(arrival,scan,scan?'read':'listen');
  run('release()');
  intercept(run);meeting(run);
  assert.ok(run(`takes.includes(passageDeskLines.${scan?'filed':'kept'}[1])`));
  assert.ok(run("ui.innerHTML.includes('captain:attach')"));
  run(`const count=takes.length;table('attach');table('attach')`);
  assert.equal(run('p.greyfinRecord'),key);
  assert.ok(run("count===takes.length&&p.log.filter(t=>t.includes('Strider signed for my copy')).length===1"));
  run('again()');
  assert.ok(run("ui.innerHTML.includes('Copy signed for')&&!ui.innerHTML.includes('captain:attach')"));
  run(`for(let i=0;i<12&&step().captainMeeting;i++)
    table(captainSequence()[p.mission.captainLine]==='offer'?'duty':'next');
   finishLaunch();const fleet=sunwardFlight();fleet.phase='relief';fleet.calls=[];fleet.air=null;
   flight.pos=V.add(defenseStation().pos,[0,1400,0]);
   returnShip('cruiser0').pos=V.add(flight.pos,[50,0,0]);
   updateSunwardFlight(.01);updateDefense(.01);updateDefense(60);
   for(const e of defenseHostiles())hurt(e,1e6,1e6,'pulse',false);
   updateDefense(.01);
   for(let i=0;i<350&&p.mission;i++){updateRadio(.5);updateDefense(.5)}
   again()`);
  assert.ok(run("!p.mission&&p.paleWatch.balance===3000"));
  assert.ok(run(`paleWatchLog().includes('${receipt}')&&paleWatchDesk().includes('signed clock strip')`));
  run(`p.port='Willard Research Station';spawnLocal();stationPage('concourse');
   doAction('dock:paleWatch');doAction('palecopy:yard');again()`);
  assert.ok(run(`p.paleWatch.copy==='yard'&&paleWatchLog().includes('${receipt}')`));
 });
}

test('a pending scan cannot be passed off as certified and a skipped handoff stays private',()=>{
 const run=freight('leader',true,'read');
 run('finishLaunch()');
 intercept(run);meeting(run);
 run("table('attach')");
 assert.ok(run("!p.greyfinRecord&&!ui.innerHTML.includes('captain:attach')&&!takes.includes(passageDeskLines.filed[1])"));
 const other=freight('both',true,'listen');
 other('release()');intercept(other);meeting(other);
 assert.equal(other('captainFreightRecord()'),'iona');
 other("table('next');table('attach');again()");
 assert.ok(other("!p.greyfinRecord&&!greyfinFreightReceipt()"));
});

test('stopping at 7 km after the last report offers a working berth request instead of waiting forever',()=>{
 const run=freight('leader',false,'listen');
 run('release()');intercept(run);
 run(`flight.pos=V.add(returnPorts().moon.pos,[0,7000,0]);returnShip('kade').pos=V.add(flight.pos,[90,0,0]);ticks(1300);again()`);
 assert.match(run("assignmentText()"),/4.5 km.*Dock/);
 run(`const request=()=>doAction(passageHelmControl().action);
  if(passageHelmControl()?.key==='KeyN')request();request();again();`);
 assert.ok(run("flight.berthQueued&&getE(flight.auto)===returnPorts().moon"));
 assert.match(run('assignmentText()'),/berth queued/);
});
