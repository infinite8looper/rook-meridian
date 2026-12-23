import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const src=readFileSync(new URL('../src/sphere-film-sound.js',import.meta.url),'utf8');
const audioFolder=new URL('../assets/audio/sphere-film/',import.meta.url);
const cueStarts=[1.875,2.5,3.437,4.059,6.812,13,16.812,18.062,21.187,22.593,25.75,38.875,40.784,44.846,51.342,52.155,55.062,57.092,59.062,65.059,67.905,71.28];
function speakerLines(){return JSON.parse(vm.runInNewContext(src+'\nJSON.stringify(sphereFilmLines)'))}
function decoded(name){
 const raw=execFileSync('ffmpeg',['-v','error','-i',fileURLToPath(new URL(name+'.mp3',audioFolder)),'-ar','4000','-ac','1','-f','f32le','-'],{maxBuffer:4*1024*1024});
 return new Float32Array(raw.buffer,raw.byteOffset,raw.length/4);
}
function rms(samples,from,to,rate=4000){
 const span=samples.subarray(Math.round(from*rate),Math.round(to*rate));
 return Math.sqrt(span.reduce((sum,n)=>sum+n*n,0)/span.length);
}

test('the 22 timed original performances are audible at their caption and quiet in the portal opening',()=>{
 const lines=speakerLines(),voices=decoded('voices'),score=decoded('score'),effects=decoded('effects');
 const recipes=JSON.parse(readFileSync(new URL('performances.json',audioFolder)));
 assert.deepEqual(lines.map(row=>row[0]),cueStarts);
 for(const channel of [voices,score,effects])assert.ok(Math.abs(channel.length/4000-86.5)<.002);
 for(const [start,end,speaker,line] of lines){
  const key=createHash('sha256').update(speaker+'\n'+line).digest('hex').slice(0,20)+'.mp3';
  assert.equal(recipes[key].text,line);
  assert.equal(recipes[key].speaker,speaker);
  assert.equal(recipes[key].reference_sha256.length,64);
  assert.ok(rms(voices,start,end)>.017,'Silent take: '+line);
  assert.deepEqual(JSON.parse(vm.runInNewContext(src+'\nJSON.stringify(sphereFilmCaption('+start+'))')),{speaker,line});
 }
 assert.equal(vm.runInNewContext(src+'\nsphereFilmCaption(33)'),null);
 assert.ok(rms(voices,28,37)<.0001);
 assert.ok(rms(voices,81,86)<.0001);
 assert.ok(rms(score,28,37)>.009);
 assert.ok(rms(effects,30.7,31.3)>rms(effects,22,24)*1.6);
});

