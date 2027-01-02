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
 assert.match(run('ui.innerHTML'),/Why:<\/b> Ashby broke through/);
 assert.equal(order(),false);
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
  run("p.port='Manhattan'");
  assert.ok(run('dispatchBody()').includes(recap),`chapter ${chapter} dispatch`);
 }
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
