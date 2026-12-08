'use strict';
class SampleAudio {
 constructor(context){
  this.ctx=context;this.buffers=new Map();this.loading=new Map();this.retryAt=new Map();this.instruments=new Map();this.drives=new Map();
  this.bankRetry=0;this.prepareBank();
 }
 prepareBank(){
  this.bankRetry=Infinity;
  this.ready=this.loadBank().catch(()=>{}).finally(()=>{if(!this.instruments.size)this.bankRetry=Date.now()+15000});
 }
 async loadBank(){
  const response=await fetch('assets/audio/instruments.json');if(!response.ok)return;
  for(const row of await response.json()){
   if(!this.instruments.has(row.voice))this.instruments.set(row.voice,[]);
   this.instruments.get(row.voice).push(row);
  }
 }
 load(file){
  if(this.buffers.has(file))return Promise.resolve(this.buffers.get(file));
  if((this.retryAt.get(file)||0)>Date.now())return Promise.resolve(null);
  if(!this.loading.has(file)){
   const task=fetch('assets/audio/'+file+'.mp3').then(res=>{
    if(!res.ok)throw Error(file);return res.arrayBuffer();
   }).then(bytes=>this.ctx.decodeAudioData(bytes)).then(buffer=>{this.buffers.set(file,buffer);return buffer}).catch(()=>{this.retryAt.set(file,Date.now()+15000);return null}).finally(()=>this.loading.delete(file));
   this.loading.set(file,task);
  }
  return this.loading.get(file);
 }
 play(file,to,at,rate,volume,duration,position=0,attack=.008,cutoff=0){
  const ctx=this.ctx,buffer=this.buffers.get(file);
  if(!buffer){this.load(file);return false}
  const source=ctx.createBufferSource(),env=ctx.createGain(),pan=ctx.createStereoPanner?.(),eq=cutoff?ctx.createBiquadFilter():null;
  source.buffer=buffer;source.playbackRate.value=rate;
  const len=Math.min(duration,buffer.duration/rate),end=at+len,release=Math.min(len*.43,.45);
  env.gain.setValueAtTime(.00001,at);env.gain.exponentialRampToValueAtTime(Math.max(.00002,volume),at+Math.min(len*.38,attack));
  env.gain.setValueAtTime(Math.max(.00002,volume),end-release);env.gain.exponentialRampToValueAtTime(.00001,end);
  source.connect(env);if(eq){eq.type='lowpass';eq.Q.value=.65;eq.frequency.value=cutoff;env.connect(eq)}
  if(pan){pan.pan.value=Math.max(-1,Math.min(1,position));(eq||env).connect(pan);pan.connect(to)}else (eq||env).connect(to);
  source.onended=()=>{for(const node of [source,env,pan,eq])node?.disconnect()};
  source.start(at);source.stop(end+.015);return true;
 }
 note(instrument,to,at,note,duration,volume,position,attack){
  if(!this.instruments.size&&Date.now()>=this.bankRetry)this.prepareBank();
  const choices=this.instruments.get(instrument);if(!choices?.length)return false;
  const take=choices.reduce((best,take)=>Math.abs(take.note-note)<Math.abs(best.note-note)?take:best);
  return this.play(take.file,to,at,2**((note-take.note)/12),volume,duration,position,attack);
 }
 cloudAmbience(to,strength){
  const ctx=this.ctx,now=ctx.currentTime;
  if(!this.cloudLoop){
   if(!strength)return;
   const buffer=this.buffers.get('effects/dark-matter');
   if(!buffer){this.load('effects/dark-matter');return}
   const source=ctx.createBufferSource(),env=ctx.createGain();
   source.buffer=buffer;source.loop=true;env.gain.value=0;
   source.connect(env);env.connect(to);source.start(now,now%buffer.duration);
   this.cloudLoop={source,env,last:now};
  }
  const loop=this.cloudLoop;
  if(strength)loop.last=now;
  if(now-loop.last>3){loop.source.stop();loop.source.disconnect();loop.env.disconnect();this.cloudLoop=null;return}
  loop.env.gain.setTargetAtTime(.23*strength,now,.45);
 }
 ringDoors(to,states){
  if(!states?.length&&!this.berthVoices?.size)return;
  const ctx=this.ctx,now=ctx.currentTime,voices=this.berthVoices??=new Map();
  for(const [slot,voice] of voices){
   const next=states?.find(state=>state.slot===slot);
   if(next&&voice.closing===next.closing&&Math.abs(now-voice.start-next.age)<.18)continue;
   voice.env.gain.cancelScheduledValues(now);
   voice.env.gain.setTargetAtTime(0,now,.008);voice.source.stop(now+.03);voices.delete(slot);
  }
  for(const state of states||[]){
   let voice=voices.get(state.slot);
   if(!voice){
    const file='effects/landing-ring-'+(state.closing?'close':'open'),buffer=this.buffers.get(file);
    if(!buffer){this.load(file);continue}
    if(state.age>=Math.min(4,buffer.duration))continue;
    const source=ctx.createBufferSource(),env=ctx.createGain(),pan=ctx.createStereoPanner?.();
    source.buffer=buffer;env.gain.value=0;source.connect(env);
    if(pan){pan.pan.value=state.pan;env.connect(pan);pan.connect(to)}else env.connect(to);
    source.onended=()=>{source.disconnect();env.disconnect();pan?.disconnect()};
    source.start(now,state.age);
    voice={source,env,pan,closing:state.closing,start:now-state.age};voices.set(state.slot,voice);
   }
   voice.env.gain.setTargetAtTime(state.gain,now,.025);
   voice.pan?.pan.setTargetAtTime(state.pan,now,.04);
  }
 }
 flyby(to,state){
  const ctx=this.ctx;
  if(!this.flybyBus){
   const buffer=this.buffers.get('effects/thrust');if(!state||!buffer)return;
   const source=ctx.createBufferSource(),env=ctx.createGain(),eq=ctx.createBiquadFilter(),pan=ctx.createStereoPanner?.();
   source.buffer=buffer;source.loop=true;eq.type='lowpass';env.gain.value=0;
   source.connect(eq);eq.connect(env);if(pan){env.connect(pan);pan.connect(to)}else env.connect(to);
   source.start(0,buffer.duration*.37);this.flybyBus={source,env,eq,pan};
  }
  const {source,env,eq,pan}=this.flybyBus,now=ctx.currentTime;
  env.gain.setTargetAtTime(state?(.14+.14*state.load)/(1+(state.distance/95)**2):0,now,.18);
  if(state){
   source.playbackRate.setTargetAtTime((state.heavy?.64:.98)*(1+state.load*.18)*Math.max(.72,Math.min(1.42,1-state.receding/680)),now,.13);
   eq.frequency.setTargetAtTime(410+3900/(1+state.distance/95),now,.2);pan?.pan.setTargetAtTime(state.pan,now,.12);
  }
 }
 drive(to,active,power,boost,cruise,coast,mass){
  const ctx=this.ctx;
  for(const [layer,amount] of [['idle',.095],['thrust',.16*power],['boost',.27*boost],['cruise',.19*cruise]]){
   let bus=this.drives.get(layer);
   if(!bus){
    const file='effects/'+layer,buffer=this.buffers.get(file);if(!buffer){if(active)this.load(file);continue}
    const source=ctx.createBufferSource(),env=ctx.createGain(),eq=ctx.createBiquadFilter();
    eq.type='lowpass';eq.Q.value=.6;source.buffer=buffer;source.loop=true;env.gain.value=0;
    source.connect(eq);eq.connect(env);env.connect(to);source.start(0,buffer.duration*(layer==='idle'?.23:.61));
    bus={source,env,eq};this.drives.set(layer,bus);
   }
   const now=ctx.currentTime;
   bus.source.playbackRate.setTargetAtTime((1-.23*mass)*(.74+.40*power+.19*boost+.13*cruise),now,.28);
   bus.eq.frequency.setTargetAtTime(780+2700*power+1700*boost-320*mass,now,.22);
   bus.env.gain.setTargetAtTime(active?amount*(coast?.12:1):0,now,active?.19:.12);
  }
  return this.drives.has('idle');
 }
}
globalThis.SampleAudio=SampleAudio;
