// Loaded only in the capture tab. Both takes fly the same Waylark through the same gate.
async function frostlineFlight(){
 p=newPilot('free');p.system='New York';p.port=null;p.concordClearance=true;p.hearthSurvey=1;
 spawnLocal();enterFlight();
 const gate=laneRoutePort('gate:Alaska'),hearth=laneRoutePort('Manhattan');
 const gateBasis=V.basis(gate.yaw,gate.pitch,gate.roll);
 flight.pos=mountToWorld([15,12,-gate.scale*14],gate.pos,gateBasis,1);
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
 let marked=0,fieldPixels=0,returnPixels=0;
 for(let i=3;i<ink.length;i+=4){
  if(ink[i]>16)marked++;
  if(winding[i]>10)fieldPixels++;
  if(ink[i]>winding[i]+16)returnPixels++;
 }
 if(fieldPixels<ink.length/4*.0002||returnPixels<ink.length/4*.0002)
  throw Error('The opening requires both the spherical windings and live contact returns: '+[fieldPixels,returnPixels]);
 for(const face of [ui.deck.port,ui.deck.center,ui.deck.starboard]){
  const box=face.getBoundingClientRect(),xScale=projectorField.width/innerWidth,yScale=projectorField.height/innerHeight;
  let crossings=0;
  for(let y=Math.floor((box.top+.22*box.height)*yScale);y<(box.top+.78*box.height)*yScale;y++)
   for(let x=Math.floor((box.left+.22*box.width)*xScale);x<(box.left+.78*box.width)*xScale;x++)
    if(winding[4*(y*projectorField.width+x)+3]>6)crossings++;
  if(crossings<8)throw Error('The spherical field missed an instrument face');
 }
 const wireCoverage=marked/(ink.length/4);
 if(wireCoverage<.0003||wireCoverage>.09||!renderer.projectorContacts?.has(hearth)||!renderer.projectorContacts.has(gate))
  throw Error('Opening frame lacks the sparse planet and gate projection: '+wireCoverage);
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
 let frames=0,entered=false,exited=false,tunnel=false;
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
   frames++;
   return still;
  },
  result(){return {entered,tunnel,exited,system:p.system,frames,diameter,terrain,rays,wireCoverage,fieldPixels,returnPixels}}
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

async function frostlineSound(frames){
 const flight=frostlineAudioFlight;
 const sound=await recordGameSound(frames,()=>flight.step(false),()=>AudioDeck.setVoice(true));
 if(!flight.result().exited)throw Error('Audio pilot never reached Frostline');
 return sound;
}
async function havenOpeningSound(){
 const frames=Math.round(havenOpeningEnd*30);
 return recordGameSound(frames,i=>{
  if(i)updateHavenOpening(1/30,false);
  tickSoundtrack(1/30);
 },()=>{AudioDeck.setVoice(true);startPilot('classic')});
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
