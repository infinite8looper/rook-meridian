import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function inbound(){
 const {run}=game({startFree:false});
 run(`mountViewer=()=>{};
  p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1});
  p.mission={source:'story',index:2,step:2,n:0,system:p.system,willardRevision:7};
  spawnLocal();enterFlight();radio=null;
  const visits=[],channel=()=>p.mission.copperComms,check=()=>copperComms(p.mission);
  let playing=null,seconds=0;
  AudioDeck.stopVoice=()=>{playing=null};
  AudioDeck.isSpeaking=()=>!!playing;
  AudioDeck.speak=(line,speaker,offset=0)=>{
   playing=VoiceBank.key(line,speaker);seconds=offset;
   visits.push([speaker,line,offset]);
  };
  AudioDeck.recordedTime=k=>k===playing?seconds:null;
  const end=()=>{playing=null;check()};
  function arriveAt(distance){
   flight.pos=V.add(laneRoutePort('California Minor').pos,[distance,0,0]);check();
  }
  const resume=()=>{save();startPilot('classic')};
  arriveAt(25999);`);
 return run;
}

test('Pause and cold Continue both pick up Kade in mid-word with the remaining caption and one log entry',()=>{
 const run=inbound();
 run(`seconds=2.25;updateRadio(2.7);const caption=radio.time;
  openPage('pause');back();`);
 assert.ok(run("radio.copper==='outer'&&radio.time===caption&&seconds===2.25&&visits.length===2"));
 run(`seconds=3.5;updateRadio(1.2);const remaining=radio.time;resume();`);
 assert.ok(run("radio.copper==='outer'&&seconds===3.5&&radio.time===remaining&&visits.length===3"));
 assert.equal(run('p.transmissions.length'),1);
 run("end();arriveAt(3999);seconds=4.65;updateRadio(5);resume()");
 assert.ok(run("radio.copper==='inner'&&seconds===4.65&&visits.at(-1)[1]===copperRoadRadio.inner[1]"));
 run("end();check()");
 assert.equal(run("channel().heard.join('/')"),'outer/inner');
 assert.ok(run('!channel().queue.length&&!channel().recording&&p.transmissions.length===2'));
});

test('a quick arrival drains recorded speech on the final syllable and gives the inner call the free channel',()=>{
 const run=inbound();
 run(`arriveAt(3700);seconds=8.1;updateRadio(8.1);check();`);
 assert.ok(run("channel().queue.join('/')==='outer/inner'&&channel().heard.length===0&&radio.time>0"));
 run(`end();check();seconds=6;updateRadio(6);check();`);
 assert.ok(run("radio.copper==='inner'&&visits.length===2&&channel().heard.join('/')==='outer'"));
 run("playing=null;openPage('pause');back();check()");
 assert.ok(run("visits.length===2&&channel().heard.join('/')==='outer/inner'&&!channel().recording"));
});

test('a higher priority warning keeps its channel and Kade resumes at the last recorded frame',()=>{
 const run=inbound();
 run(`seconds=4.25;check();say('Clear the lane.','Traffic',3);openPage('pause');back();check();`);
 assert.ok(run("radio.speaker==='Traffic'&&visits.length===2&&!channel().heard.length"));
 run("playing=null;updateRadio(10);check()");
 assert.ok(run("visits.length===3&&radio.copper==='outer'&&seconds===4.25"));
});

test('old queues and caption-only pilots do not need a recording to land',()=>{
 const run=inbound();
 run(`p.mission.copperComms={heard:['outer'],queue:['inner']};
  radio=null;playing=null;AudioDeck.speak=()=>{};check();updateRadio(3.5);const left=radio.time;
  resume();`);
 assert.ok(run("radio.copper==='inner'&&radio.time===left&&left>0"));
 run("updateRadio(left+.1);check()");
 assert.equal(run("channel().heard.join('/')"),'outer/inner');
});

test('Continue through the inner call keeps the requested planetary approach and respects a manual release',()=>{
 const run=inbound();
 run(`end();const moon=obj();
  flight.pos=V.add(navigationPoint(moon),V.mul(berthFrame(moon).axis,820));
  check();maneuver('dock',moon);flight.vel=[2.3,-.1,7.2];seconds=1.5;
  const from=flight.pos.slice(),velocity=flight.vel.slice();resume();`);
 assert.ok(run("radio.copper==='inner'&&seconds===1.5&&flight.autoMode==='dock'&&getE(flight.auto)===obj()"));
 assert.ok(run("dist(flight.vel,velocity)<.001&&dist(flight.pos,from)<.001&&!flight.sequence&&!flight.portRequest"));
 run(`manualFlight(false);seconds=2.5;resume();`);
 assert.ok(run("radio.copper==='inner'&&seconds===2.5&&!flight.auto&&!flight.sequence"));
 assert.ok(run("!directChartOrder(obj(),'goto')&&!directChartOrder(laneRoutePort('Los Angeles'),'dock')"));
});

test('a save between port traffic and Kade’s inner hail keeps the pending call ahead of the restore notice',()=>{
 const run=inbound();
 run(`end();say('Hold your course.','Traffic',1);arriveAt(3800);
  const queued=channel().queue[0]==='inner'&&!channel().recording;
  resume();`);
 assert.ok(run("queued&&radio.copper==='inner'&&seconds===0&&visits.length===3"));
});
