import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('every Hollow Choir order has a reason on the pause screen, in the log and at dispatch',()=>{
 const {run}=game();
 assert.equal(run('hollowReasons.length'),run('ClassicStory.length'));
 assert.equal(run('hollowRecaps.length'),run('ClassicStory.length'));
 run("p=newPilot('classic');p.recruitment=null;mode='menu'");
 const missing=JSON.parse(run(`JSON.stringify(ClassicStory.flatMap((c,index)=>c.steps.map((s,step)=>{
  p.chapter=index;p.mission={source:'story',index,step,n:0,system:s.system||c.system};
  return storyReason()?.lines[0]?null:(index+1)+'.'+(step+1);
 })).filter(Boolean))`));
 assert.deepEqual(missing,[]);
 // Entries are in order and none of them starts after the last order.
 assert.ok(run(`hollowReasons.every((rows,i)=>rows[0][0]===1&&rows.every((r,j)=>(!j||r[0]>rows[j-1][0])&&r[0]<=ClassicStory[i].steps.length))`));
 run("p.chapter=1;p.mission={source:'story',index:1,step:3,n:0,system:'Colorado'};p.system='New York';p.port=null;pausePage()");
 assert.match(run('ui.innerHTML'),/Why:<\/b> Ashby broke through at Verdant Reach\./);
 // On a short screen the buttons come first, so Resume stays in reach.
 const order=()=>run("ui.innerHTML.indexOf('story-reason')<ui.innerHTML.indexOf('>Resume')");
 assert.equal(order(),true);
 run('globalThis.tall=innerHeight;innerHeight=375;pausePage()');
 assert.match(run('ui.innerHTML'),/Why:<\/b> Ashby broke through at Verdant Reach\.<\/p>.*>Resume.*story-reason">[^<]*He is no use/);
 run('innerHeight=tall;pausePage()');
 run('logPage()');
 const log=run('ui.innerHTML');
 assert.match(log,/The story so far<\/span><h2>Ashby<\/h2><p>Ashby broke through/);
 assert.match(log,/Earlier chapters<\/summary><h3>After Haven Seven<\/h3><p>Haven Seven was destroyed/);
});

test('the earning interval says what happened and what the pilot is waiting for',()=>{
 const {run}=game();
 run("p=newPilot('classic');p.recruitment=null;mode='menu';p.system='New York'");
 for(let chapter=1;chapter<13;chapter++){
  run(`p.chapter=${chapter};p.mission=null;p.port=null;logPage()`);
  const log=run('ui.innerHTML'),recap=run(`hollowRecaps[${chapter-1}]`);
  assert.equal(log.split(recap).length-1,1,`chapter ${chapter} recap appears once`);
  assert.match(recap,/call|Next:/,`chapter ${chapter} names the next step`);
  run("p.port='Manhattan';p.credits=1e7;p.rank=20");
  // The next call has come, so the card no longer says that we wait for it.
  const card=run('dispatchBody()'),kept=run('storyReason().lines[0]');
  assert.ok(card.includes(kept),`chapter ${chapter} dispatch`);
  assert.doesNotMatch(kept,/(’ll| will) call\b/,`chapter ${chapter} has been called`);
  assert.ok(kept.split(' ').length>=20&&kept.split(/(?<=[.?!]) /).every(line=>recap.includes(line)),`chapter ${chapter} keeps the events`);
 }
 run("p.chapter=5;p.senetSheltered=true;p.credits=0;p.rank=1");
 assert.ok(run('waitingForHollis()')&&run('storyReason().lines[0]===hollowRecaps[4]'),'a pilot below the rank is still told to wait');
});

test('contracts and the free pilot keep their own briefs',()=>{
 const {run}=game();
 run("p=newPilot('classic');p.recruitment=null;p.chapter=2;p.mission={source:'job',def:{title:'Ore',brief:'Ore',steps:[{text:'Haul ore.'}]},step:0,system:'New York'}");
 assert.equal(run('storyReason()'),null);assert.equal(run('reasonNote()'),'');
 assert.match(run('storySoFar()'),/Ashby is alive and in custody/);
 run("p=newPilot('free')");
 assert.equal(run('storyReason()'),null);assert.equal(run('storySoFar()'),'');
});

test('The Second Register names the next step after every chapter but the last',()=>{
 const {run}=game();
 assert.ok(run("valeNotes.slice(0,-1).every(note=>/Next: /.test(note))"));
 run("p=newPilot('register');p.chapter=3;p.mission={source:'story',index:3,step:0,n:0,system:'New London'}");
 assert.match(run('storySoFar()'),/The Bidder<\/h2><p>The stamp belongs to Marta Yarrow/);
});

test('the reason runs once in flight and gives way to a call, a notice and a hostile contact',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.recruitment=null;p.chapter=12;p.mission={source:'story',index:12,step:2,n:0,system:'Omicron Minor'};
  cinema=null;spawnLocal();mode='flight';world=world.filter(e=>!isHostile(e));radio=null;delete flight.deckNotice;
  var said=[],tick=(n=1)=>{for(let i=0;i<n;i++){updateRadio(.1);const c=reasonCaption();if(c&&said.at(-1)!==c.line)said.push(c.line)}}`);
 run('tick(58)');
 assert.equal(run('said.length'),0,'the glass stays clear for a moment first');
 run('tick(8)');
 const whole=run('DisplayNames.text(hollowReason(12,2))');
 assert.ok(whole.startsWith(run('said[0]')));
 run("say('Ward — Check your six.')");
 assert.equal(run('reasonCaption()'),null);
 assert.equal(run('radio.speaker'),'Ward');
 run('tick();radio=null;tick(40)');
 assert.equal(run('reasonCaption()'),null,'the caption waits for quiet again');
 run("tick(8);flight.deckNotice={text:'Out of range',until:Date.now()+1e6};tick(20)");
 assert.equal(run('reasonCaption()'),null);
 run('delete flight.deckNotice;tick(64)');
 assert.ok(run('reasonCaption()?.line===said[0]'),'the interrupted sentence starts again');
 run("var foe=add('enemy','Raider',V.add(flight.pos,V.mul(flight.direction[2],600)))");
 assert.ok(run('radioThreat(foe)'));
 assert.equal(run('reasonCaption()'),null);
 run('world=world.filter(e=>e!==foe);tick(900)');
 assert.equal(run("said.filter((line,i)=>said.indexOf(line)===i).join(' ')"),whole);
 assert.equal(run('reasonCaption()'),null);
 const count=run('said.length');
 run('tick(300)');
 assert.equal(run('said.length'),count,'a reason is shown once');
 run('p.mission.step=3;tick(65)');
 assert.ok(run('said.length')>count,'the next reason is shown');
 // A sentence that was nearly read when a call came is not shown again.
 run('said.length=0;p.reasonShown=null;delete flight.reason;tick(61);for(let i=0;i<200&&flight.reason.age<reasonSeconds(flight.reason.lines[0])*.8;i++)tick()');
 assert.equal(run('said.length'),1);
 run("say('Ward — Check your six.');tick();radio=null;tick(65)");
 assert.ok(run('said.length===2&&said[1]!==said[0]'),'the next sentence follows');
 // The peace visit is over once the Isar has been hit.
 run("p.reasonShown=null;delete flight.reason;p.mission={source:'story',index:0,step:1,n:0,system:'New York',isar:{phase:'approach'}};tick(65)");
 assert.match(run('reasonCaption().line'),/Isar/);
 run("p.mission.isar.phase='combat';tick(100)");
 assert.match(run('storyReason().key'),/\/3$/,'the next reason takes its place');
 assert.ok(run('said.slice(-3).some(line=>line.startsWith("The Isar blew up"))'));
 // Ward has just said the first sentence of this one.
 run(`p.reasonShown=null;delete flight.reason;p.mission={source:'story',index:0,step:9,n:0,system:'New York'};said.length=0;
  say('Ward — The pirates wanted that prison ship badly. A fighter can’t carry that many prisoners. They must have a place to put them close by.');tick();radio=null;tick(300)`);
 assert.doesNotMatch(run('said.join(" ")'),/fighters can’t carry them/);
 assert.match(run('said.join(" ")'),/stopped answering/);
 // Reading speed stays under about 17 characters a second.
 assert.ok(run("hollowReasons.flat().concat(hollowRecaps.map(t=>[0,t])).every(([,t])=>reasonSentences(t).every(line=>line.length/reasonSeconds(line)<17.5))"));
});
