import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {game} from '../scripts/play/seed-chapter.mjs';

function audioDeck(){
 const sources=[];
 const param=()=>({value:0,setTargetAtTime(){},setValueAtTime(){},cancelScheduledValues(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(to){this.to=to},disconnect(){},start(){},stop(){},gain:param(),frequency:param(),Q:param(),delayTime:param(),detune:param()});
 let clock;
 class Context {
  constructor(){clock=this}
  currentTime=0;sampleRate=24000;state='running';destination=node();
  createGain=node;createDelay=node;createOscillator=node;createBiquadFilter=node;
  createDynamicsCompressor=()=>({...node(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
  createBuffer=(channels,length,rate)=>{const data=new Float32Array(length);return {getChannelData:()=>data,length,sampleRate:rate}};
  createBufferSource=()=>({...node(),start(at,offset){if(this.buffer?.length===264600){this.offset=offset;this.when=at;sources.push(this)}},stop(at){this.stopped=at}});
 }
 const doc={hidden:false,addEventListener(event,fn){this[event]=fn}};
 const ctx=vm.createContext({AudioContext:Context,document:doc});
 vm.runInContext(fs.readFileSync('src/audio.js','utf8'),ctx);const deck=ctx.AudioDeck;
 deck.unlock();deck.setMusic(false);
 const tick=(time,age,seed=43)=>{clock.currentTime=time;deck.tick(.02,{mode:age==null?'menu':'flight',holePassage:age==null?null:{age,seed}})};
 return {tick,doc,deck,sources};
}

test('restored tunnel sound seeks the passage clock, crosses systems once and releases with manual control',()=>{
 const {tick,doc,deck,sources}=audioDeck();
 tick(1,1.125);assert.equal(sources[0].offset,1.125);
 tick(6.96,7.085);assert.equal(sources.length,1);
 tick(7,null);assert.equal(sources[0].stopped,7.016);
 tick(10,7.125);assert.equal(sources[1].offset,7.125);
 doc.hidden=true;doc.visibilitychange();assert.equal(sources[1].stopped,10.016);
 doc.hidden=false;doc.visibilitychange();tick(30,7.125);tick(33.275,10.4);assert.equal(sources.length,3);
 deck.setVolume(0);deck.setMusic(true);deck.setVoice(false);tick(34.75,11.875);
 assert.equal(sources.length,3);tick(34.875,12);assert.ok(sources.at(-1).stopped);
 tick(45,.02,99);assert.equal(sources[3].offset,.02);
});

test('the wind repeats across the white flash and cuts under the separate emerging ship sound',()=>{
 const {tick,sources}=audioDeck();tick(0,0);
 const {buffer}=sources[0],data=buffer.getChannelData(0),rate=buffer.sampleRate;
 const rms=(first,end)=>{const a=data.subarray(Math.round(first*rate),Math.round(end*rate));return Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length)};
 // Compare the low entrance bed with its later repeat while the entrance
 // whistle is still quiet. This window starts beyond the de-click envelope.
 const offset=147355,begin=Math.round(.04*rate),end=Math.round(.3*rate);
 let difference=0,energy=0;
 for(let i=begin;i<end;i++){difference+=(data[i]-data[i+offset])**2;energy+=data[i]**2}
 assert.ok(difference/energy<.001);
 assert.ok(rms(5.8,6.2)>.035&&rms(6.95,7.05)>.035);
 assert.ok(rms(10.1,10.3)>rms(10.42,10.5)*4);
 assert.ok(rms(11.6,11.95)>rms(10.42,10.5)*5);
 assert.ok(Math.abs(data.at(-1))<.001);
});

test('only surveyed ordinary holes exchange their legacy jump cue for the phase-locked player soundtrack',()=>{
 const {run}=game();
 run(`p.slot='free';arrive('Hamburg');const cues=[],samples=[];
  sound=(name,detail)=>cues.push([name,detail]);AudioDeck.tick=(dt,state)=>samples.push(state.holePassage);
  const terminal=world.find(e=>e.kind==='hole'&&e.destination==='Frankfurt');transitStart(terminal);tickSoundtrack(.01);`);
 assert.equal(run("cues.filter(c=>c[0]==='jump').length"),0);
 assert.equal(run('samples.at(-1).age'),0);
 run('updateFlight(7.35);tickSoundtrack(.01)');
 assert.ok(run("p.system==='Frankfurt'&&samples[0].seed===samples.at(-1).seed&&Math.abs(samples.at(-1).age-7.35)<1e-8"));
 run('updateFlight(5);tickSoundtrack(.01)');assert.equal(run('samples.at(-1)'),null);
 run(`delete p.jumpHoleSurveys[p.system];const oldHole=world.find(e=>e.kind==='hole');transitStart(oldHole);tickSoundtrack(.01)`);
 assert.ok(run("cues.some(([name,detail])=>name==='jump'&&detail.transit==='hole')&&samples.at(-1)===null"));
 run(`transit=null;p.jumpHoleSurveys[p.system]=true;p.mission={source:'job'};cues.length=0;
  transitStart(oldHole);tickSoundtrack(.01)`);
 assert.ok(run("cues.some(([name,detail])=>name==='jump'&&detail.transit==='hole')&&samples.at(-1)===null"));
});
