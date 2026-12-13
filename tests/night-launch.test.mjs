import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function visit(mask){
 const run=game(true);
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:3,system:'New York',port:'Beckford Research Station',paleWatch:{receiver:true}});
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),n:0,departureRevision:2,system:p.system,
   escapeFlight:{boats:[1,2,4].map(bit=>({aboard:!!(bit&${mask})}))}};
 const call=k=>beckfordAction(k);
 const reopen=()=>{const data=JSON.stringify(p);readStore=()=>JSON.parse(data);startPilot('classic')};
 spawnLocal();showBeckford();`);
 return run;
}

test('a pilot who left the boats cannot answer a call or block the lab visit',()=>{
 const run=visit(0);
 run("call('phone');call('advance');call('quiet')");
 assert.ok(run("!p.wardLaunch&&!p.mission.wardOpen&&!ui.innerHTML.includes('beckford:phone')&&!wardReport()"));
 run("call('next')");
 assert.equal(run('p.mission.labLine'),1);
});

test('the switchboard honors each combination of recovered boats and reopens on a live call',()=>{
 for(let mask=1;mask<8;mask++){
  const run=visit(mask);
  run("call('phone');call('advance');call('next');call('bench');call('warm');call('advance')");
  assert.ok(run("p.mission.wardOpen&&!p.mission.labLine&&!p.mission.labBench&&!p.wardLaunch.patched"));
  for(const [i,key] of ['quiet','level','warm'].entries()){
   if(!(mask&(1<<i)))continue;
   assert.equal(run("p.wardLaunch.selected"),i);
   run("call('advance');call('hang');reopen();call('phone')");
   assert.equal(run("p.wardLaunch.selected"),i);
   run("call('"+key+"');call('"+key+"');reopen();renderBeckfordLab(.12)");
   assert.equal(run("p.wardLaunch.patched"),mask&((1<<(i+1))-1));
   assert.equal(run("p.wardLaunch.line"),key);
   run("call('advance')");
  }
  assert.ok(run("p.wardLaunch.sent&&p.wardLaunch.line==='go'&&!p.wardLaunch.answered"));
  run("call('advance');reopen();call('again');call('advance');call('advance');call('phone');call('next')");
  assert.ok(run("p.mission.labLine===1&&!p.mission.wardOpen&&p.log.filter(l=>l.includes('agreed to take')).length===1"));
  assert.equal(run("p.resoluteBoatCrews"),mask.toString(2).split('1').length-1);
  for(let i=0;i<3;i++)assert.equal(run("wardReport().includes('Boat "+(i+1)+"')"),!!(mask&(1<<i)));
 }
});

test('a missed connection can be replayed and the board closes at the alarm',()=>{
 const run=visit(6);
 run("call('phone');call('advance');call('advance');call('quiet');call('advance');reopen()");
 assert.ok(run("p.wardLaunch.line==='wrong'&&!p.wardLaunch.patched"));
 run("call('again');call('level');call('hang');p.mission.labLine=beckfordLines().length-beckfordTalk.alarm.length;showBeckford();call('phone')");
 assert.ok(run("!p.mission.wardOpen&&!p.wardLaunch.sent&&!ui.innerHTML.includes('beckford:phone')&&wardReport().includes('Boat 2')"));
});
