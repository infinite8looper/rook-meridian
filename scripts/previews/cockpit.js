async function cockpitPreview({ship:hull='Waylark',panel}){
 p=newPilot('free');p.ship=U.ships.findIndex(s=>s.name===hull);
 if(p.ship<0)throw Error('Missing flight deck '+hull);
 spawnLocal();enterFlight();flight.view='cockpit';flight.cam=null;flight.throttle=0;radio=null;
 const frame=()=>{renderFlightFrame(1/60);updateHUD()};
 const point=(origin,axis)=>{
  flight.pos=origin;flight.yaw=Math.atan2(axis[0],axis[2]);flight.pitch=Math.asin(axis[1]);
  flight.roll=0;flight.direction=V.basis(flight.yaw,flight.pitch);
 };
 Art.cache(cockpitFit(ship()).path);await Art.images.get(cockpitFit(ship()).path).decode();frame();
 if(!panel){
  const gate=laneRoutePort('gate:Alaska'),b=V.basis(gate.yaw,gate.pitch,gate.roll);
  point(mountToWorld([12,4,-240],gate.pos,b,1),b[2]);focusId=gate.id;flight.throttle=.65;flight.speed=60;
 }else if(panel==='scout-tractor'||panel==='loot-returns'){
  p.cargo.Water=1;p.cargo.Gold=1;
  const selected=ejectCommodity('Water',1);
  flight.pos=V.add(flight.pos,[31,6,12]);const other=ejectCommodity('Gold',1);
  point(V.add(selected.pos,[-24,-12,-130]),[0,0,1]);focusId=selected.id;frame();
  let single,sweep;
  if(panel==='loot-returns'){
   setConsolePage('Returns');ui.querySelector('[data-action="liveband:Loot"]').click();
   ui.querySelector('[data-action="livereturn:'+selected.id+'"]').click();
   const tools=ui.querySelector('.return-tools');single=tools.querySelector('[data-action="flightcmd:tractorone"]');sweep=tools.querySelector('[data-action="flightcmd:KeyB"]');
   flight.consoleLean=1;frame();
  }else [single,sweep]=ui.deck.tractorBank.keys;
  single.click();
  if(!selected.tractor||other.tractor)throw Error('Selected tractor command failed to isolate one case');
  for(let i=0;i<9;i++)updateFlight(.05);
  sweep.click();updateFlight(.09);frame();
  if(!selected.tractor||!other.tractor||flight.tractorTargets.size!==2)throw Error('Area tractor missed a case');
 }else if(panel==='fighter-rotors'){
  const contact=world.find(e=>e.kind==='traffic'&&hasShipManifest(e)&&npcWeaponMounts(e).length>=2);
  if(!contact)throw Error('No fitted contact on the fighter radar');
  point(V.add(contact.pos,[0,3,-155]),[0,0,1]);focusId=contact.id;
  if(!scanShip(contact))throw Error('Fighter could not resolve the contact');
  frame();
  for(const n of [1,0,3,3])ui.deck.rotors.keys[n].click();
  if(target()!==contact||contact.trackedGun==null||mode!=='flight')throw Error('Fighter did not acquire the fitting');
  frame();
 }else if(panel==='courier-dock'){
  const port=laneRoutePort('Newark Station');focusId=port.id;frame();
  const key=ui.deck.courierLevers.keys[1];key.click();
  // Travel is driven by elapsed simulation time. Advance every tick,
  // then draw the settled latch once for this still.
  for(let i=0;i<12;i++)updateFlight(1/60);
  frame();
  if(currentManeuver()!=='dock'||flight.auto!==port.id||key.travel<.99||key.getAttribute('aria-pressed')!=='true')
   throw Error('Dock command did not reach the courier latch');
 }else if(panel==='center'){
  focusId=world.find(e=>e.kind==='station').id;flight.throttle=.2;
 }else if(panel==='tilt'||panel==='combat'){
  const at=flight.pos,range=panel==='tilt'?62:130;
  point(at,[0,0,1]);const bogey=makeEnemy(V.add(at,[0,1,range]));focusId=bogey.id;bogey.yaw=Math.PI;frame();
  if(panel==='tilt'){
   await toggleMotionHelm();dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:{x:0,y:0,z:9.81}}));
   if(motionHelm.mode!=='on')throw Error('Tilt helm failed to calibrate');
   flight.deckNotice=null;
  }else{
   ui.querySelector('[data-action="console:Helm"]').click();
   ui.querySelector('[data-action="console:Combat"]').click();flight.consoleLean=1;
   if(flight.consolePage!=='Combat')throw Error('Combat console closed');
  }
 }else if(panel==='clock'){
  const issuer='Newark Station';
  p.mission={source:'job',step:2,n:0,system:p.system,def:{title:'Priority courier',reward:2750,steps:courierSteps(1,p.system,issuer,p.system,issuer,'sailing-clock')}};
  Object.assign(courierState(),{remaining:72,aboard:true});buildStage();showHUD();courierCall('stamped');frame();
  if(!ui.querySelector('.deck-center .courier-clock'))throw Error('Missing cockpit sailing clock');
 }else{
  const subject=world.find(e=>e.kind==='traffic'&&e.model===7);if(!subject)throw Error('Missing Broadback');
  const pos=V.add(subject.pos,[25,10,-130]);point(pos,V.unit(V.sub(subject.pos,pos)));focusId=subject.id;
  openTargetStatus(subject.id);ui.querySelector('[data-action="contactscan:'+subject.id+'"]').click();
  if(!subject.scanReport||!ui.querySelector('.status-pin'))throw Error('Ship scan failed');
  if(panel==='status')return ()=>{};
  ui.querySelector('.status-pin:not(:disabled)').click();frame();
  ui.querySelector('[data-action="hudschematic"]').click();
  if(!flight.showSchematic)throw Error('Cockpit schematic unavailable');
 }
 return frame;
}

