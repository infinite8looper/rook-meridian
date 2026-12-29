'use strict';
// Classify by the physical screen in CSS pixels. Resizing a desktop
// window, opening the keyboard or splitting a tablet must not stop flight.
let turningPhone=false;
let landscapeAngle=null,phoneTurnCount=0;
// At a station simulation time stands still, but a playing instrument
// must advance with its sound, including through a phone turn.
let phoneHoldStart=0,phoneHoldTotal=0;
function instrumentTime(){
 return (turningPhone?phoneHoldStart:performance.now())-phoneHoldTotal;
}
function phoneDisplay(){
 const screen=globalThis.screen;
 return !!(globalThis.navigator?.maxTouchPoints>0&&screen?.width&&screen.height&&
   Math.min(screen.width,screen.height)<=540);
}
function updateTurnButton(){
 const button=document.getElementById('turn-fullscreen');
 if(!button)return;
 const full=!!document.fullscreenElement;
 button.hidden=full?!document.exitFullscreen:!(document.fullscreenEnabled&&
  document.documentElement.requestFullscreen&&globalThis.screen?.orientation?.lock);
 button.textContent=full?'Exit fullscreen':'Fullscreen landscape';
 button.disabled=false;
}
function syncPhoneTurn(){
 // A soft keyboard can make the viewport wider than it is tall without a
 // turn. Check the physical short side too. Older phones sometimes report
 // fixed portrait screen dimensions even when the viewport has rotated.
 const phone=phoneDisplay();
 const hold=phone&&(innerWidth<=innerHeight||
  innerWidth<=Math.min(screen.width,screen.height)&&
  (screen.orientation?.type?.startsWith('portrait')??screen.width<screen.height));
 // A half turn can skip portrait entirely, even the resize event. A held
 // finger then belongs to the old cockpit. Keep ordinary toolbar resizes
 // from interrupting a drag or resetting the pilot's tilt calibration.
 const angle=phone&&!hold?(screen.orientation?.angle??globalThis.orientation??screen.orientation?.type??null):null;
 if(landscapeAngle!==null&&angle!==null&&angle!==landscapeAngle){
  phoneTurnCount++;
  releaseInputs();
  if(page==='map')drawChart(); // Drop any pan started on the previous side.
  if(mode==='flight'){hudClock=1;ui.aftLayout?.invalidate()}
 }
 landscapeAngle=angle;
 if(hold===turningPhone)return;
 const prompt=document.getElementById('phone-turn');
 if(!prompt)return;
 if(hold)phoneHoldStart=performance.now();
 else phoneHoldTotal+=performance.now()-phoneHoldStart;
 turningPhone=hold;
 phoneTurnCount++;
 releaseInputs();
 lastRender=0;
 AudioDeck.holdForTurn?.(hold);
 if(hold){
  updateTurnButton();
  document.getElementById('turn-help').textContent='If the screen stays upright, turn off rotation lock.';
  document.getElementById('turn-state').textContent=mode==='home'?
   'Play in landscape to see the full flight deck.':'Game paused. Turn either way to resume.';
  if(prompt.showModal)prompt.showModal();
  else {prompt.setAttribute('open','');ui.inert=true}
 }else{
  if(prompt.close)prompt.close();
  else {prompt.removeAttribute('open');ui.inert=false}
  if(mode==='flight'){hudClock=1;ui.aftLayout?.invalidate()}
  // The short station layout scrolls the whole panel. A taller portrait
  // viewport can reset that offset while the turn prompt is covering it.
  if(mode==='station')document.querySelector('.glass-player.playing')?.scrollIntoView({block:'nearest',behavior:'instant'});
 }
}
function installPhoneLayout(){
 const prompt=document.getElementById('phone-turn');
 if(!prompt)return;
 prompt.addEventListener('cancel',e=>e.preventDefault());
 addEventListener('resize',syncPhoneTurn);
 addEventListener('pageshow',syncPhoneTurn);
 addEventListener('orientationchange',syncPhoneTurn);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncPhoneTurn()});
 globalThis.screen?.orientation?.addEventListener?.('change',syncPhoneTurn);
 const button=document.getElementById('turn-fullscreen');
 function manualTurn(){
  if(turningPhone)document.getElementById('turn-help').textContent='Turn off rotation lock, then turn your phone sideways.';
 }
 button?.addEventListener('click',async()=>{
  if(!turningPhone||button.disabled)return;
  button.disabled=true;
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else await document.documentElement.requestFullscreen();
  }catch{updateTurnButton();manualTurn()}
 });
 // Fullscreen can also start from the regular game menu. The orientation
 // request alone never dismisses the prompt. Wait for the actual resize.
 document.addEventListener('fullscreenchange',async()=>{
  if(turningPhone)updateTurnButton();
  if(!document.fullscreenElement||!phoneDisplay())return;
  try{await screen.orientation?.lock?.('landscape')}catch{manualTurn()}
 });
 syncPhoneTurn();
}
const motionHelm={mode:'off',neutral:null,last:0,angle:null,yaw:0,pitch:0,gravity:0,resumed:false,dismissed:false};
let touchPress=null,secondTouch=null,touchShot=null,wasTouchAim=false;
function centerMotionHelm(){
 motionHelm.neutral=null;motionHelm.last=0;motionHelm.yaw=motionHelm.pitch=0;
}
function readHelmMotion(event){
 if(turningPhone)return;
 const g=event.accelerationIncludingGravity;
 if(!g||![g.x,g.y,g.z].every(Number.isFinite))return;
 const length=Math.hypot(g.x,g.y,g.z);
 if(length<5||length>15)return;
 const angle=globalThis.screen?.orientation?.angle??globalThis.orientation??0;
 const r=angle*Math.PI/180;
 // Some phones report gravity toward the ground and others away from it.
 // A phone in the hands has its top or its screen facing up, so the first
 // clear reading shows which. Keep that sign through later poses.
 const up=(g.x*Math.sin(r)+g.y*Math.cos(r)+g.z)/length;
 if(!motionHelm.gravity&&Math.abs(up)>.2)motionHelm.gravity=Math.sign(up);
 const scale=(motionHelm.gravity||1)/length;
 const x=(g.x*Math.cos(r)-g.y*Math.sin(r))*scale;
 const y=(g.x*Math.sin(r)+g.y*Math.cos(r))*scale,z=g.z*scale;
 const roll=Math.asin(clamp(-x,-1,1)),pitch=Math.atan2(y,z),now=Date.now();
 if(motionHelm.angle!==angle||now-motionHelm.last>1000)centerMotionHelm();
 motionHelm.angle=angle;motionHelm.neutral??={roll,pitch};
 const elapsed=Math.max(0,now-motionHelm.last);
 const response=delta=>Math.sign(delta)*clamp((Math.abs(delta)-.04)/.42,0,1);
 const blend=1-Math.exp(-elapsed/70);
 motionHelm.yaw+=(response(roll-motionHelm.neutral.roll)-motionHelm.yaw)*blend;
 motionHelm.pitch+=(response(normAngle(pitch-motionHelm.neutral.pitch))-motionHelm.pitch)*blend;
 motionHelm.last=now;
 if(motionHelm.mode==='waiting'){motionHelm.mode='on';updateTouchControls();notify('Tilt steering centered')}
}
function tiltActive(){return motionHelm.mode==='on'&&Date.now()-motionHelm.last<500&&!stick.active}
function disableMotionHelm(){
 globalThis.removeEventListener?.('devicemotion',readHelmMotion);
 motionHelm.mode='off';centerMotionHelm();updateTouchControls();
}
async function toggleMotionHelm(){
 if(motionHelm.mode==='requesting')return;
 if(motionHelm.mode!=='off'){chooseSteering('drag');disableMotionHelm();return}
 motionHelm.dismissed=true;
 if(await startMotionHelm())chooseSteering('tilt');
}
function dragToSteer(){motionHelm.dismissed=true;chooseSteering('drag');updateTouchControls()}
function chooseSteering(choice){prefs.tilt=choice;cfg()}
// A phone that allowed motion before can start without another prompt. If the
// browser wants a tap first, the offer in the windshield asks for it.
async function resumeTilt(){
 if(motionHelm.resumed||prefs.tilt!=='tilt'||motionHelm.mode!=='off'||!phoneDisplay()||!globalThis.DeviceMotionEvent)return;
 motionHelm.resumed=true;
 await startMotionHelm(true);
}
async function startMotionHelm(quiet=false){
 const source=globalThis.DeviceMotionEvent;
 if(!source){notify('Motion sensor unavailable · drag to steer');return false}
 motionHelm.mode='requesting';updateTouchControls();
 try{
  if(source.requestPermission&&await source.requestPermission()!=='granted'){
   disableMotionHelm();if(!quiet)notify('Motion access declined · drag to steer. To tilt, allow motion sensors for this site in the browser.',6000);return false;
  }
  centerMotionHelm();motionHelm.mode='waiting';updateTouchControls();
  addEventListener('devicemotion',readHelmMotion);
  const timer=setTimeout(()=>{
   if(motionHelm.timer===timer&&motionHelm.mode==='waiting'){disableMotionHelm();notify('No motion readings · drag to steer')}
  },5000);
  motionHelm.timer=timer;return true;
 }catch{disableMotionHelm();if(!quiet)notify('Motion sensor unavailable · drag to steer');return false}
}
function touchControls(){
 if(!(navigator.maxTouchPoints>0))return '';
 return '<div class="touch-helm">'+button(tiltLabel(),'tilthelm','smallBtn')+
  button('Center','tiltcenter','smallBtn','Recenter tilt steering',true)+'</div>';
}
// The switch names what a tap will do.
function tiltLabel(){return ({off:'Use tilt',requesting:'Requesting',waiting:'Hold steady',on:'Stop tilt'})[motionHelm.mode]}
function tiltOfferOpen(){
 return mode==='flight'&&motionHelm.mode==='off'&&!motionHelm.dismissed&&phoneDisplay()&&!!globalThis.DeviceMotionEvent&&
  (!prefs.tilt||prefs.tilt==='tilt'&&motionHelm.resumed);
}
function updateTiltOffer(){
 const open=tiltOfferOpen();let offer=ui.querySelector('#tilt-offer');
 if(!open){offer?.remove();return}
 if(offer)return;
 offer=document.createElement('section');offer.id='tilt-offer';offer.setAttribute('aria-label','Steering');
 offer.innerHTML='<b>Tilt your phone to steer?</b><div>'+button('Use tilt','tilthelm','act primary')+button('Drag to steer','tiltdrag','act')+'</div>';
 ui.append(offer);
}
function updateTouchControls(){
 resumeTilt();updateTiltOffer();
 const mode=motionHelm.mode;
 for(const toggle of ui.querySelectorAll('[data-action="tilthelm"]')){
  toggle.textContent=tiltLabel();toggle.disabled=mode==='requesting';
 }
 for(const center of ui.querySelectorAll('[data-action="tiltcenter"]'))center.disabled=mode!=='on';
}
// Read the same alpha cutout as the cockpit plate. Hull metal and bezels
// can receive a steering drag, but only visible space receives a trigger tap.
let touchCanopy=null;
function windshieldAt(e){
 const deck=ui.deck;if(flight.view!=='cockpit'||!deck?.fit)return true;
 const image=Art.image(deck.fit.path);if(!image)return false;
 if(touchCanopy?.image!==image){
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=90;
  const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,160,90);
  touchCanopy={image,data:ctx.getImageData(0,0,160,90).data};
 }
 const rect=ui.getBoundingClientRect(),transform=new DOMMatrix(getComputedStyle(deck.stage).transform).inverse();
 const point=new DOMPoint(e.clientX-rect.left,e.clientY-rect.top).matrixTransform(transform);
 const x=Math.floor(point.x*160/1000),y=Math.floor(point.y*90/600);
 return x>=0&&x<160&&y>=0&&y<90&&touchCanopy.data[(160*y+x)*4+3]<128;
}

