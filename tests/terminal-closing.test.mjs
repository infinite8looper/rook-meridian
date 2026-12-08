import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flight(setup=''){
 const g=game();
 g.run(`mountViewer=()=>{};renderPortVista=()=>{};
 const base=p.credits,issuer='Manhattan',seal='CT-14586';let confirmations=[],reports=[];
 notify=text=>reports.push(text);
 function job(type){
  const steps=type==='return'?arrestSteps(0,p.system,issuer,p.system,'receipt'):[{kind:'bounty',system:p.system,text:'Complete the marked objective.'}];
  const def={terminal:true,terminalType:type,title:'Test warrant',key:'signed/warrant',steps,system:p.system,issuer,employer:'Liberty Police, Inc.',reward:2100};
  p.mission={source:'job',step:steps.length-1,n:0,system:p.system,def};
  if(type==='return'){p.mission.prisoner=true;arrestState(steps[0]).phase='aboard'}
 }
 AudioDeck.speak=(line,speaker,offset)=>confirmations.push({line,speaker,offset});
 `+setup);
 return g.run;
}

test('all six BASE acknowledgments use their category’s sampled window; payment follows the five-second message even when speech is muted',()=>{
 for(const type of ['ships','installation','leader','recover','return','destroy']){
  const run=flight("job('"+type+"');progressStage();const state=p.mission.terminalClosing,delay=state.callAt;");
  const wide=['ships','installation'].includes(type);
  assert.ok(run('delay')>=(wide?1:.5)&&run('delay')<(wide?4:2));
  run('updateRadio(delay-.001)');
  assert.equal(run('confirmations.length'),0);
  run('updateRadio(.00101)');
  assert.equal(run('confirmations.length'),1);assert.equal(run('p.credits'),6500);
  run('updateRadio(5-state.age)');
  assert.equal(run("reports.filter(s=>s.startsWith('Mission complete')).length"),1);
  assert.equal(run('p.credits'),6500);assert.equal(run('p.contracts'),0);
  run("save();doAction('slot:free');updateRadio(.0009)");
  assert.equal(run('p.credits'),6500);
  run("updateRadio(.00011);save();doAction('slot:free');updateRadio(8)");
  assert.equal(run('p.credits'),8600);assert.equal(run('p.contracts'),1);
 }
});

test('a playing closing call seeks on Continue; replacement or a blocked call cannot replay or hold payment',()=>{
 const run=flight("job('destroy');progressStage();updateRadio(2.01);AudioDeck.isSpeaking=()=>true;AudioDeck.recordedTime=()=>.372;");
 run("save();doAction('slot:free')");
 assert.equal(run('confirmations.at(-1).offset'),.372);
 run("save();say('A different ship has the channel.','Control',4);save();const beforeContinue=confirmations.length;doAction('slot:free')");
 assert.equal(run('confirmations.length'),run('beforeContinue'));
 assert.equal(run('p.mission.terminalClosing.recording'),undefined);
 run("updateRadio(5.001-p.mission.terminalClosing.age)");
 assert.ok(run('p.credits===base+2100&&!p.mission'));
 const blocked=flight("job('ships');progressStage();say('Emergency channel','Rescue',4);updateRadio(4.1);");
 assert.equal(blocked('confirmations.length'),1);
 blocked('updateRadio(5.001-p.mission.terminalClosing.age)');
 assert.ok(blocked('p.credits===base+2100&&!p.mission'));
});

test('an old docked prisoner slot files custody once, a fresh wrong berth fails, and authored custody still needs its signature',()=>{
 const correct=flight("job('return');p.port=issuer;save();doAction('slot:free')");
 assert.ok(correct("!arrestDeskReady()&&p.mission.terminalClosing.age===0&&p.credits===base"));
 correct("save();doAction('slot:free');signArrestReceipt();updateTerminalClosing(5.001);save();doAction('slot:free')");
 assert.ok(correct("!p.mission&&p.credits===base+2100&&p.log.filter(s=>s.includes('received alive')).length===1&&p.contracts===1"));
 const wrong=flight("job('return');p.port='Fort Bush';save();doAction('slot:free')");
 assert.ok(wrong("!p.mission.terminalClosing&&p.mission.prisoner"));
 wrong("launch();finishApproach();dockAt(world.find(e=>e.name==='Fort Bush'));save();doAction('slot:free')");
 assert.match(wrong('p.mission.terminalClosing.reason'),/wrong base/);
 wrong('updateTerminalClosing(5.001)');assert.ok(wrong('!p.mission&&p.credits===base&&p.contracts===0'));
 const authored=flight("job('return');delete p.mission.def.terminal;dockAt(world.find(e=>e.name===issuer));");
 assert.ok(authored('arrestDeskReady()&&p.credits===base'));
 authored('signArrestReceipt();signArrestReceipt()');
 assert.ok(authored('p.credits===base+2100&&p.contracts===1&&!p.mission'));
});

test('an actual landing during a space-earned success timeout ends it before the controller releases the mission',()=>{
 const run=flight("job('leader');progressStage();updateRadio(4);dockAt(world.find(e=>e.name===issuer));");
 assert.match(run('p.mission.terminalClosing.reason'),/landed/);
 run('updateTerminalClosing(5.001)');
 assert.ok(run('!p.mission&&p.credits===base&&p.contracts===0'));
});

test('pausing a live closing call preserves its playhead and resumes just once on returning to flight',()=>{
 const run=flight("job('installation');progressStage();updateRadio(4.01);AudioDeck.isSpeaking=()=>true;AudioDeck.recordedTime=()=>.246;");
 run("const atPause=p.mission.terminalClosing.age;openPage('pause');AudioDeck.recordedTime=()=>null;save();");
 assert.ok(run("mode==='menu'&&p.mission.terminalClosing.age===atPause&&p.mission.terminalClosing.recording.time===.246"));
 run("back();updateRadio(.01);updateRadio(.01);");
 assert.equal(run("confirmations.filter(c=>c.offset===.246).length"),1);
 assert.ok(run("mode==='flight'&&Math.abs(p.mission.terminalClosing.age-atPause-.02)<1e-8"));
});