// Compare the two live surfaces through the same cockpit aperture used in flight.
// The returns include their captions, so subtract caption alpha to isolate wires.
function launchInkProbe(){
 const sample=document.createElement('canvas');sample.width=240;sample.height=150;
 const ctx=sample.getContext('2d',{willReadFrequently:true});
 function pixels(layer,frame,w,h,aperture){
  ctx.clearRect(0,0,sample.width,sample.height);
  if(layer?.width){
   ctx.drawImage(layer,0,0,sample.width,sample.height);
   ctx.save();ctx.scale(sample.width/w,sample.height/h);ctx.translate(w/2,h/2);ctx.rotate(frame.roll);
   ctx.globalCompositeOperation=aperture?'destination-out':'destination-in';
   ctx.drawImage(projectorMask(frame).core,frame.left,frame.top,frame.width,frame.height);ctx.restore();
  }
  return ctx.getImageData(0,0,sample.width,sample.height).data;
 }
 return (checkFine=false)=>{
  const w=overlay.clientWidth,h=overlay.clientHeight,frame=pilotPlateFrame(w,h);
  const glass=pixels(canopyProjection?.layer,frame,w,h,true);
  const captions=pixels(projectorCaptions,frame,w,h,false),returns=pixels(projectorReturns,frame,w,h,false);
  const shell=pixels(projectorLayer,frame,w,h,false);
  let coarseInk=0,fineInk=0,glassInk=0,wireInk=0;
  let withoutFine;
  if(checkFine){
   // Isolate the fine winding in the finished shell. The charge front and
   // coarse lines would also cover some of these pixels if measured alone.
   const path=projectorField.minorPath;
   try{
    projectorField.minorPath=new Path2D();drawCockpitProjector(w,h,frame);
    withoutFine=pixels(projectorLayer,frame,w,h,false);
   }finally{projectorField.minorPath=path;drawCockpitProjector(w,h,frame)}
  }
  for(let j=3;j<glass.length;j+=4){
   glassInk+=glass[j];wireInk+=Math.max(0,returns[j]-captions[j]);
   coarseInk+=shell[j];
   if(withoutFine)fineInk+=Math.max(0,shell[j]-withoutFine[j]);
  }
  return [glassInk,wireInk,coarseInk,fineInk];
 };
}
