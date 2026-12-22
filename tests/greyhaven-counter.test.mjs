import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function enter(inquiry,reply){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');
  Object.assign(p,{system:'Leeds',port:'Leeds',chapter:3,greyhavenSurvey:1,
   lanternInquiry:${JSON.stringify(inquiry)},wardLaunch:{sent:true,patched:5,mask:5}});
  if(p.lanternInquiry?.relay==='hoist')p.wardLaunch.answered=true;
  p.mission={source:'story',index:3,step:7,n:0,departureRevision:2,system:p.system,
   greyhavenArrival:{calls:[],heard:[],clearance:true}};
  const wages=p.credits+25000;
  const resume=()=>{const saved=JSON.stringify(p);readStore=()=>JSON.parse(saved);startPilot('classic')};
  spawnLocal();stationPage('concourse');`);
 assert.ok(run('!p.tobinGift&&p.credits===wages-25000'));
 run(`stationPage('refuge');
  for(let i=0;i<3;i++)outlawRoomAction('next');
  outlawRoomAction('${reply}');resume();`);
 assert.equal(run('p.tobinReply'),reply);
 assert.ok(run('p.tobinGift&&p.credits===wages&&!p.lanternInquiry?.delivered'));
 run(`for(let i=0;i<12&&!p.mission.tobinBench.offered;i++)outlawRoomAction('next')`);
 assert.ok(run('p.mission.tobinBench.offered'));
 return run;
}

for(const [route,label] of [['hoist','Earlier at Lantern'],['held','Recovered wire'],['carry','Sealed enquiry'],['none','']]){
 test('Greyhaven counter keeps one payment and the correct private note · '+route,()=>{
  const inquiry=route==='none'?null:route==='carry'?{route,crews:3}:{route:'wire',crews:3,relay:route};
  const run=enter(inquiry,route==='held'||route==='carry'?'quiet':'tell');
  const caption=run('ui.innerHTML');
  if(label){
   assert.ok(caption.includes(label));
   assert.match(caption,/Ada.*cook.*twins/);
   assert.doesNotMatch(caption,/boots/);
  }else assert.doesNotMatch(caption,/lantern-slip|Els Venn|Three taps/);
  if(route==='hoist'){
   assert.equal(run('p.lanternInquiry.relay'),'hoist');
   assert.match(caption,/lookout slipped a reply/);
   assert.doesNotMatch(caption,/Tobin found the rest/);
  }
  if(route==='held'||route==='carry'){
   assert.match(caption,route==='held'?/Tobin found the rest/:/Els Venn/);
  }
  run("outlawRoomAction('tin')");
  assert.doesNotMatch(run('ui.innerHTML'),/lantern-slip/);
  run("outlawRoomAction('tin');resume()");
  assert.equal(run('ui.innerHTML'),caption);
  run("for(let i=0;i<12&&outlawRoom();i++)outlawRoomAction('next');resume()");
  assert.ok(run("p.credits===wages&&lastPortTab==='outfit'"));
  assert.equal(run('p.log.filter(line=>line.includes("first engine rebuild")).length'),1);
 });
}
