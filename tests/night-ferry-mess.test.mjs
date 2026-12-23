import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function briefing(){
 const {run}=game({storage:new Map()});
 run(`mountViewer=renderPortVista=()=>{};ui.querySelector=()=>null;
 p=newPilot('classic');Object.assign(p,{chapter:11,rank:19,system:'New York',port:ferryName,
  wardRecorder:'Vigil',downriverBoats:{escaped:[0,2,1],lost:[]},credits:45000});
 stationFerry(p.system);spawnLocal();stationPage('bar');
 const to=key=>{for(let i=0;i<28&&lairLine('offer')!==key;i++)lairAction('next');return lairLine('offer')};
 const reopen=()=>{save();startPilot('classic')};
 let media=null,offset=null,playing=false;
 AudioDeck.recordedTime=()=>media;AudioDeck.isSpeaking=()=>playing;
 AudioDeck.speak=(line,actor,age=0)=>offset=age;
 const wait=()=>{for(let i=0;i<1800;i++)updateMessDialogue(.05)};`);
 return run;
}
test('the watch mess resumes its recording and never chooses for the pilot',()=>{
 const r=briefing();
 assert.equal(r("p.messCue.key"),'seal');
 assert.equal(r("media=4.21;reopen();offset"),4.21);
 assert.equal(r("playing=true;media=null;wait();p.messCue.key"),'seal');
 assert.equal(r("playing=false;wait();p.messCue.key"),'messDebt');
 assert.equal(r("offset=null;reopen();offset"),null);
 for(const key of ['messSignature','cupHome','offer']){
  assert.equal(r("lairAction('next');wait();p.messCue.key"),key);
  assert.equal(r("offset=null;reopen();wait();p.messCue.key"),key);
  assert.equal(r("offset"),null);
 }
 assert.ok(r("!p.mission&&p.wardOrder.cup.route==='desk'"));
 assert.equal(r("lairAction('sign');wait();p.messCue.key"),'aboard');
 assert.equal(r("reopen();wait();p.mission.step"),0);
 assert.ok(r("lairAction('next');p.mission.step===1&&!p.messCue&&p.system==='Omicron Beta'"));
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
