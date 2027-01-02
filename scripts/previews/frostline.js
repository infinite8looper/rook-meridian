// Loaded only in the capture tab. Both takes fly the same Waylark through the same gate.
function frostlineProjection(ink,winding){
 if(!ink.length||ink.length!==winding.length)throw Error('Mismatched projector surfaces');
 const count=ink.length/4;
 let fieldPixels=0,returnPixels=0,alpha=0,clear=0;
 for(let i=3;i<ink.length;i+=4){
  // The dome is luminous even without any traffic. Only count returns
  // that add visible ink over the field at this same screen coordinate.
  if(winding[i]>10)fieldPixels++;
  if(ink[i]>winding[i]+16)returnPixels++;
  alpha+=ink[i];
  if(ink[i]<=6)clear++;
 }
 const stats={fieldPixels,returnPixels,wireCoverage:returnPixels/count,meanOpacity:alpha/(255*count),clearFraction:clear/count};
 if(fieldPixels<count*.0002||stats.wireCoverage<.0003)
  throw Error('Opening cockpit projection missing windings or contact returns: '+JSON.stringify(stats));
 if(stats.wireCoverage>.09||stats.meanOpacity>.09||stats.clearFraction<.5)
  throw Error('Opening cockpit projection obscures the view: '+JSON.stringify(stats));
 return stats;
}