function pickWindshieldContact(e){
 const rect=ui.getBoundingClientRect();
 const hit=pickUnderPointer((e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height,true);
 if(hit){delete flight.pickingContact;updateFlightConsole()}
 else notify('No contact there · select another or cancel',1800);
}
// Only the illuminated switch on the air strip is actionable. A tap on
// a name, or a drag across the panel, still belongs to flight controls.
let pressTouchSwitch=null;
function pressTouchAction(e){
 if(!pressTouchSwitch||flight.pickingContact)return;
 const rect=ui.getBoundingClientRect(),{x,y,half,height,action}=pressTouchSwitch;
 if(Math.abs((e.clientX-rect.left)/rect.width-x)<=half&&Math.abs((e.clientY-rect.top)/rect.height-y)<=height)return action;
}
function queueTouchShot(e){
 if(flight.pickingContact){pickWindshieldContact(e);return}
 const start=e.pointerId===secondTouch?.id?secondTouch?.pressAction:touchPress?.pressAction;
 if(start){
  if(pressTouchAction(e)===start)doAction(start);
  return;
 }
 const rect=ui.getBoundingClientRect(),x=clamp((e.clientX-rect.left)*2/rect.width-1,-1,1),y=clamp((e.clientY-rect.top)*2/rect.height-1,-1,1);
 touchShot={x,y,expires:simTime+.55};
 const previous=[mouse.x,mouse.y];mouse.x=x;mouse.y=y;pickUnderPointer();[mouse.x,mouse.y]=previous;
}
