import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('older approaches retain their assigned carrier through landing, then settle and transfer its passengers once',()=>{
 for(const [revision,system,promise,advance,balance,commission] of [
  [1,'Hamburg',null,0,0,10000],[null,'Frankfurt',null,3000,4000,17000],
  [null,'Frankfurt',19000,4000,5000,19000],[2,'Hamburg',null,6000,7000,13000]]){
  const {run}=game();run(`mountViewer=()=>{};renderer.card=()=>{};p=newPilot('classic');
   p.chapter=9;p.system=${JSON.stringify(system)};p.port=null;p.credits=3400;p.kesselPlans='Rook';
   p.rep['The Order']=17;p.rep.Nomads=2;p.mission={source:'story',index:9,n:0,
    system:p.system,step:${revision===null?3:12},kesselRevision:${revision},legacyReward:${promise},
    advancePaid:${advance},balancePaid:${balance}};
   save();startPilot('classic');const originalSystem=p.system,originalCash=p.credits;
   const carrier=laneRoutePort(ferryName),outside=[p.port,!!p.ferryCrossed,p.rep['The Order'],p.rep.Nomads];
   flight.pos=berthFrame(carrier).exit.slice();flight.vel=[0,0,0];maneuver('dock',carrier);
   const sequence=flight.sequence.kind;finishApproach();
   doAction('dock:kessel');while(kesselCurrent('deck')!=='copies')doAction('kessel:next');
   doAction('kessel:next');save();startPilot('classic');doAction('dock:kessel');`);
  assert.equal(run('originalSystem'),system);
  assert.deepEqual(Array.from(run('outside')),[null,false,17,2]);
  assert.ok(run("sequence==='dock'&&p.system===originalSystem&&p.port===ferryName&&p.mission.tidalBoarded&&p.kesselPlans==='Vigil'"));
  assert.ok(run("p.rep['The Order']===90&&p.rep.Nomads===2&&p.credits===originalCash"));
  run(`while(p.mission&&kesselCurrent('deck')!=='invitation')doAction('kessel:next')`);
  assert.match(run('ui.innerHTML'),/Collect flight pay/);
  assert.match(run('assignmentText()'),/Stay aboard Night Ferry.*join Ward/);
  assert.ok(run("[kesselDeckTalk.invitation,rescueTalk.bunk].every(([actor,line])=>VoiceBank.clips[VoiceBank.key(line,actor)])"));
  run(`doAction('kessel:next')`);
  assert.ok(run("lastPortTab==='concourse'&&!vigilOfferPlaying()"));
  run("doAction('dock:president')");
  assert.ok(run("lastPortTab==='president'&&rescueLine('brief')==='bunk'"));
  run(`doAction('kessel:next');save();startPilot('classic')`);
  assert.equal(run('p.credits-originalCash'),commission-advance-balance);
  assert.equal(run('p.kesselCommission'),commission);
  assert.ok(run("p.chapter===10&&p.system==='Texas'&&p.port===ferryName&&p.ferryCrossed&&p.rep.Nomads===-90&&p.rep['The Order']===90"));
  assert.ok(run("p.campaignPorts.filter(e=>e.name===ferryName).length===1&&presidentialRoom()==='brief'"));
 }
});

test('restoring an occupied old debrief recognizes the first landing without moving the carrier',()=>{
 const {run}=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=ferryName;
 p.mission={source:'story',index:9,step:12,n:0,kesselRevision:1,kesselLine:'guns',system:p.system};
 p.campaignPorts=[{name:ferryName,system:p.system,type:'station',carrier:true}];const initial=p.credits;
 save();startPilot('classic');save();startPilot('classic');`);
 assert.ok(run("p.system==='Hamburg'&&p.port===ferryName&&!p.ferryCrossed&&p.credits===initial&&p.rep['The Order']===90&&kesselCurrent('deck')==='guns'"));
 assert.equal(run("p.reputationEvents.filter(e=>e.reason==='Landing aboard Night Ferry').length"),1);
});

test('a historical commission can be recovered while preserving the pilot’s later location, cargo and standings',()=>{
 for(const [label,total,delta] of [['0 cr',10000,10000],['4,400 cr',10000,5600],['17,000 cr',17000,0],['unknown',null,0],[null,null,0]]){
  const {run}=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=12;p.system='Colorado';p.port='Pueblo Station';p.credits=500;
   p.rep.Nomads=9;p.rep['The Order']=-24;p.cargo.Gold=3;
   p.log=['Completed · '+ClassicStory[8].title+' · Meridian Folio recovered',...Array(48).fill('Docked · Pueblo Station')];
   const label=${JSON.stringify(label)};if(label)p.log.push('Completed · '+ClassicStory[9].title+' · '+label);
   save();startPilot('classic');save();startPilot('classic')`);
  assert.equal(run('p.credits'),10500+delta);assert.equal(run('p.kesselCommission??null'),total);
  assert.ok(run("p.chapter===12&&p.system==='Colorado'&&p.port==='Pueblo Station'&&!p.ferryCrossed&&p.rep.Nomads===9&&p.rep['The Order']===-24&&p.cargo.Gold===3"));
 }
});

test('the plans stay with Hasumi for every outcome of the yard flight',()=>{
 const {run}=game();
 const art=key=>run('ferryDeckShot('+JSON.stringify(key)+').art');
 assert.equal(art('copies'),'night-ferry-deck');
 for(const key of ['signedFor','missing','remaining'])assert.equal(art(key),'night-ferry-sail-room');
 assert.equal(art('reunion'),'night-ferry-collar');
 assert.equal(art('was'),'night-ferry-isar');
 assert.equal(art('chair'),'night-ferry-pressure');
 assert.equal(art('rest'),'night-ferry-colonel');
 assert.ok(run("Object.keys(kesselDeckTalk).slice(5).every(key=>ferryDeckShot(key).art!=='night-ferry-deck'&&ferryDeckShot(key).alt)"));
});

test('Rook asks Orrel about the notice of his death, and a save on either side of it keeps its line',()=>{
 const {run}=game();run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=ferryName;
 p.mission={source:'story',index:9,step:12,n:0,kesselRevision:2,tidalBoarded:true,system:p.system};
 stationFerry(p.system);spawnLocal();stationPage('concourse');doAction('dock:kessel');`);
 const lines=Array.from(run("kesselLines('deck')")),at=lines.indexOf('notice');
 assert.deepEqual(lines.slice(at-1,at+2),['reunion','notice','namesake']);
 for(const key of [lines[at-1],'notice','namesake',lines[at+2]]){
  run(`p.mission.kesselLine='${key}';save();startPilot('classic');doAction('dock:kessel')`);
  assert.equal(run("kesselCurrent('deck')"),key);
 }
 run("p.mission.kesselLine='reunion';doAction('kessel:next')");
 assert.match(run('ui.innerHTML'),/The man they named was Silas Lonner/);
 run("doAction('kessel:next')");
 assert.match(run('ui.innerHTML'),/give him his own name back/);
 run("doAction('kessel:next')");
 assert.equal(run("kesselCurrent('deck')"),lines[at+2]);
});
