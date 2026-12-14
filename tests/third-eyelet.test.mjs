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
for(const [line,payment,detail] of [
 ['stub',{sent:'fare',collected:true,readStub:true,disclosure:'count'},'wrapped around a cup'],
 ['spoon',{sent:'desk',ticket:'supper',post:true},'sends back the spoon'],
 ['rubbing',{sent:'desk',ticket:'return',post:true},'rubbing of a brass token']
]){
 test('Rook recalls the '+line+' across Continue and the clerk confirms the claim without publishing the colour',()=>{
  const run=eyeletPilot(false);
  run(`p.weighHouse=${JSON.stringify(payment)};choose('shoes');advance();advance();choose('hole-R3');choose('send');reload()`);
  assert.equal(run('p.mission.eyeletLine'),line);
  assert.ok(run(`ui.textContent?.includes('${detail}')||ui.innerHTML.includes('${detail}')`));
  assert.ok(run("VoiceBank.clips[VoiceBank.key(eyeletLines[p.mission.eyeletLine][1],'Elias Rook')]"));
  assert.ok(run("!eyeletDrawing().includes('Green cord')&&!eyeletDrawing().includes('RETURNED')"));
  assert.equal(run('p.eyelet.choice'),payment.sent==='fare'?'fare':'send');
  run("advance();const promised=p.mission.eyeletLine;advance();goHome();doAction('eyelet:open');reload();stationPage('bar')");
  assert.ok(run("promised==='promise'&&p.eyelet.answer==='home'&&eyeletLog().includes('Green cord')&&eyeletLog().includes('RETURNED')&&!eyeletLog().includes('Unclaimed pair')"));
  assert.deepEqual(JSON.parse(run('JSON.stringify(p.weighHouse)')),payment);
 });
}
test('the private envelope has to be opened before the matching claim and never overwrites a stored reply',()=>{
 const run=eyeletPilot(false);
 run("p.weighHouse={sent:'desk',ticket:'supper'};choose('shoes');advance();advance();choose('hole-R3');choose('send')");
 assert.equal(run('p.mission.eyeletLine'),'send');
 run("advance();advance();goHome();doAction('eyelet:open')");
 assert.ok(run("!p.eyelet.answer&&eyeletDesk().includes('postmark')&&!eyeletDesk().includes('eyelet:open')"));
 run("doAction('brass:post');doAction('eyelet:open')");
 assert.equal(run('p.eyelet.answer'),'home');
 run("p.eyelet.answer='queue';reload();stationPage('bar');doAction('eyelet:open')");
 assert.ok(run("p.eyelet.answer==='queue'&&eyeletDrawing().includes('blue umbrella')"));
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

test('one notebook entry follows the carbon home and only records a side once it is legible',()=>{
 const run=eyeletPilot(true);
 run("const sheets=()=>Object.values(p.notebook).filter(e=>e.id===shoeDrawingId).length;choose('shoes');advance();advance();choose('hole-R3');notebookReconcile()");
 assert.equal(run('sheets()'),0);
 run("choose('send');advance();advance();goHome();openPage('log');doAction('eyelet:inspect')");
 assert.ok(run("sheets()===1&&page==='notebook'&&shoeEdition()==='sent'&&!shoeDrawingNote().includes('green cord')"));
 run("counter.view={key:shoeDrawingId+'-sent',turn:{}};counter.heading=Math.PI;counter.tilt=0;readShoeDrawing()");
 assert.ok(run('!p.eyelet.verso'));
 run('delete counter.view.turn;readShoeDrawing()');
 assert.ok(run("p.eyelet.verso==='sent'&&shoeDrawingNote().includes('lunch')"));
 run("goHome();doAction('weigh:stub');doAction('eyelet:open');doAction('eyelet:inspect');readShoeDrawing()");
 assert.ok(run("p.eyelet.verso==='sent'&&shoeEdition()==='home'&&!shoeDrawingNote().includes('lunch')&&shoeDrawingNote().includes('writing on the back')"));
 run("counter.view={key:shoeDrawingId+'-home'};counter.heading=Math.PI;counter.tilt=0;readShoeDrawing();p.notebook={};reload();notebookReconcile();notebookReconcile()");
 assert.ok(run("sheets()===1&&p.eyelet.verso==='home'&&shoeDrawingNote().includes('one leg')"));
});
test('the returned sketch has a real opening at the marked eyelet and cord above both paper faces',()=>{
 const run=eyeletPilot(false);
 run(`const claimed=Landmarks.shoeDrawing('home'),copy=Landmarks.shoeDrawing('sent'),
  center=paperPoint([shoePunch.x,shoePunch.y],0);`);
 assert.ok(run("claimed.surfaceAtlas==='paper/shoes-home'&&copy.surfaceAtlas==='paper/shoes-sent'&&claimed.p.length>copy.p.length"));
 assert.ok(run(`claimed.uv.every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&claimed.p.every(Number.isFinite)`));
 assert.ok(run(`(()=>{
  let hi=-Infinity,lo=Infinity,near=Infinity;
  for(let i=0;i<claimed.p.length;i+=3){
   const [x,y,z]=V.sub(claimed.p.slice(i,i+3),center);
   const radius=232*Math.hypot(x,y);
   if(i/3*2<claimed.uv.length)near=Math.min(near,radius);
   else if(radius<9){hi=Math.max(hi,z);lo=Math.min(lo,z)}
  }
  return near>=shoePunch.r-1.1&&near<=shoePunch.r+1.1&&lo<-.03&&hi>.03;
 })()`));
});
