import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('Lantern waits for a cold lookout installation before the mixer clock and first line',async()=>{
 const events=[],draw=()=>{},loading=Promise.withResolvers();
 let installed=false;
 const runtime=vm.createContext({
  renderBeckfordLab:draw,renderLanternWorkshop:draw,renderTobinWorkshop:draw,
  motorCast:{async preload([role]){
   events.push(role);await loading.promise;installed=true;
  },has:role=>installed&&role==='lookout'},
  workshopVisits:{lantern:{seconds:32}},workshopVisitLines:()=>[['Mair','Opening line']],
  VoiceBank:{key:()=>1,clips:{1:'mair.mp3'}},
  AudioDeck:{setVoice:on=>events.push(on)},workshopVisitBegin:room=>events.push(room),
  showOutlawRoom:()=>events.push('speak'),workshopVisitInput(){},tickSoundtrack(){},
 });
 vm.runInContext(readFileSync('scripts/previews/frostline.js','utf8'),runtime);
 runtime.recordGameSound=async(frames,step,configure,takes)=>{
  events.push('mixer',frames,...takes);
  configure();step(0);
 };
 const take=vm.runInContext("workshopVisitSound('lantern')",runtime);
 assert.deepEqual(events,['lookout']);
 loading.resolve();await take;
 assert.deepEqual(events,['lookout','mixer',960,'mair.mp3',false,'lantern',true,'speak']);
 assert.equal(runtime.renderLanternWorkshop,draw);
});

test('the preview mixer sends game sound only to the recorder and keeps the device output silent',async()=>{
 const edges=[];
 class AudioNode{
  constructor(context,name){this.context=context;this.name=name}
  connect(destination){edges.push([this.name,destination.name]);return destination}
  disconnect(){}
 }
 const nativeConnect=AudioNode.prototype.connect;
 const context={sampleRate:48000, currentTime:0, resume:async()=>{}, audioWorklet:{addModule:async()=>{}}};
 context.destination=new AudioNode(context,'speakers');
 context.createGain=()=>new AudioNode(context,'bus');
 const game=new AudioNode(context,'game'),source=new AudioNode(context,'dialogue');
 context.createMediaElementSource=()=>source;
 const globals={AudioNode,Blob,URL,btoa,window:{Audio:class {}},
  AudioDeck:{unlock(){game.connect(context.destination)}},
  AudioWorkletNode:class extends AudioNode{
   constructor(ctx){
    super(ctx,'recorder');
    this.port={postMessage:({length})=>{
     ctx.currentTime=1;
     const block=new Int16Array(length*2).fill(100);
     this.port.onmessage({data:{block,end:true}});
    }};
   }
  }
 };
 const runtime=vm.createContext(globals);
 vm.runInContext(readFileSync('scripts/previews/frostline.js','utf8'),runtime);
 const wav=Buffer.from(await vm.runInContext("recordGameSound(1,()=>{},()=>new window.Audio('voice.mp3'))",runtime),'base64');
 assert.deepEqual(edges,[['game','bus'],['bus','recorder'],['recorder','speakers'],['dialogue','bus']]);
 assert.equal(AudioNode.prototype.connect,nativeConnect);
 assert.equal(wav.readUInt32LE(40),1600*4);
 assert.equal(wav.readInt16LE(44),100);

 let Processor;
 const worklet=vm.createContext({AudioWorkletProcessor:class{constructor(){this.port={postMessage(){}}}},
  currentFrame:0,registerProcessor:(name,driver)=>{Processor=driver}});
 vm.runInContext('('+vm.runInContext('installCaptureProcessor.toString()',runtime)+')()',worklet);
 const tap=new Processor(),input=new Float32Array(128).fill(.5),output=new Float32Array(128);
 tap.port.onmessage({data:{start:0,length:128}});
 tap.process([[input,input]],[[output,output]]);
 assert.ok(output.every(value=>value===0));
});


test('a completed recording emits exactly one final PCM buffer even while its input is still connected',()=>{
 let Processor;
 const packets=[];
 class AudioWorkletProcessor{
  constructor(){this.port={postMessage:(data,transfer)=>packets.push(structuredClone(data,{transfer}))}}
 }
 const runtime=vm.createContext({AudioWorkletProcessor,currentFrame:0,registerProcessor:(name,type)=>{Processor=type}});
 vm.runInContext(readFileSync('scripts/previews/frostline.js','utf8')+';installCaptureProcessor()',runtime);
 const recorder=new Processor(),input=[[new Float32Array(128).fill(.25)]];
 recorder.port.onmessage({data:{start:0,length:137}});
 assert.equal(recorder.process(input),true);
 assert.equal(recorder.process(input),false);
 for(let i=0;i<35;i++)assert.equal(recorder.process(input),false);
 assert.equal(packets.length,1);assert.equal(packets[0].end,true);
 assert.equal(packets[0].block.length,274);
 assert.ok(packets[0].block.every(sample=>sample===8192));
});
