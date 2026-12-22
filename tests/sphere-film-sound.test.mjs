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
function rms(samples,from,to){
 const span=samples.subarray(Math.round(from*4000),Math.round(to*4000));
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
 const requests=[],starts=[],stops=[],levels=[],mix=[];
 const context={currentTime:10,
  decodeAudioData:async data=>({name:data.name,duration:86.5}),
  createBufferSource:()=>({connect(){},disconnect(){},start(at,offset){starts.push([this.buffer.name,at,offset])},stop(){stops.push(this.buffer.name)}}),
  createGain:()=>{const gain={value:1,setTargetAtTime(value){this.value=value}};levels.push(gain);return {gain,connect(){},disconnect(){}}}
 };
 const scope={document:{hidden:false},prefs:{music:true,voice:true},context,
  AudioDeck:{setFilmMix(active){mix.push(active);return {context,output:{}}}},
  fetch:url=>new Promise(resolve=>requests.push(()=>resolve({ok:true,arrayBuffer:async()=>({name:url.split('/').at(-1)})})))
 };
 const ctx=vm.createContext(scope);vm.runInContext(src,ctx);
 return {scope,context,requests,starts,stops,levels,mix,run:code=>vm.runInContext(code,ctx)};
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
 assert.deepEqual(p.levels.map(g=>g.value),[1,0,0]);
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