function player(){
 const requests=[],starts=[],stops=[],levels=[],mix=[],buffers=[];
 const context={currentTime:10,
  decodeAudioData:async data=>({name:data.name,duration:86.5}),
  createBuffer(count,n,rate){
   const channels=Array.from({length:count},()=>new Float32Array(n));
   const buffer={name:'pass'+buffers.length,channels,duration:n/rate,sampleRate:rate,getChannelData:i=>channels[i]};
   buffers.push(buffer);return buffer;
  },
  createBufferSource:()=>({connect(){},disconnect(){},start(at,offset){starts.push([this.buffer.name,at,offset])},stop(){stops.push(this.buffer.name)}}),
  createGain:()=>{
   const gain={value:1,events:[],setTargetAtTime(value){this.value=value},
    setValueAtTime(value,at){this.value=value;this.events.push([at,value])},
    linearRampToValueAtTime(value,at){this.events.push([at,value])},
    cancelScheduledValues(at){this.events=this.events.filter(([t])=>t<at)}
   };
   levels.push(gain);return {gain,connect(to){gain.to=to},disconnect(){gain.to=null}};
  }
 };
 const scope={document:{hidden:false},prefs:{music:true,voice:true},context,
  output:{},AudioDeck:{setFilmMix(active){mix.push(active);return {context,output:scope.output}}},
  V:{add:(a,b)=>a.map((x,i)=>x+b[i]),sub:(a,b)=>a.map((x,i)=>x-b[i]),dot:(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),len:a=>Math.hypot(...a)},
  expeditionShips:()=>[2,0,1].map(innerCrystal=>({innerCrystal})),
  innerCity:[0,0,100],cityBeamSockets:[[-40,0,0],[0,0,0],[40,0,0]],
  sphereFilmCamera:()=>({eye:[0,0,0],basis:[[1,0,0]]}),
  sphereFilmShipPose:(role,t)=>({pos:[(t-7)*24,0,40]}),sphereFilmEnginePower:()=>1,
  fetch:url=>new Promise(resolve=>requests.push(()=>resolve({ok:true,arrayBuffer:async()=>({name:url.split('/').at(-1)})})))
 };
 const ctx=vm.createContext(scope);vm.runInContext(src,ctx);
 return {scope,context,requests,starts,stops,levels,mix,buffers,run:code=>vm.runInContext(code,ctx)};
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('repeated film callbacks and live mixer changes use one synchronized source per stem',async()=>{
 const p=player();p.run('updateSphereFilmSound(42.5,42.5,true)');assert.equal(p.requests.length,3);
 p.requests.splice(0).forEach(f=>f());await flush();
 p.run('updateSphereFilmSound(42.5,42.5,true);updateSphereFilmSound(42.5,42.5,true)');
 assert.equal(p.starts.length,3);
 assert.ok(p.starts.every(([,at,offset])=>at===10&&offset===42.5));
 p.context.currentTime+=.1;p.scope.prefs.voice=false;p.scope.prefs.music=false;
 p.run('updateSphereFilmSound(42.6,42.5)');assert.equal(p.starts.length,3);
 assert.deepEqual(p.levels.slice(1).map(g=>g.value),[1,0,0]);
 assert.ok(Math.abs(p.levels[0].events.at(-1)[0]-10.14)<1e-9);
 assert.equal(p.levels[0].events.at(-1)[1],1);
 p.run('updateSphereFilmSound(56.25,42.6,true)');
 assert.equal(p.stops.length,3);assert.equal(p.starts.length,6);
 assert.ok(p.starts.slice(3).every(([,at,offset])=>at===10.1&&Math.abs(offset-56.25)<1e-9));
 p.scope.document.hidden=true;p.run('updateSphereFilmSound(56.25,56.25)');
 assert.equal(p.stops.length,6);assert.equal(p.mix.at(-1),false);
});

test('abandoned async decodes cannot sound after skip, and a reopened film resumes at its current sample',async()=>{
 const p=player();p.run('updateSphereFilmSound(5,5,true);stopSphereFilmSound()');
 const stale=p.requests.splice(0);p.run('updateSphereFilmSound(73,73,true)');
 stale.forEach(f=>f());await flush();p.run('updateSphereFilmSound(73,73)');
 assert.equal(p.starts.length,0);
 p.requests.splice(0).forEach(f=>f());await flush();p.run('updateSphereFilmSound(73.4,73)');
 assert.equal(p.starts.length,3);assert.ok(p.starts.every(([, ,offset])=>offset===73.4));
 p.run('updateSphereFilmSound(86.5,86.48);stopSphereFilmSound()');
 assert.equal(p.stops.length,3);assert.equal(p.mix.at(-1),false);
});

test('pausing keeps decoded audio for immediate resume and leaving the film releases it',async()=>{
 const p=player();p.run('updateSphereFilmSound(38,38,true)');
 p.requests.splice(0).forEach(f=>f());await flush();
 p.run('updateSphereFilmSound(38,38);stopSphereFilmSound(true);stopSphereFilmSound(true)');
 assert.equal(p.starts.length,3);assert.equal(p.stops.length,3);
 p.context.currentTime+=60;
 p.run('updateSphereFilmSound(38,38,true)');
 assert.equal(p.requests.length,0);assert.equal(p.starts.length,6);
 assert.ok(p.starts.slice(-3).every(([,time,offset])=>time===70&&offset===38));
 p.run('stopSphereFilmSound(true);stopSphereFilmSound()');
 assert.equal(p.run('sphereFilmAudio'),null);assert.equal(p.stops.length,6);
});

test('the portal mix preserves the impact and clears speech only once voices join the clock',async()=>{
 const p=player(),voices=decoded('voices'),score=decoded('score'),effects=decoded('effects');
 const gain=p.run('sphereFilmBedGain');
 for(const [a,b] of speakerLines().slice(11,16)){
  const bed=Math.hypot(rms(score,a,b),rms(effects,a,b))*gain(a);
  assert.equal(gain(a),gain(b));
  assert.ok(rms(voices,a,b)>bed*1.7,'masked speech at '+a);
 }
 for(const t of [30.716,36,50,66])assert.equal(gain(t),1);
 p.run('updateSphereFilmSound(42,42,true)');
 p.requests[0]();p.requests[1]();await flush();p.run('updateSphereFilmSound(42,42)');
 const [bed,effectsGain,musicGain]=p.levels;
 assert.deepEqual(bed.events,[[10,1]]);
 assert.equal(effectsGain.to.gain,bed);assert.equal(musicGain.to.gain,bed);assert.equal(bed.to,p.scope.output);
 p.requests[2]();await flush();p.run('updateSphereFilmSound(42,42)');
 assert.equal(p.levels[3].to,p.scope.output);
 assert.equal(bed.events[1][1],gain(42));
 assert.ok(bed.events.some(([at,value])=>Math.abs(at-17.86)<1e-8&&value===1));
 p.run('updateSphereFilmSound(38.65,42,true)');
 assert.equal(p.levels[4].value,gain(38.65));
});

test('the surviving reactors crackle in position and pending sources stop on skip',async()=>{
 const p=player();p.run('updateSphereFilmSound(2,2,true)');
 p.requests.forEach(f=>f());await flush();p.run('updateSphereFilmSound(2,2);updateSphereFilmSound(2,2)');
 assert.equal(p.starts.length,4);
 assert.ok(Math.abs(p.starts.at(-1)[1]-10.349)<1e-9);
 assert.ok(p.starts.at(-1)[2]<1e-9);
 p.context.currentTime=10.8;p.run('updateSphereFilmSound(2.8,2);updateSphereFilmSound(2.8,2.8)');
 assert.equal(p.buffers.length,3);
 for(const [i,{channels:[l,r],sampleRate}] of p.buffers.entries()){
  const a=rms(l,0,.125,sampleRate),b=rms(r,0,.125,sampleRate);
  assert.equal(Math.sign(a-b),1-i);
  assert.ok(a>.01&&b>.01);
  assert.equal(Math.abs(l.at(-1)),0);
 }
 p.run('stopSphereFilmSound()');assert.equal(p.stops.length,6);
});

test('the moving pass follows the hull and resumes at the exact sample on a seek or tab return',async()=>{
 const p=player();p.run('updateSphereFilmSound(6.75,6.75,true)');
 p.requests.forEach(f=>f());await flush();p.run('updateSphereFilmSound(6.75,6.75)');
 assert.deepEqual(p.starts.at(-1),['pass0',10,1.25]);
 const {channels:[l,r],sampleRate}=p.buffers[0];
 assert.ok(rms(l,.25,.5,sampleRate)>rms(r,.25,.5,sampleRate)*2);
 assert.ok(rms(r,2.25,2.5,sampleRate)>rms(l,2.25,2.5,sampleRate)*2);
 p.scope.document.hidden=true;p.run('updateSphereFilmSound(6.75,6.75)');
 assert.equal(p.stops.length,4);
 p.context.currentTime=50;p.scope.document.hidden=false;p.run('updateSphereFilmSound(6.75,6.75)');
 assert.deepEqual(p.starts.at(-1),['pass1',50,1.25]);
 assert.deepEqual(p.buffers[1].channels,p.buffers[0].channels);
 p.run('updateSphereFilmSound(60,6.75,true)');
 assert.deepEqual(p.starts.at(-1),['pass2',50,2.75]);assert.equal(p.stops.length,8);
});
