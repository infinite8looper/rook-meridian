// Loaded only in the capture tab. Both takes fly the same Waylark through the same gate.
async function frostlineFlight(){
 p=newPilot('free');p.system='New York';p.port=null;p.concordClearance=true;spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:Alaska'),b=V.basis(gate.yaw,gate.pitch,gate.roll);
 flight.pos=mountToWorld([15,2,-gate.scale*10],gate.pos,b,1);
 flight.direction=b;flight.yaw=gate.yaw;flight.pitch=gate.pitch;flight.roll=0;flight.cam=null;
 flight.vel=V.mul(b[2],80);flight.throttle=.85;flight.speed=80;flight.view='cockpit';focusId=gate.id;
 showHUD();updateHUD();loadFlightArt();Art.cache('art/transit-filaments.webp');
 gameLoop(lastRender+1000/30);
 await Promise.all([...Art.images.values()].map(im=>im.decode()));await document.fonts.ready;
 gameLoop(lastRender+1000/30);
 if(!renderer.gl)throw Error('WebGL must be active for the flight recording');
 if(!ui.deck)throw Error('The current cockpit controls must be visible in the recording');
 let frames=0,entered=false,exited=false,tunnel=false;
 return {
  step(draw){
   if(frames===19){
    const dock=ui.querySelector('[data-mode=dock]');if(!dock)throw Error('No Dock control on the HUD');dock.click();
    if(flight.auto!==gate.id&&transit?.e!==gate)throw Error('Frostline dock request failed');
   }
   if(draw)gameLoop(lastRender+1000/30);
   else{for(let i=0;i<4;i++)updateFlight(1/120);tickSoundtrack(1/30)}
   entered||=transit?.e===gate;
   tunnel||=(jumpPresentation()?.opacity||0)>.8;
   exited||=p.system==='Alaska'&&!transit;
   frames++;
  },
  result(){return {entered,tunnel,exited,system:p.system,frames}}
 };
}
async function recordGameSound(frames,step,configure){
 // Tap the game mixer and its regular HTML voice player into a recording stream.
 // Neither connection is installed in the shipped game.
 let output;
 const connect=AudioNode.prototype.connect,AudioElement=window.Audio;
 AudioNode.prototype.connect=function(destination,...args){
  if(destination===this.context.destination){
   output??=this.context.createMediaStreamDestination();
   connect.call(this,output);
  }
  return connect.call(this,destination,...args);
 };
 window.Audio=class extends AudioElement{
  constructor(src){
   super(...arguments);
   if(src&&output){const source=output.context.createMediaElementSource(this);source.connect(output.context.destination)}
  }
 };
 AudioDeck.unlock();configure();
 if(!output)throw Error('No game mixer to record');
 await output.context.resume();

 const chunks=[],recorder=new MediaRecorder(output.stream,{mimeType:'audio/webm;codecs=opus'});
 const finished=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=reject});
 recorder.ondataavailable=e=>chunks.push(e.data);
 recorder.start();const start=performance.now();
 for(let i=0;i<frames;i++){
  step(i);
  await new Promise(r=>setTimeout(r,Math.max(0,start+(i+1)*1000/30-performance.now())));
 }
 recorder.stop();await finished;
 const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());let text='';
 for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
 if(bytes.length<1000)throw Error('Empty game audio take');
 return btoa(text);
}

async function frostlineSound(){
 const flight=frostlineAudioFlight;
 const sound=await recordGameSound(180,()=>flight.step(false),()=>AudioDeck.setVoice(true));
 if(!flight.result().exited)throw Error('Audio pilot never reached Frostline');
 return sound;
}
async function documentationSound(name){
 p=newPilot('free');spawnLocal();enterFlight();
 const score=name==='score';
 const setPort=(system,port,room)=>{p.system=system;p.port=port;spawnLocal();stationPage(room)};
 return recordGameSound(score?60*30:24*30,frame=>{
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
}
