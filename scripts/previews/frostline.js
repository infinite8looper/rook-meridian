// Loaded only in the capture tab. Both takes fly the same Waylark through the same gate.
async function frostlineFlight(){
 p=newPilot('free');p.system='New York';p.port=null;p.concordClearance=true;spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:Alaska'),b=V.basis(gate.yaw,gate.pitch,gate.roll);
 flight.pos=mountToWorld([15,2,-gate.scale*10],gate.pos,b,1);
 flight.direction=b;flight.yaw=gate.yaw;flight.pitch=gate.pitch;flight.roll=0;flight.cam=null;
 flight.vel=V.mul(b[2],80);flight.throttle=.85;flight.speed=80;flight.view='cockpit';focusId=gate.id;
 showHUD();updateHUD();loadFlightArt();Art.cache('art/transit-filaments.webp');
 renderWorld(flightCamera(1/30));overlayFlight();updateHUD();
 await Promise.all([...Art.images.values()].map(im=>im.decode()));await document.fonts.ready;
 renderWorld(flightCamera(1/30));overlayFlight();updateHUD();
 if(!renderer.gl)throw Error('WebGL must be active for the flight recording');
 if(!ui.deck)throw Error('The current cockpit controls must be visible in the recording');
 let frames=0,entered=false,exited=false,tunnel=false;
 return {
  step(draw){
   if(frames===19){
    maneuver('dock',gate);
    if(flight.auto!==gate.id&&transit?.e!==gate)throw Error('Frostline dock request failed');
   }
   for(let i=0;i<4;i++)updateFlight(1/120);
   entered||=transit?.e===gate;
   tunnel||=(jumpPresentation()?.opacity||0)>.8;
   exited||=p.system==='Alaska'&&!transit;
   if(draw){renderWorld(flightCamera(1/30));overlayFlight();updateHUD()}
   tickSoundtrack(1/30);frames++;
  },
  result(){return {entered,tunnel,exited,system:p.system,frames}}
 };
}
async function frostlineSound(){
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
 AudioDeck.unlock();AudioDeck.setVoice(true);
 if(!output)throw Error('No game mixer to record');
 await output.context.resume();
 const flight=frostlineAudioFlight;
 const chunks=[],recorder=new MediaRecorder(output.stream,{mimeType:'audio/webm;codecs=opus'});
 const finished=new Promise((resolve,reject)=>{recorder.onstop=resolve;recorder.onerror=reject});
 recorder.ondataavailable=e=>chunks.push(e.data);
 recorder.start();const start=performance.now();
 for(let i=0;i<180;i++){
  flight.step(false);
  await new Promise(r=>setTimeout(r,Math.max(0,start+(i+1)*1000/30-performance.now())));
 }
 recorder.stop();await finished;
 const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());let text='';
 for(let i=0;i<bytes.length;i+=16384)text+=String.fromCharCode(...bytes.subarray(i,i+16384));
 if(!flight.result().exited||bytes.length<1000)throw Error('Audio take did not complete');
 return btoa(text);
}