async function frostlineFlight(){
 p=newPilot('free');p.system='New York';p.port=null;p.concordClearance=true;p.hearthSurvey=1;
 spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:Alaska'),hearth=laneRoutePort('Manhattan');
 const gateBasis=V.basis(gate.yaw,gate.pitch,gate.roll);
 // The surveyed gate may face either way. Fly the face from which Hearth
 // lies beyond the ring so its limb and the traffic remain in the same shot.
 const face=V.dot(gateBasis[2],V.sub(hearth.pos,gate.pos))<0?1:-1;
 flight.pos=mountToWorld([15,12,face*gate.scale*14],gate.pos,gateBasis,1);
 // Look across Hearth’s limb toward the gate on the surveyed orbital route.
 const towardGate=V.unit(V.sub(gate.pos,flight.pos)),towardPlanet=V.unit(V.sub(hearth.pos,flight.pos));
 const across=V.unit(V.sub(towardPlanet,V.mul(towardGate,V.dot(towardPlanet,towardGate))));
 const tilt=24*Math.PI/180,forward=V.add(V.mul(towardGate,Math.cos(tilt)),V.mul(across,Math.sin(tilt)));
 flight.yaw=Math.atan2(forward[0],forward[2]);flight.pitch=Math.asin(forward[1]);flight.roll=0;
 flight.direction=V.basis(flight.yaw,flight.pitch);flight.cam=null;flight.vel=[0,0,0];flight.throttle=0;flight.speed=0;
 flight.view='cockpit';focusId=hearth.id;showHUD();
 updateHUD();loadFlightArt();Art.cache('art/transit-filaments.webp');
 gameLoop(lastRender+1000/30);
 await Promise.all([...Art.images.values()].map(im=>im.decode()));await document.fonts.ready;
 gameLoop(lastRender+1000/30);
 if(!renderer.gl||!ui.deck||!projectorOnline()||!projectorLayer?.width)throw Error('Active holographic WebGL cockpit required');
 // Verify the visible compositor. A detached canvas can contain the correct
 // pixels even when the actual instrument stack covers the projection.
 if(projectorLayer.parentNode!==ui||projectorLayer.hidden||getComputedStyle(projectorLayer).pointerEvents!=='none')
  throw Error('Projector is detached, hidden or intercepting cockpit controls');
 const frontDepth=Number(getComputedStyle(projectorLayer).zIndex),deckDepth=parseInt(getComputedStyle(ui.deck.stage).zIndex)||0;
 if(!(frontDepth>deckDepth))throw Error('The hologram is behind the instrument screens');
 // Catch both a missing projection and a return of the solid tinted video layer.
 const ink=projectorLayer.getContext('2d').getImageData(0,0,projectorLayer.width,projectorLayer.height).data;
 const winding=projectorField.getContext('2d').getImageData(0,0,projectorField.width,projectorField.height).data;
 const projection=frostlineProjection(ink,winding);
 for(const face of [ui.deck.port,ui.deck.center,ui.deck.starboard]){
  const box=face.getBoundingClientRect(),xScale=projectorField.width/innerWidth,yScale=projectorField.height/innerHeight;
  let crossings=0;
  for(let y=Math.floor((box.top+.22*box.height)*yScale);y<(box.top+.78*box.height)*yScale;y++)
   for(let x=Math.floor((box.left+.22*box.width)*xScale);x<(box.left+.78*box.width)*xScale;x++)
    if(winding[4*(y*projectorField.width+x)+3]>6)crossings++;
  if(crossings<8)throw Error('The spherical field missed an instrument face');
 }
 if(!renderer.projectorContacts?.has(hearth)||!renderer.projectorContacts.has(gate))
  throw Error('Opening frame lacks the planet or gate contact');
 const offset=V.sub(hearth.pos,renderer.cam.eye),distance=Math.hypot(...offset);
 const diameter=2*Math.asin(hearth.r/distance)*180/Math.PI;
 // Sample the clear windshield. Both terrain and sky must appear inside the glass.
 const [right,up,ahead]=renderer.cam.basis;
 let terrain=0,rays=0;
 for(const x of [.3,.37,.44,.51,.58,.65,.72])for(const y of [.23,.31,.39,.47,.55]){
  const ray=V.unit(V.add(ahead,V.add(V.mul(right,(2*x-1)*renderer.lens[0]),V.mul(up,(1-2*y)*renderer.lens[1]))));
  const along=V.dot(ray,offset);rays++;
  if(along>0&&distance*distance-along*along<hearth.r*hearth.r)terrain++;
 }
 if(diameter<35||terrain<7||terrain===rays)throw Error('Hearth missed the opening windshield: '+JSON.stringify({diameter,terrain,rays}));
 let frames=0,entered=false,exited=false,tunnel=false,arrivalFrame=null,tunnelFrame=null;
 return {
  step(draw){
   if(frames===63){
    focusId=gate.id;updateHUD();
    const dock=ui.querySelector('[data-mode=dock]');if(!dock)throw Error('No Dock control on the HUD');dock.click();
    if(flight.auto!==gate.id&&transit?.e!==gate)throw Error('Frostline dock request failed');
   }
   if(draw)gameLoop(lastRender+1000/30);
   else{for(let i=0;i<4;i++)updateFlight(1/120);tickSoundtrack(1/30)}
   const inTunnel=(jumpPresentation()?.opacity||0)>.95;
   const still=frames===45?'frostline-gate':inTunnel&&!tunnel?'jump-tunnel':null;
   entered||=transit?.e===gate;tunnel||=inTunnel;exited||=p.system==='Alaska'&&!transit;
   if(!projectorOnline())throw Error('Sphere projector turned off during crossing');
   if(inTunnel)tunnelFrame??=frames;
   if(exited)arrivalFrame??=frames;
   frames++;
   // Leave time for the destination recording after the receiving brake releases.
   return {still,finished:exited&&frames-arrivalFrame>=105};
  },
  result(){return {entered,tunnel,exited,tunnelFrame,arrivalFrame,system:p.system,frames,diameter,terrain,rays,...projection}}
 };
}
// This function runs on the browser's audio render thread in capture tabs.
// Store contiguous mixer samples. Wall-clock recording can lose whole words
// when a software renderer or the operating system stalls audio delivery.
function installCaptureProcessor(){
 class GameMixerCapture extends AudioWorkletProcessor{
  constructor(){super();this.port.onmessage=({data})=>{this.start=data.start;this.length=data.length;this.count=0;this.block=new Int16Array(8192)}}
  process(inputs){
   if(this.finished)return false;
   if(this.start==null)return true;
   const [left,right=left]=inputs[0],size=left?.length||128;
   for(let i=Math.max(0,this.start-currentFrame);i<size;i++){
    const at=this.count%4096;
    this.block[at*2]=Math.round(Math.min(1,Math.max(-1,left?.[i]||0))*32767);
    this.block[at*2+1]=Math.round(Math.min(1,Math.max(-1,right?.[i]||0))*32767);
    ++this.count;
    if(at===4095||this.count===this.length){
     const end=this.count===this.length,block=this.block.subarray(0,2*(at+1));
     if(end)this.finished=true;
     this.port.postMessage({block,end},[block.buffer]);
     if(end)return false;
     this.block=new Int16Array(8192);
    }
   }
   return true;
  }
 }
 registerProcessor('game-mixer-capture',GameMixerCapture);
}
function stereoWave(chunks,rate,length){
 const bytes=new Uint8Array(44+length*4),header=new DataView(bytes.buffer);
 const marker=(at,s)=>bytes.set(Array.from(s,c=>c.charCodeAt(0)),at);
 marker(0,'RIFF');header.setUint32(4,bytes.length-8,true);marker(8,'WAVE');marker(12,'fmt ');
 header.setUint32(16,16,true);header.setUint16(20,1,true);header.setUint16(22,2,true);
 header.setUint32(24,rate,true);header.setUint32(28,rate*4,true);header.setUint16(32,4,true);header.setUint16(34,16,true);
 marker(36,'data');header.setUint32(40,length*4,true);
 const samples=new Int16Array(bytes.buffer,44);let offset=0;
 for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length}
 if(offset!==samples.length)throw Error('Incomplete game mixer capture');
 let text='';for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(text);
}
// Without a graphics card, reading back the new cockpit's glass can freeze the
// page for several seconds. Let that finish before the sound clock starts.
async function flightGlassReady(){
 let asked=null;
 for(const start=performance.now();;){
  const fit=cockpitFit(ship()),im=Art.images.get(fit.path);
  if(im&&im===asked&&!flightGlassPending.has(im))return;
  if(im?.naturalWidth&&im!==asked){asked=im;prepareFlightGlass(im,fit,false)}
  if(performance.now()-start>60000)throw Error('The cockpit glass did not finish loading');
  await new Promise(resolve=>setTimeout(resolve,50));
 }
}
async function recordGameSound(frames,step,configure,voiceTakes=[]){
 let output;
 const prepared=new Map(),connect=AudioNode.prototype.connect,AudioElement=window.Audio;
 AudioNode.prototype.connect=function(destination,...args){
  // Keep the device branch silent. The worklet reads this bus and emits
  // zeros to the destination so the audio clock continues during capture.
  if(destination===this.context.destination){output??=this.context.createGain();return connect.call(this,output,...args)}
  return connect.call(this,destination,...args);
 };
 window.Audio=class extends AudioElement{
  constructor(src){
   if(prepared.has(src)){const media=prepared.get(src);prepared.delete(src);return media}
   super(...arguments);
   if(src&&output){const source=output.context.createMediaElementSource(this);source.connect(output.context.destination)}
  }
 };
 try{
  AudioDeck.unlock();
  if(!output)throw Error('No game mixer to record');
  const ctx=output.context;await ctx.resume();
  const module=URL.createObjectURL(new Blob(['('+installCaptureProcessor.toString()+')()'],{type:'application/javascript'}));
  try{await ctx.audioWorklet.addModule(module)}finally{URL.revokeObjectURL(module)}
  const tap=new AudioWorkletNode(ctx,'game-mixer-capture',{channelCount:2,channelCountMode:'explicit'});
  connect.call(output,tap);connect.call(tap,ctx.destination);
  // The tap outputs silence to the device while copying its stereo input.
  configure();
  if(typeof p!=='undefined'&&p)await flightGlassReady();
  // The first HTML media decoder can take several hundred milliseconds to
  // open on a cold browser. Prime the actual takes through the same graph,
  // rewind, then hand each ready element to the game's ordinary speak call.
  await Promise.all(voiceTakes.map(async src=>{
   const el=new Audio(src);el.preload='auto';el.muted=true;
   await el.play();
   await new Promise(resolve=>setTimeout(resolve,140));
   el.pause();
   const rewound=new Promise((resolve,reject)=>{el.onseeked=resolve;el.onerror=()=>reject(Error('Could not prepare '+src))});
   el.currentTime=0;await rewound;el.onseeked=el.onerror=null;
   el.muted=false;prepared.set(src,el);
  }));
  const chunks=[],completed=new Promise((resolve,reject)=>{
   tap.port.onmessage=({data})=>{chunks.push(data.block);if(data.end)resolve()};
   tap.onprocessorerror=()=>reject(Error('The game mixer capture stopped'));
  });
  const hz=ctx.sampleRate,start=Math.ceil((ctx.currentTime+.25)*hz),length=Math.round(frames*hz/30);
  tap.port.postMessage({start,length});
  for(let i=0;i<frames;i++){
   const target=start/hz+i/30;
   while(ctx.currentTime<target)await new Promise(r=>setTimeout(r,Math.min(15,Math.max(1,(target-ctx.currentTime)*1000))));
   step(i,ctx.currentTime-start/hz);
  }
  await completed;tap.disconnect();output.disconnect();
  return stereoWave(chunks,hz,length);
 }finally{AudioNode.prototype.connect=connect;window.Audio=AudioElement}
}
async function frostlineSound(frames){
 const flight=frostlineAudioFlight,calls=new Map();
 const voices=[VoiceBank.frostlineFog,VoiceBank.arrivalLine('Alaska')].map(line=>VoiceBank.key(line,'Ship computer'));
 const sound=await recordGameSound(frames,(_frame,elapsed)=>{
  flight.step(false);
  for(const key of voices)rememberPreviewVoice(calls,key,elapsed);
 },()=>AudioDeck.setVoice(true),voices.map(key=>VoiceBank.clips[key]));
 if(!flight.result().exited)throw Error('Audio pilot never reached Frostline');
 if(calls.size!==voices.length)throw Error('Missing Frostline visibility or arrival recording');
 return {wav:sound,radio:voices.map(key=>calls.get(key))};
}
function rememberPreviewVoice(calls,key,elapsed){
 if(calls.has(key))return;
 const playhead=AudioDeck.recordedTime(key);
 if(playhead>.05)calls.set(key,{at:elapsed-playhead,path:VoiceBank.clips[key]});
}
async function openingSound(hearth){
 const frames=Math.round((hearth?hearthArrivalEnd:havenOpeningEnd)*30);
 if(hearth)await previewRoom('Hearth receiving hall sound',arrivalTalk.preload,()=>arrivalTalk.ready(30));
 return recordGameSound(frames,i=>{
  if(i)(hearth?updateHearthArrival:updateHavenOpening)(1/30,false);
  tickSoundtrack(1/30);
 },()=>{AudioDeck.setVoice(true);startPilot('classic');if(hearth)advanceScene(true)});
}
async function workshopVisitSound(room){
 // The audio pass runs the real controls, clock and mixer at wall-clock
 // speed. Drawing the shop a second time can delay the opening voice while
 // the GPU compiles the room materials. The picture pass draws every frame.
 const drawLab=renderBeckfordLab,drawShop=renderLanternWorkshop,drawTobin=renderTobinWorkshop;
 try{
  renderBeckfordLab=renderLanternWorkshop=renderTobinWorkshop=()=>{};
  // This pass has its own browser tab. Installing the lookout can block
  // the first speak() well past the worklet's start even without a draw.
  // Warm the same model as the picture pass before starting either clock.
  if(room==='lantern'){
   await motorCast.preload(['lookout']);
   if(!motorCast.has('lookout'))throw Error('Missing fitted Lantern lookout');
  }
  return await recordGameSound(workshopVisits[room].seconds*30,i=>{
    if(i===0)(room==='beckford'?showBeckford:showOutlawRoom)();
    else (room==='tobin'?advanceTobinBench:room==='lantern'?advanceLanternPress:advanceBeckfordBench)(1/30);
    workshopVisitInput(room,i,30);tickSoundtrack(1/30);
  },()=>{
    AudioDeck.setVoice(false);workshopVisitBegin(room);AudioDeck.setVoice(true);
  },workshopVisitLines(room)
    .map(([speaker,line])=>VoiceBank.clips[VoiceBank.key(line,speaker)]));
 }finally{renderBeckfordLab=drawLab;renderLanternWorkshop=drawShop;renderTobinWorkshop=drawTobin}
}
async function surfaceTransferSound(ticks,departure,port){
 // Keep the flight clocks, climb speed, clearance and radio running on
 // the live mixer without drawing the harbor or orbit a second time.
 const pad=renderPortVista,worldView=renderWorld,overlayView=overlayFlight,hud=updateHUD;
 try{
  renderPortVista=renderWorld=overlayFlight=updateHUD=()=>{};
  const wave=await recordGameSound(ticks,i=>{
   if(i&&mode==='approach')approachFrame(1/30);
   else if(i&&mode==='flight')updateFlight(1/30);
   tickSoundtrack(1/30);
  },()=>{
   AudioDeck.setVoice(false);
   if(port==='Padua Base')beginProjectorPreview(true);
   else beginCopperfieldPreview(departure,port);
  });
  const arrived=departure?mode==='flight'&&p.port===null:mode==='station'&&p.port===port;
  if(flight.sequence||!arrived)throw Error('Mixer take missed the port transfer at '+port);
  return wave;
 }finally{
  renderPortVista=pad;
  renderWorld=worldView;
  overlayFlight=overlayView;
  updateHUD=hud;
 }
}
async function barVisitSound(){
 // The live bar buttons draw the next camera before speaking. Keep those
 // controls on the mixer clock while the separate picture pass draws the room.
 const draw=renderHearthBar;
 try{
  renderHearthBar=()=>{};
  // Unpacking the people can block the first speak(), as in Lantern below.
  await previewRoom('Arrivals bar sound',()=>{barEntrance.preload();counterTalk.preload();barAisle.preload()},
   ()=>barEntrance.ready()&&counterTalk.ready()&&barAisle.ready());
  const takes=hearthMeetings.bar.slice(0,3).map(([speaker,line])=>VoiceBank.clips[VoiceBank.key(line,speaker)]);
  return await recordGameSound(46*30,i=>{barVisitInput(i,30);tickSoundtrack(1/30)},()=>{
   AudioDeck.setVoice(true);p=newPilot('classic');spawnLocal();beginHearthRecruitment();
  },takes);
 }finally{renderHearthBar=draw}
}
async function boothVisitSound(){
 // As above, for the evening's last conversation. Its first line opens the
 // film, so the room is shown only once the mixer is recording.
 const draw=renderReunion,keys=['coat','recovery','terms','keep','replyKeep'];
 try{
  renderReunion=()=>{};
  await previewRoom('Last booth sound',lastBooth.preload,lastBooth.ready,lastBooth.pictures);
  const takes=keys.map(key=>{const [speaker,line]=sphereTalk[key];return VoiceBank.clips[VoiceBank.key(line,speaker)]});
  return await recordGameSound(43*30,i=>{if(!i)showEvacuationRoom();boothVisitInput(i,30);tickSoundtrack(1/30)},()=>{
   AudioDeck.setVoice(true);p=newPilot('classic');
   const chapter=ClassicStory[12],step=chapter.steps.findIndex(s=>s.evacRoom==='home'),st=chapter.steps[step];
   Object.assign(p,{chapter:12,system:st.system||chapter.system,port:st.targetName||null,mission:{source:'story',index:12,step,n:0,system:st.system||chapter.system,evacRevision:1,evacLine:'coat'}});
   spawnLocal();stationPage('concourse');
  },takes);
 }finally{renderReunion=draw}
}
async function frostlineRadioPreview(){
 // Start on the cleared approach. The pilot flies across the sentry perimeter
 // and the mission itself schedules all three recordings and both music cues.
 const keys=['fenceChallenge','fenceReply','fenceBreak'];
 const voices=keys.map(key=>{
  const [speaker,line]=rescueTalk[key];return VoiceBank.key(line,speaker);
 });
 const calls=new Map(),challengeNotes=new Set(),attackNotes=new Set();
 let orders,scoreState;
 const tick=AudioDeck.tick,note=SampleAudio.prototype.note;
 AudioDeck.tick=function(dt,state){
  scoreState=state;
  try{return tick.call(this,dt,state)}finally{scoreState=null}
 };
 SampleAudio.prototype.note=function(voice,bus,at,pitch,duration,...rest){
  // Inspect the notes the live mixer schedules while it processes each cue.
  if(scoreState?.gateChallenge&&scoreState.combatCleared&&!scoreState.combat)challengeNotes.add(voice);
  if(orders?.breakAt!=null&&scoreState?.combat){
   if(voice==='horn'&&duration===.72||voice==='spiccato'&&duration===.52||voice==='drum')attackNotes.add(voice);
  }
  return note.call(this,voice,bus,at,pitch,duration,...rest);
 };
 try{
  const wav=await recordGameSound(32*30,(_frame,elapsed)=>{
   updateFlight(1/30);tickSoundtrack(1/30);
   const i=keys.indexOf(radio?.flightOrder);
   if(i>=0)rememberPreviewVoice(calls,voices[i],elapsed);
  },()=>{
   AudioDeck.setVoice(false);
   p=newPilot('classic');Object.assign(p,{system:'New York',chapter:10,zone21Survey:1,vigilSurvey:1});
   p.mission={source:'story',index:10,step:5,system:p.system,foldCrossed:true,rescueRevision:1};
   spawnLocal();enterFlight();
   const s=expeditionState();orders=s.vigilArray;
   Object.assign(orders,{clock:65,convoyAt:0,deployed:true,watchArrived:true,gateWatch:true,approachOrder:true});
   s.lost=['dish','battery0','battery1',...Array.from({length:6},(_,i)=>'screen'+i)];
   rescuePhase('fence');
   const sentry=expeditionShip('gateWatch0'),inward=V.unit(V.sub(sentry.pos,expeditionShip('strider').pos));
   flight.pos=V.sub(sentry.pos,V.mul(inward,9045));flight.vel=V.mul(inward,65);
   flight.yaw=Math.atan2(inward[0],inward[2]);flight.pitch=Math.asin(inward[1]);
   flight.speed=65;flight.throttle=.6;
   AudioDeck.setMusic(true);AudioDeck.setVoice(true);
  },voices.map(key=>VoiceBank.clips[key]));
  if(calls.size!==keys.length||orders.breakAt==null||!keys.every(key=>orders.heard.includes(key)))
   throw Error('Gate recording missed the sentry, reply or attack order: '+voices.filter(key=>!calls.has(key)).join(', '));
  if(!['cello','viola','horn','upright'].every(voice=>challengeNotes.has(voice))||
     !['horn','spiccato','drum'].every(voice=>attackNotes.has(voice)))
   throw Error('Gate score missing challenge or battle instruments: '+JSON.stringify([[...challengeNotes],[...attackNotes]]));
  return {wav,radio:voices.map(key=>calls.get(key))};
 }finally{AudioDeck.tick=tick;SampleAudio.prototype.note=note}
}
// Stage the listening position once. The take is driven entirely by the live
// carrier batteries, moving rounds and mission fuses from this game build.
async function carrierBattlePreview(){
 let battle;
 const wav=await recordGameSound(14*30,()=>{
  for(let i=0;i<2;i++)updateFlight(1/60);
  tickSoundtrack(1/30);
 },()=>{
  AudioDeck.setMusic(false);AudioDeck.setVoice(false);
  p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,zone21Survey:1,
   prisonSurvey:1,hearthSurvey:1,vigilSurvey:1,iversAboard:true,striderFell:true,downriverBoats:{escaped:[],lost:[]}});
  p.ship=U.ships.findIndex(h=>h.registry==='Anubis');p.hardware.shield=hullShieldKit().id;
  p.hull=maxHull();p.shield=maxShield();
  p.mission={source:'story',index:10,step:9,system:p.system,rescueRevision:1,ferryOrigin:'Texas',
   prisonWing:Object.fromEntries(['kade','ward','cruiserEscort0','cruiserEscort1','cruiserEscort2','selvedge0','selvedge1','selvedge2','selvedge3'].map(k=>[k,{}]))};
  spawnLocal();enterFlight();flight.pos=V.add(slateSurveyPoint(...recoveryMouthFix),[0,0,4000]);
  battle=expeditionState();
  for(let i=0;i<1500&&!battle.prisonReturn.heard.includes('carrierWake');i++){updateRadio(.1);updateRescueFlight(.1)}
  if(!battle.prisonReturn.heard.includes('carrierWake'))throw Error('Night Ferry missed its reveal');
  const cruiser=expeditionShip('recoveryCruiser0');
  flight.pos=V.add(cruiser.pos,[175,85,240]);
  const sight=V.unit(V.sub(cruiser.pos,flight.pos));flight.yaw=Math.atan2(sight[0],sight[2]);
  flight.pitch=Math.asin(sight[1]);flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch);
 });
 const roles=['recoveryCruiser0','recoveryCruiser1','recoveryCruiser2'];
 if(!roles.every(role=>Number.isFinite(battle.prisonReturn.breaches?.[role])&&battle.lost.includes(role)))
  throw Error('Carrier recording missed a live impact or cruiser breakup');
 return {wav,radio:[]};
}
async function juniperRescuePreview(){
 const keys=['clear','owe'],voices=keys.map(key=>VoiceBank.key(lairTalk[key][1],lairTalk[key][0]));
 const calls=new Map(),cues=[];let sortie,last;
 const wav=await recordGameSound(29*30,(_frame,elapsed)=>{
  updateFlight(1/30);tickSoundtrack(1/30);
  const cue=lairScore(sortie);if(cues.at(-1)!==cue)cues.push(cue);
  const i=keys.indexOf(radio?.flightOrder);if(i>=0)rememberPreviewVoice(calls,voices[i],elapsed);
 },()=>{
  AudioDeck.setVoice(false);p=newPilot('classic');
  Object.assign(p,{chapter:11,system:'Omicron Minor',port:null,juniperSurvey:1,cellCustody:'Rook'});
  p.mission={source:'story',index:11,step:2,n:0,system:p.system,lairRevision:1,lairChart:1,colonyWing:1};
  spawnLocal();enterFlight();sortie=lairState();flight.pos=cellPortal().pos.slice();
  const step=()=>{updateLairFlight(.25);updateRadio(.25);for(const e of colonyFoes())moveColonyRescue(e,sortie,.01)};
  for(let i=0;i<280;i++)step();
  for(const e of colonyFoes().filter(e=>e.colonyWatch===0&&!e.capital))hurt(e,1e5);
  for(let i=0;i<500;i++)step();
  last=colonyFoes().find(e=>e.capital);
  for(const e of colonyFoes())if(e!==last)hurt(e,1e5);
  const shot={source:expeditionShip('otto').id};
  for(let i=0;i<3;i++)applyKesselHit(last,shot);
  AudioDeck.setMusic(true);AudioDeck.setVoice(true);
 },voices.map(key=>VoiceBank.clips[key]));
 if(!last.dead||calls.size!==2||cues.join('/')!=='lairBattle/lairRelief'||!keys.every(key=>sortie.colonyRescue.heard.includes(key)))
  throw Error('Juniper take missed its final gunboat, radio exchange or score change: '+JSON.stringify([last.dead,[...calls.keys()],cues]));
 return {wav,radio:voices.map(key=>calls.get(key))};
}
async function documentationSound(name){
 if(name==='juniper-rescue')return juniperRescuePreview();
 if(name==='frostline-radio')return frostlineRadioPreview();
 if(name==='carrier-battle')return carrierBattlePreview();
 p=newPilot('free');spawnLocal();enterFlight();
 const score=name==='score';
 const setPort=(system,port,room)=>{p.system=system;p.port=port;spawnLocal();stationPage(room)};
 const wav=await recordGameSound(score?60*30:24*30,frame=>{
  if(score){
   if(frame===300)setPort('New York','Newark Station','bar');
   if(frame===630)stationPage('ships');
   if(frame===930)setPort('Leeds','Leeds','market');
   if(frame===1470){p.port=null;spawnLocal();enterFlight();makeEnemy(V.add(flight.pos,[20,10,240]))}
  }else{
   if(frame===0)flight.throttle=1;
   if(frame===90)keys.add('Tab');
   if(frame===180)keys.delete('Tab');
   if(frame%12===0&&frame>=210&&frame<285)firePrimary();
   if(frame===310||frame===370){const enemy=makeEnemy(V.add(flight.pos,[0,0,130]));hurt(enemy,1e5)}
   if(frame===420){const gate=laneRoutePort('gate:Alaska');p.concordClearance=true;
    flight.pos=mountToWorld([0,0,-gate.scale*3],gate.pos,V.basis(gate.yaw,gate.pitch,gate.roll),1);maneuver('dock',gate)}
  }
  if(mode==='flight')for(let i=0;i<4;i++)updateFlight(1/120);
  tickSoundtrack(1/30);
 },()=>{AudioDeck.setVoice(false);AudioDeck.setMusic(score)});
 return {wav,radio:[]};
}
