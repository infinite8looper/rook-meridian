// Listen to the saved handoff through the actual Chrome game mix. Only
// game nodes enter the recorder. No microphone or system audio capture.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';

export default async function rellMix(play){
 const read=play.evaluate;
 // Attach before the first menu click constructs the mixer. Keep the
 // limiter, bus gains, music ducking and engine scheduler in the circuit.
 await read(`(()=>{
  const connect=AudioNode.prototype.connect;
  AudioNode.prototype.connect=function(destination,...rest){
   if(destination===this.context.destination&&this instanceof DynamicsCompressorNode){
    window.rellMaster=this;
    AudioNode.prototype.connect=connect;
   }
   return connect.call(this,destination,...rest);
  };
  return true;
 })()`);
 await play.loadSave(process.env.AMBER_PILOT);
 await play.waitFor("!!window.rellMaster&&witnessState().lastCall==='plea'&&witnessState().voiceUntil-witnessState().age<3.7",10000);
 const pilot=await read("save();JSON.parse(localStorage.getItem(slotKey('classic')))");
 const call=pilot.mission.witness;
 await read(`(()=>{
  const ctx=rellMaster.context,events=[],keep=[],tracks={};
  // The voice elements are created only after Continue. Prime their bus
  // with silence so Chrome timestamps all three recordings from now.
  const silence=ctx.createConstantSource();silence.offset.value=0;
  const names=Object.fromEntries(['plea','order'].map(id=>{
   const [speaker,line]=witnessRadio[id];return [VoiceBank.clips[VoiceBank.key(line,speaker)],id];
  }));
  for(const key of ['mix','radio','bed']){
   const sink=ctx.createMediaStreamDestination(),rec=new MediaRecorder(sink.stream),chunks=[];
   if(key!=='radio')rellMaster.connect(sink);else silence.connect(sink);
   rec.ondataavailable=e=>chunks.push(e.data);
   tracks[key]={sink,rec,finish:()=>new Promise(resolve=>{
    rec.onstop=()=>{
     const reader=new FileReader();
     reader.onload=()=>resolve(reader.result.split(',')[1]);
     reader.readAsDataURL(new Blob(chunks));
    };
    rec.stop();
   })};
  }
  const original=window.Audio,start=ctx.currentTime;
  window.Audio=class extends original{
   constructor(src){
    super(...arguments);
    if(!names[src])return;
    const node=ctx.createMediaElementSource(this);
    node.connect(tracks.radio.sink);node.connect(tracks.mix.sink);keep.push(node);
    for(const type of ['playing','ended'])this.addEventListener(type,()=>{
     events.push({id:names[src],type,t:ctx.currentTime-start,at:this.currentTime,age:witnessState().age});
    });
   }
  };
  window.rellTake={events,keep,finish:async()=>{
   window.Audio=original;
   silence.stop();
   return Promise.all(Object.values(tracks).map(track=>track.finish()));
  }};
  for(const track of Object.values(tracks))track.rec.start();
  silence.start();
  return true;
 })()`);
 await play.loadSave(pilot);
 await play.waitFor("rellTake.events.some(e=>e.id==='order'&&e.type==='ended')",15000);
 await play.wait(350);
 const events=await read('rellTake.events');play.note(JSON.stringify(events));
 const clips=await read('rellTake.finish()'),samples={};
 for(const [key,data] of ['mix','radio','bed'].map((key,i)=>[key,clips[i]])){
  const path=play.output+'/'+key+'.webm';
  await writeFile(path,Buffer.from(data,'base64'));
  samples[key]=execFileSync('ffmpeg',['-v','error','-i',path,'-ac','1','-ar','16000','-f','s16le','-']);
 }
 assert.deepEqual(events.map(e=>e.id+'/'+e.type),['plea/playing','plea/ended','order/playing','order/ended']);
 assert.ok(Math.abs(events[0].at-(await read("witnessSlotSeconds('plea')")-(call.voiceUntil-call.age)))<.15);
 assert.ok(Math.abs(events[2].age-call.voiceUntil-2)<.15);
 const length=Math.min(...Object.values(samples).map(track=>track.length));
 assert.ok(length/32000>=events[3].t,'Audio recorder cut off the patrol');
 // Compare the channels only in 20 ms windows that contain speech.
 for(const [begin,end] of [[0,1],[2,3]]){
  const totals={mix:0,radio:0,bed:0},db={};
  let active=0;
  for(let i=Math.ceil(events[begin].t*50)*640;i+640<=events[end].t*32000;i+=640){
   const frame={};
   for(const [key,data] of Object.entries(samples)){
    let power=0;
    for(let j=i;j<i+640;j+=2)power+=(data.readInt16LE(j)/32768)**2;
    frame[key]=power/320;
   }
   if(frame.radio<1e-5)continue;
   for(const key in totals)totals[key]+=frame[key];
   active++;
  }
  assert.ok(active>10);
  for(const key in totals)db[key]=Math.round(100*Math.log10(totals[key]/active))/10;
  play.note(JSON.stringify({speaker:events[begin].id,active,db}));
  assert.ok(Number.isFinite(db.bed)&&db.bed>-75&&db.mix>db.bed,'Check the captured flight and dialogue buses');
 }
 play.assertNoErrors();
}
