import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function briefing(){
 const {run}=game({storage:new Map()});
 run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,
  wardRecorder:'Vigil',downriverBoats:{escaped:[0,2,1],lost:[]},credits:45000});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 const visit=()=>stationPage('wardVisit');
 const to=key=>{for(let i=0;i<28&&lairLine('offer')!==key;i++)lairAction('next');return lairLine('offer')};
 const reopen=()=>{save();startPilot('classic')};
 let media=null,offset=null,playing=false;
 AudioDeck.recordedTime=()=>media;AudioDeck.isSpeaking=()=>playing;
 AudioDeck.speak=(line,actor,age=0)=>offset=age;
 const wait=()=>{for(let i=0;i<1800;i++)updateLairDialogue(.05)};`);
 return run;
}
test('the watch mess resumes its recording and never chooses for the pilot',()=>{
 const r=briefing();
 assert.equal(r("p.messCue.key"),'messChair');
 r("stationPage('concourse');doAction('dock:wardVisit')");
 assert.equal(r("p.messCue.key"),'seal');
 assert.equal(r("media=4.21;reopen();offset"),4.21);
 assert.equal(r("playing=true;media=null;wait();p.messCue.key"),'seal');
 assert.equal(r("playing=false;wait();p.messCue.key"),'messDebt');
 assert.equal(r("offset=null;reopen();offset"),null);
 for(const key of ['messSignature','cupHome','offer']){
  if(key==='offer')r("lairAction('next');doAction('dock:lair')");else r("lairAction('next')");
  assert.equal(r("wait();p.messCue.key"),key);
  assert.equal(r("offset=null;reopen();wait();p.messCue.key"),key);
  assert.equal(r("offset"),null);
 }
 assert.ok(r("!p.mission&&p.wardOrder.cup.route==='desk'"));
 assert.equal(r("lairAction('sign');wait();p.messCue.key"),'aboard');
 assert.equal(r("reopen();wait();p.mission.step"),0);
 assert.ok(r("lairAction('next');p.mission.step===1&&!p.messCue&&p.system==='Omicron Beta'"));
});
test('before signing, the crew flags a stock bank that cannot beat the timer and clears a refit',()=>{
 const r=briefing();
 assert.match(r("to('offer');ui.innerHTML"),/21 min of direct hits.*10 min/);
 assert.equal(r("Object.assign(p,{ship:56,mounts:[172,3,4,54],reactor:5});plasmaFirepower(forwardGunTrial(),plasmaLoadout())"),'');
});
test('a dealer visit previews a launcher, then a separate ammunition order at the actual price',()=>{
 const r=briefing();
 assert.equal(r("to('offer');plasmaLoadout().index"),8);
 assert.match(r("ui.innerHTML"),/Starbreaker.*26,110/);
 assert.ok(r("lairAction('later');lastPortTab==='outfit'&&counter.selected.launcher===8&&p.credits===45000&&!p.messCue"));
 assert.ok(r("doAction('transact');p.secondary===8&&p.missiles===0&&p.credits===37540"));
 assert.ok(r("stationPage('bar');to('offer');lairAction('sign');to('aboard');lairAction('next');ui.innerHTML.includes('plasmaKit')"));
 assert.ok(r("doAction('plasmaKit');ammoDesk.id==='launcher/8'&&ammoDesk.quantity===50&&!ammoDesk.selling&&p.credits===37540"));
 assert.ok(r("doAction('ammotrade');p.missiles===50&&p.credits===18890"));
 assert.ok(r("stationPage('concourse');!ui.innerHTML.includes('plasmaKit')&&ui.innerHTML.includes('50/50 torpedoes')"));
});
test('a stowed launcher and a partial magazine reduce the estimate without spending credits',()=>{
 const r=briefing();
 assert.ok(r(`p.launcherOwned.push(8);p.ammo={8:49};p.credits=100;to('offer');
  const kit=plasmaLoadout();kit.index===8&&kit.missing===1&&kit.held&&!kit.fitted`));
 assert.match(r('kit.note'),/Starbreaker.*49\/50.*373.*273/);
 assert.ok(r("lairAction('later');counter.stock==='hold'&&counter.selected.launcher===8&&p.credits===100"));
});

test('a restricted warhead shows the actual dealer restriction instead of a quote',()=>{
 const r=briefing();
 assert.match(r("p.launcherOwned.push(9);p.ammo={9:49};p.credits=100;plasmaLoadout().note"),/Noonday Bell.*49\/50.*rank 30 required/);
});

const mess=run=>run("ui.innerHTML.replace(/<[^>]*>/g,' ')");
test('chapter 12 opens with Kade taking her chair, and the evening with Ward stays an optional visit',()=>{
 const r=briefing();
 assert.equal(r("lairLine('offer')"),'messChair');
 assert.match(mess(r),/That chair’s mine/);
 r("stationPage('concourse')");
 assert.match(mess(r),/Join Ward in the mess/);
 assert.match(mess(r),/Optional visit\s+The old work order\s+Spend the evening watch with Ward/);
 // Sign without the visit. Ward still writes the condition on the back.
 r("doAction('dock:lair');to('offer');lairAction('sign');to('messList')");
 assert.equal(r('wardOrderLog()'),'');
 r("lairAction('next')");
 assert.match(r('ui.innerHTML'),/Guarantee.*Stay by the door/s);
 // The visit is still open until the carrier sails.
 r("reopen();stationPage('concourse');doAction('dock:wardVisit')");
 assert.equal(r("lairRoom()+'/'+lairLine('visit')+'/'+p.mission.lairLine"),'visit/seal/messReceipt');
 r("while(lairRoom()==='visit')lairAction('next')");
 assert.ok(r("p.wardHeard&&lastPortTab==='concourse'&&p.mission.lairLine==='messReceipt'"));
 assert.doesNotMatch(mess(r),/Optional visit/);
 r("doAction('dock:lair');to('aboard');lairAction('next')");
 assert.ok(r("p.mission.step===1&&p.system==='Omicron Beta'&&!wardVisitAvailable()"));
});
test('every line of the optional visit survives a reload, and leaving it keeps the place',()=>{
 const r=briefing();
 r("stationPage('concourse');doAction('dock:wardVisit')");
 for(const key of ['seal','glass','messSlip','messDebt','messSignature','bunk','pay','messSide','messMugs','cupHome']){
  assert.equal(r("reopen();lairRoom()+'/'+lairLine('visit')"),'visit/'+key);
  assert.equal(r("doAction('dock:concourse');doAction('dock:lair');lairLine(lairRoom())"),'messChair');
  assert.equal(r("doAction('dock:concourse');doAction('dock:wardVisit');lairLine(lairRoom())"),key);
  r("lairAction('next')");
 }
 assert.ok(r("p.wardHeard&&p.wardOrder.guarantee&&p.wardOrder.cup.route==='desk'"));
});
test('an older save resumes the evening on its line, or keeps it as already heard',()=>{
 for(const key of ['seal','messDebt','messSignature','messMugs','cupHome']){
  const r=briefing();
  r(`delete p.messRevision;p.lairVisit='offer';p.lairBookmark='${key}';reopen()`);
  assert.equal(r("lairRoom()+'/'+lairLine('visit')"),'visit/'+key);
  assert.equal(r("while(lairRoom()==='visit')lairAction('next');doAction('dock:lair');lairLine('offer')"),'messChair');
 }
 for(const state of ["p.lairBookmark='messTerms'","p.lairDeferred=true;p.lairBookmark='messRefit'"]){
  const r=briefing(),key=r(`delete p.messRevision;${state};p.lairBookmark`);
  assert.equal(r("reopen();lairLine('offer')"),key);
  assert.ok(r("p.wardHeard&&!wardVisitAvailable()"));
 }
});
test('a pilot who signed broke can take the carrier back, earn a refit and sign again',()=>{
 const r=briefing();
 r("p.credits=0;to('offer');lairAction('sign');to('aboard');lairAction('next');stationPage('concourse')");
 assert.equal(r('p.system'),'Omicron Beta');
 assert.match(mess(r),/Go back to New York and earn a refit/);
 r("doAction('lairstanddown')");
 assert.ok(r("!p.mission&&p.system==='New York'&&p.port===ferryName&&world.some(e=>e.name===ferryName)"));
 assert.equal(r("reopen();p.system"),'New York');
 assert.ok(r("!p.mission&&lairCarrierSystem()==='New York'"));
 // The invitation stands, and a single dealer Lance beats the clock.
 r("p.credits=1490;const lance=U.guns.findIndex(g=>g.name==='Violet Lance I');stationPage('outfit');doAction('armtab:guns');doAction('stock:dealer');doAction('pickware:'+lance);doAction('transact');doAction('fit:add')");
 assert.equal(r('p.credits'),0);
 assert.equal(r('plasmaFirepower(forwardGunTrial(),plasmaLoadout())'),'');
 r("doAction('dock:lair');to('offer');lairAction('sign');to('aboard');lairAction('next')");
 assert.ok(r("p.system==='Omicron Beta'&&p.mission.step===1"));
 // Nothing to go back for once the bank can finish the job.
 assert.doesNotMatch(mess(r),/earn a refit/);
 assert.equal(r('standDownPlasma()'),false);
});
test('Ward’s work order leads a stock ship to one gun that beats the clock, bought and fitted from its card',()=>{
 const r=briefing();
 r("p.credits=21400;to('offer');lairAction('sign');to('aboard');lairAction('next');stationPage('concourse')");
 assert.match(r('ui.innerHTML'),/21 min of direct hits/);
 const pick=r('outboundGunCheck().index');
 assert.match(r('ui.innerHTML'),new RegExp('checkgun:'+pick));
 r("doAction('checkgun:"+pick+"');doAction('transact');doAction('fit:add')");
 assert.match(r('ui.innerHTML'),/Return to flight orders/);
 r("doAction('dock:concourse')");
 assert.equal(r('plasmaFirepower(forwardGunTrial(),plasmaLoadout())'),'');
 assert.doesNotMatch(r('ui.innerHTML'),/min of direct hits|earn a refit/);
});
