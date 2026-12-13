import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function eyeletPilot(fare){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=2;p.system='California';p.port='California Minor';
 p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.captainMeeting),n:0,system:p.system,willardRevision:6};
 if(${fare})p.weighHouse={counted:true,sent:'fare',disclosure:'private'};
 spawnLocal();stationPage('bar');captainAction('open');
 const choose=k=>doAction('captain:'+k),advance=()=>choose('next');
 const reload=()=>{save();startPilot('classic')};
 const goHome=()=>{p.mission=null;p.port='Manhattan';p.system='New York';p.chapter=3;spawnLocal();stationPage('bar')};
 for(let i=0;i<4;i++)advance();`);
 return run;
}
test('Strider waits on the same page through a torn eyelet, a reload and a return from the concourse',()=>{
 const run=eyeletPilot(true);
 run(`choose('hole-R3');choose('send');choose('shoes');advance();advance();choose('hole-L3');advance();reload()`);
 assert.ok(run("lastPortTab==='captain'&&p.mission.missedEyelet==='L3'&&ui.innerHTML.includes('His left shoe')&&!p.eyelet"));
 run("choose('hole-R1');doAction('dock:concourse');choose('hole-R3');choose('open')");
 assert.ok(run("p.mission.eyeletLine==='mark'&&ui.innerHTML.includes('Two brass rings')"));
 run("choose('hole-R3');advance();reload()");
 assert.ok(run("p.mission.eyeletLine==='proof'&&ui.innerHTML.includes('captain:pocket')&&!ui.innerHTML.includes('green cord')"));
 run("choose('send');choose('pocket');reload();advance();advance()");
 assert.ok(run("p.eyelet.choice==='fare'&&p.weighHouse.disclosure==='private'&&captainSequence()[p.mission.captainLine]==='brief'&&!p.striderReply"));
 run("advance();choose('freedom');goHome();doAction('eyelet:open')");
 assert.ok(run("!p.eyelet.answer&&p.striderReply==='freedom'&&ui.innerHTML.includes('unroll the stub')"));
 run("doAction('weigh:stub');doAction('eyelet:open');reload();stationPage('bar')");
 assert.ok(run("p.eyelet.answer==='home'&&eyeletLog().includes('mend the other shoe')&&ui.innerHTML.includes('lace-reply')"));
});
test('the unclaimed pair and Strider’s pencil lead to different pages in his daughter’s book',()=>{
 for(const choice of ['pocket','send']){
  const run=eyeletPilot(false);
  run(`choose('shoes');advance();advance();choose('hole-R3');choose('${choice}');advance();advance();goHome();doAction('eyelet:open')`);
  assert.ok(run(choice==='send'?"p.eyelet.answer==='queue'&&eyeletLog().includes('blue umbrella')":"!p.eyelet.answer&&!ui.innerHTML.includes('eyelet:open')"));
  run(`p.chapter=11;p.greyfinPost='waiting';stationPage('concourse');doAction('greyfinPost:open')`);
  assert.match(run('ui.innerHTML'),/Write about the umbrellas/);
  run("doAction('greyfinPost:eyelet');doAction('greyfinPost:cap');reload()");
  assert.ok(run("p.greyfinPost==='eyelet'&&!greyfinInvitation()&&greyfinPostLog().includes('umbrellas')"));
  assert.match(run('greyfinMemory()'),choice==='send'?/stand in line/:/pencil/);
 }
});
test('putting down the pencil continues the meeting and leaves the old family letter unchanged',()=>{
 const run=eyeletPilot(false);
 run("choose('shoes');advance();advance();choose('hole-R2');choose('leave')");
 assert.ok(run("!p.mission.missedEyelet&&!p.mission.eyeletLine&&!p.eyelet&&p.mission.captainLine===4"));
 run("goHome();p.chapter=11;p.greyfinPost='open';stationPage('concourse');doAction('greyfinPost:eyelet')");
 assert.ok(run("p.greyfinPost==='open'&&!ui.innerHTML.includes('greyfinPost:eyelet')&&!eyeletLog()"));
});
