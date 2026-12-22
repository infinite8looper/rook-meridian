import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {game} from '../scripts/play/seed-chapter.mjs';

test('only forward scoring crossings sound, with a single call for each miss, pass or win',()=>{
 const {run}=game({startFree:false});
 run(`mountViewer=renderWorld=overlayFlight=()=>{};p=newPilot('classic');
 Object.assign(p,{system:'Dublin',chapter:5,port:'Battleship Wager',
   mission:{source:'story',index:5,step:1,n:0,wagerRevision:3,wagerTrack:'founders',system:'Dublin'}});
 spawnLocal();stationPage('concourse');launch();finishApproach();
 flight.pos=wagerGrid();wagerRival().pos=hollisGrid();stageWagerGrid();
 const lap=wagerState(),calls=[];startWagerLap(lap);
 AudioDeck.cue=(name,pan,detail)=>{if(name==='wager-frame'||name==='scan')calls.push([name,detail?.kind,pan,detail?.speed])};
 function cross(offset,forward){
  const g=wagerGate(lap.passed),b=V.basis(g.yaw,g.pitch,g.roll||0);
  const mark=V.add(g.pos,V.mul(b[0],offset*g.scale));
  flight.direction=b;flight.vel=V.add(V.mul(b[0],40),V.mul(g.gateAxis,280*forward));
  lap.previous=V.sub(mark,V.mul(g.gateAxis,7*forward));
  flight.pos=V.add(mark,V.mul(g.gateAxis,7*forward));
  updateWagerRace(.05);
 }
 cross(2,1);updateWagerRace(.01);cross(0,-1);cross(.5,1);
 lap.passed=wagerGateCount-1;cross(0,1);`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(calls.map(([name,kind,pan,speed])=>[name,kind,Math.round(10*pan),Math.round(speed)]))')),[
  ['wager-frame','miss',-10,280],['wager-frame','pass',5,280],['wager-frame','finish',0,280]
 ]);
});

// Inspect the actual automation and routing without opening an audio device.
function crossing(kind,speed,pan,speaking=false){
 const starts=[];
 const param=()=>({value:0,points:[],setTargetAtTime(){},setValueAtTime(v,t){this.points.push([v,t])},
  linearRampToValueAtTime(v,t){this.points.push([v,t])},exponentialRampToValueAtTime(v,t){this.points.push([v,t])}});
 const node=()=>({gain:param(),frequency:param(),pan:param(),Q:param(),delayTime:param(),playbackRate:param(),
  connect(to){this.out=to},disconnect(){this.out=null},start(at){if(at!=null){this.at=at;starts.push(this)}},stop(t){this.end=t}});
 class Context{
  sampleRate=24000;currentTime=0;destination=node();state='running';
  createGain=node;createBiquadFilter=node;createDelay=node;createStereoPanner=node;
  createBufferSource=node;createOscillator=node;
  createBuffer=()=>({getChannelData:()=>new Float32Array(36000)});
  createDynamicsCompressor=()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
 }
 const c=vm.createContext({AudioContext:Context,document:{hidden:false,addEventListener(){}},
  Audio:class{play(){return Promise.resolve()}},VoiceBank:{key:()=>'flag',clips:{flag:'radio.mp3'}}});
 vm.runInContext(fs.readFileSync('src/audio.js','utf8'),c);
 c.AudioDeck.unlock();
 if(speaking){c.AudioDeck.setVoice(true);c.AudioDeck.speak('flag','Lane control');assert.ok(c.AudioDeck.isSpeaking())}
 c.AudioDeck.cue('wager-frame',pan,{kind,speed});
 const winds=starts.filter(s=>s.buffer),bells=starts.filter(s=>s.type==='sine'&&s.frequency.value>400);
 return {starts,winds,bells};
}

test('Wager rims fall away faster at cruise, favor the close side and recede toward centre',()=>{
 const slow=crossing('pass',100,0),fast=crossing('pass',550,0);
 assert.equal(slow.winds.length,2);
 assert.notEqual(slow.winds[0].playbackRate.value,slow.winds[1].playbackRate.value);
 for(const [i,s] of slow.winds.entries()){
  assert.ok(fast.winds[i].end<s.end*.5);
  const [from,to]=s.out.out.out.pan.points;
  assert.ok(from[0]*to[0]>0&&Math.abs(from[0])>Math.abs(to[0]));
 }
 for(const side of [-1,1]){
  const [near,far]=crossing('pass',300,side*.8).winds.sort((a,b)=>a.at-b.at);
  assert.ok(near.at<far.at&&near.out.out.out.pan.value*side>0);
  assert.ok(near.out.out.gain.points[1][0]>far.out.out.gain.points[1][0]);
 }
});

test('Wager rejection drops toward the opening, while the winning flag extends the bell below radio',()=>{
 const pass=crossing('pass',300,0),miss=crossing('miss',300,-.8);
 assert.equal(miss.bells.length,0);
 const warnings=miss.starts.filter(o=>o.type==='triangle');
 assert.equal(warnings.length,2);
 assert.ok(warnings[1].frequency.value<warnings[0].frequency.value);
 assert.ok(warnings.every(o=>o.out.out.out.pan.value<0));
 const flag=crossing('finish',300,0),quiet=crossing('finish',300,0,true);
 assert.equal(pass.bells.length,2);
 assert.ok(flag.bells.length>pass.bells.length);
 assert.equal(quiet.bells.length,flag.bells.length);
 assert.ok(quiet.bells.every((o,i)=>o.out.gain.points[1][0]<flag.bells[i].out.gain.points[1][0]));
 for(const {starts} of [pass,miss,flag,quiet]){
  assert.ok(starts.every(s=>s.at>=0&&s.end>s.at&&s.end<.8));
  for(const s of starts){s.onended();assert.equal(s.out,null)}
 }
});
