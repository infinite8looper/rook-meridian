import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {game} from '../scripts/game-vm.mjs';

test('the inspection has one silent frame for every sampled pose, timed to Van Esch',()=>{
 const run=game(),cue=run('beckfordInsert');
 const {streams}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
  'stream=codec_type,width,height,avg_frame_rate,nb_frames,duration','-of','json','assets/cast/beckford-turn.mp4']));
 assert.equal(streams.length,1);
 const [shot]=streams;
 assert.equal(shot.codec_type,'video');
 assert.deepEqual([shot.width,shot.height],[1672,940]);
 assert.equal(+shot.nb_frames,cue.frames);
 assert.equal(shot.avg_frame_rate,cue.fps+'/1');
 assert.equal(+shot.duration,cue.frames/cue.fps);
 const jaw=Array.from({length:cue.frames},(_,i)=>run('beckfordJawAt('+i+')'));
 assert.ok(jaw.every(x=>x>=0&&x<=.1));
 assert.ok(Math.max(...jaw)>.06&&jaw[0]<.01&&jaw.slice(52,58).every(x=>x<.01));
 assert.ok(cue.start<4.137&&cue.start+Number(shot.duration)>6.032);
});

test('the voice cursor controls the cut, the bench takes priority and a missing decoder leaves the conversation intact',()=>{
 const run=game();
 run(`p=newPilot('classic');p.mission={};
 let time=0;
 const reel={muted:true,readyState:2,paused:true,currentTime:0,isConnected:false,
   play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},remove(){this.isConnected=false}};
 AudioDeck.recordedTime=()=>time;
 ui.prepend=film=>film.isConnected=true;
 const [speaker,line]=beckfordTalk.stone[1],v={elapsed:75,insert:reel,speaker,line};
 const tick=t=>{time=t;beckfordScreening(v,.02);return reel.isConnected};`);
 assert.ok(run('!tick(3.85)&&tick(3.9)&&!reel.paused'));
 assert.ok(run('p.mission.labBench={inspecting:true};!tick(4.4)&&reel.paused'));
 assert.ok(run('p.mission.labBench.inspecting=false;!tick(4.9)&&Math.abs(reel.currentTime-1.01)<.001&&tick(4.94)'));
 assert.ok(run('!tick(6.35)&&reel.paused'));
 assert.ok(run('reel.error=true;!tick(4)'));
 assert.ok(run('reel.error=false;reel.readyState=0;!tick(4)'));
 assert.ok(run('reel.readyState=3;reel.currentTime=.1;tick(null)===true;v.elapsed>4'));
});
