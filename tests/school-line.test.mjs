import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function aboard(cup,leaf='traced'){
 const run=game(true);
 run(`mountViewer=()=>{};const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 p=newPilot('classic');Object.assign(p,{chapter:12,system:'Omicron Minor',port:ferryName,cellCustody:'Rook',juniperFerryChart:1,
  juniperRegister:true,juniperLeaf:'${leaf}',wardOrder:{cup:${JSON.stringify(cup)}},
  mission:{source:'story',index:12,step:4,n:0,system:'Omicron Minor',evacRevision:2}});
 stationFerry(p.system);spawnLocal();stationPage('evac');
 const key=()=>evacuationLine('briefing'),act=a=>evacuationAction(a),next=()=>act('next');
 const resume=()=>{startPilot('classic');stationPage('evac')};
 const before=JSON.stringify(p.wardOrder);next();`);
 return run;
}
for(const [route,leaf,line] of [['pocket','traced','bunk'],['desk','passed','class']]){
 test('Mina’s teacher on Night Ferry · '+route+' · '+line,()=>{
  const run=aboard({source:'cupWatch',route,delivered:true},leaf);
  assert.equal(run('key()'),route==='desk'?'schoolDesk':'schoolPocket');
  run("act('knock');next();next();resume();act('class')");
  assert.equal(run('key()'),leaf==='traced'?'schoolTrace':'schoolPage');
  assert.ok(run("!p.schoolCall&&ui.innerHTML.includes('evac:knock')"));
  run("act('knock');act('knock');resume()");
  assert.match(run("assignmentText()"),/1 more tap\./);
  assert.ok(run("p.schoolCall.taps===2&&ui.innerHTML.includes('2 sent')&&!p.schoolCall.line"));
  run("act('knock');act('knock');resume()");
  assert.match(run("assignmentText()"),/Take the call/);
  assert.ok(run("p.schoolCall.taps===3&&!ui.innerHTML.includes('evac:knock')"));
  run("next();act('knock');resume()");
  assert.ok(run("key()==='schoolLine'&&ui.innerHTML.includes('evac:class')"));
  run(line==='class'?"act('class')":"next()");
  run("act('class');resume()");
  assert.equal(run("p.schoolCall.line"),line);
  assert.equal(run('storyBackdrop'),line==='class'?'night-ferry-roll':'night-ferry-listener');
  assert.match(run("assignmentText()"),/Join the briefing/);
  assert.ok(run("!p.schoolCall.assisted&&p.log.filter(l=>l.includes('tapped three times')).length===1"));
  run("next();resume()");
  assert.ok(run("key()==='board'&&ui.innerHTML.includes('ferry-board')&&JSON.stringify(p.wardOrder)===before&&!p.wardRollRead"));
  assert.match(run("assignmentText()"),/Six places/);
  run("next();next();resume()");
  assert.match(run("assignmentText()"),/Lead Alpha/);
  run("next();next();next();resume()");
  assert.match(run("assignmentText()"),/Otto/);
  run("for(let i=0;i<55;i++)log('Fuel');p.pardonGranted=true");
  assert.match(run("juniperLeafLog()"),line==='class'?/took the roll/:/bunk phone/);
  assert.match(run("hearthReunionLog()"),line==='class'?/teachers on the last page/:/page nine/);
 });
}
test('Kade can finish an interrupted signal and the briefing still reaches flight',()=>{
 const run=aboard({source:'cupFound',route:'desk',delivered:true});
 run("next();next();act('knock');next();resume();next();next()");
 assert.ok(run("key()==='board'&&p.schoolCall.assisted&&p.schoolCall.line==='bunk'"));
 run("for(let i=0;i<12&&p.mission.step===4;i++)next()");
 assert.ok(run("p.mission.step===5&&p.cellCustody==='Rook'&&p.mission.sortieChart===1"));
});
test('earlier saves skip the exchange without a delivered ticket or register',()=>{
 for(const cup of [null,{route:'desk'},{route:'pocket',delivered:true}]){
  const run=aboard(cup);
  if(cup?.delivered)run("delete p.juniperRegister;p.mission.evacLine='deckSeat';next()");
  assert.ok(run("key()==='board'&&!p.schoolCall"));
 }
});

test('the school phone resumes a recording and waits at every choice and departure',()=>{
 const run=aboard({route:'desk',delivered:true});
 run(`let at=2.15,offset=null,speaking=false;
  AudioDeck.recordedTime=()=>at;AudioDeck.speak=(line,who,age)=>offset=age;AudioDeck.isSpeaking=()=>speaking;
  const wait=()=>{for(let i=0;i<1500;i++)updateEvacDialogue(.05);return key()};
  sampleEvacSpeech();save();resume();`);
 assert.equal(run('offset'),2.15);
 assert.equal(run('storyBackdrop'),'night-ferry-switchboard');
 assert.equal(run('at=null;speaking=true;wait()'),'schoolDesk');
 assert.equal(run('speaking=false;wait()'),'schoolTrace');
 assert.equal(run("act('knock');wait()"),'schoolTrace');
 assert.equal(run('p.schoolCall.taps'),1);
 assert.equal(run('next();wait()'),'schoolLine');
 assert.equal(run("act('jack-class');wait()"),'schoolClass');
 assert.equal(run('storyBackdrop'),'night-ferry-roll');
 assert.equal(run('next();wait()'),'alpha');
 assert.equal(run('storyBackdrop'),'night-ferry-roster');
 assert.equal(run('next();wait()'),'ready');
 assert.equal(run('storyBackdrop'),'night-ferry-volunteer');
 assert.equal(run('p.mission.step'),4);
 assert.equal(run('next();p.mission.step'),5);
});
