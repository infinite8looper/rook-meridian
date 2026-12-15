// Load a pilot saved during Milo's call. Record only the two in-game voice
// elements. Chrome stays muted and the system microphone is never opened.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
export default async function rellVoice(play){
 const read=play.evaluate;
 let pilot=JSON.parse(await readFile(process.env.AMBER_PILOT,'utf8')).pilot;
 if(process.env.RELL_MIDDLE){
  await play.loadSave(pilot);
  await play.waitFor("witnessState().lastCall==='plea'&&witnessState().voiceUntil-witnessState().age<3.7",10000);
  pilot=await read("save();JSON.parse(localStorage.getItem(slotKey('classic')))");
 }
 await read(`(()=>{
  const context=new AudioContext(),dest=context.createMediaStreamDestination();
  const events=[],clips=[],rec=new MediaRecorder(dest.stream),keep=[];
  const names=Object.fromEntries(['plea','order'].map(k=>{
   const [speaker,text]=witnessRadio[k];return [VoiceBank.clips[VoiceBank.key(text,speaker)],k];
  }));
  window.Audio=class extends Audio{
   constructor(src){
    super(src);
    if(!names[src])return;
    const node=context.createMediaElementSource(this);
    node.connect(dest);keep.push(node);
    for(const type of ['playing','ended','pause'])this.addEventListener(type,()=>{
     events.push({name:names[src],type,t:context.currentTime,at:this.currentTime,age:witnessState()?.age});
    });
   }
  };
  rec.ondataavailable=e=>clips.push(e.data);
  window.pleaAudio={events,keep,finish:()=>new Promise(resolve=>{
   rec.onstop=()=>{const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(clips));context.close();
   };rec.stop();
  })};
  rec.start();return context.resume();
 })()`);
 const call=pilot.mission.witness;
 assert.equal(call.lastCall,'plea');
 await play.loadSave(pilot);
 await play.waitFor("pleaAudio.events.some(e=>e.name==='order'&&e.type==='ended')",14500);
 const events=await read('pleaAudio.events');play.note(JSON.stringify(events));
 const audio=await read('pleaAudio.finish()');
 const file=play.output+'/plea.webm';
 await writeFile(file,Buffer.from(audio,'base64'));
 const start=events.find(e=>e.name==='plea'&&e.type==='playing');
 const end=events.find(e=>e.name==='plea'&&e.type==='ended');
 const next=events.find(e=>e.name==='order'&&e.type==='playing');
 const offset=await read("witnessSlotSeconds('plea')")-(call.voiceUntil-call.age);
 assert.ok(offset>.5&&Math.abs(start.at-offset)<.12&&end.at>7);
 assert.ok(Math.abs(next.age-(call.voiceUntil+2))<.15,'Patrol missed the saved deadline');
 // The MP3s include silence at both ends. Measure the actual space between
 // syllables in 10 ms windows around the handoff rather than element events.
 const samples=execFileSync('ffmpeg',['-v','error','-i',file,'-ac','1','-ar','16000','-f','s16le','-']);
 const middle=(next.t+end.t)/2;
 let last,first;
 for(let i=0;i+320<=samples.length;i+=320){
  let energy=0;
  for(let j=i;j<i+320;j+=2)energy+=(samples.readInt16LE(j)/32768)**2;
  if(energy/160<1e-5)continue;
  const at=i/32000;
  if(at<middle)last=at+.01;else{first=at;break}
 }
 const gap=first-last;
 play.note('Last syllable to first patrol word '+gap.toFixed(2)+' s');
 assert.ok(gap>1.8&&gap<2.8);
 play.assertNoErrors();
}
