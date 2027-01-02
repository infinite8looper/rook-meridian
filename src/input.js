'use strict';
let guideClock=0;
let lastPad=[],lastPadId='',lastMove=0,lastTouch=0,gameClock=0,saveDelay=0;
function items(){
 return [...ui.querySelectorAll('button:not(:disabled),a[href],summary')].filter(e=>
  e.offsetParent!==null&&!e.closest?.('[inert],details:not([open]) > :not(summary)'));
}
function ensurePadFocus(){if(!padActive)return;requestAnimationFrame(()=>{if(mode==='flight')return;let list=items();if(!list.includes(document.activeElement))list.find(e=>e.classList.contains('primary'))?.focus({preventScroll:true});if(!list.includes(document.activeElement))list[0]?.focus({preventScroll:true})})}
function moveMenu(delta){let list=items();if(!list.length)return;let i=list.indexOf(document.activeElement);i=(i+delta+list.length)%list.length;list[i].focus({preventScroll:true});list[i].scrollIntoView({block:'nearest',inline:'nearest'})}
function focusedClick(){if(wardShutterMoving())return;let c=document.activeElement;if(!items().includes(c))c=items().find(e=>e.classList.contains('primary'))||ui.querySelector('.port-order>button[data-key]')||items()[0];c?.click()}
function missionTarget(){
 // Recheck visibility on request without pulling the pilot's target away
 // during a pass or interrupting the lights inside the service shaft.
 const s=p.mission?.expeditionState;
 if(s?.leg==='archAttack'&&s.phase==='siege'&&s.boreLeg==null&&s.silverFlight&&p.system===p.mission.system)selectExpedition();
 if(s?.colonyRescue&&s.phase==='fight'&&p.system===p.mission.system&&queueColonyMark(s))return;
 let e=obj()||secondCopyGuide()?.goal||routeTarget()||yardBellTarget()||ivoryTarget()||chalkTarget()||pumpGuidance()?.target||clockMark();if(e){focusId=e.id;notify(e.name)}else notify('No active mission waypoint')}
function changeView(){flight.rearLook=false;flight.view=flight.view==='chase'?'cockpit':'chase';prefs.pilotView=flight.view;cfg();flight.cam=null;notify(flight.view==='cockpit'?'Cockpit view':'Chase view')}
// Simulation and console actions use logical codes. Only physical keyboard
// events pass through this mapping. Swapping keeps every control reachable.
// F2–F5 name four seats, not the keys to press: a Mac sends its function row to
// the system, so those seats are 1–4 on the number row. The old function keys
// still work, and a key map saved before the move keeps its meaning.
const numberSeats={Digit1:'F2',Digit2:'F3',Digit3:'F4',Digit4:'F5'};
const seatLabels=Object.fromEntries(Object.entries(numberSeats).map(([key,seat])=>[seat,key.slice(5)]));
const pilotBindings={
 KeyW:'Throttle up',KeyS:'Throttle down',KeyX:'Reverse',KeyC:'Cruise',KeyZ:'Engine kill',
 KeyA:'Strafe left',KeyD:'Strafe right',KeyI:'Lift',KeyK:'Descend',KeyV:'Look back',KeyU:'Turret',
 KeyJ:'Fire guns',KeyQ:'Launcher',KeyH:'Mine',KeyY:'Decoy',KeyF:'Shield battery',KeyG:'Nanobots',
 KeyN:'Objective',KeyR:'Nearest hostile',KeyT:'Next contact',KeyO:'Scan',KeyP:'Hail',KeyE:'Interact',
 KeyB:'Tractor',KeyL:'Contacts',KeyM:'Nav map',F2:'Go to / Track',F3:'Dock / Jump',F4:'Formation',F5:'Change view',
 Tab:'Boost',Space:'Mouse flight'
};
const pilotLabels=new Map(),physicalPresses=new Map();
// Every control needs its own key. A damaged or hand-edited preference that
// puts two controls on one key would leave the other one out of reach.
function cleanFlightKeys(saved){
 if(!saved||typeof saved!=='object'||Array.isArray(saved))return undefined;
 const codes=Object.keys(pilotBindings),map={};
 for(const code of codes)if(Object.hasOwn(saved,code)&&Object.hasOwn(pilotBindings,saved[code])&&saved[code]!==code)map[code]=saved[code];
 return Object.keys(map).length&&new Set(codes.map(code=>map[code]||code)).size===codes.length?map:undefined;
}
if('flightKeys' in prefs){
 const map=cleanFlightKeys(prefs.flightKeys);
 if(map)prefs.flightKeys=map;else delete prefs.flightKeys;
}
function pilotPhysical(code){
 const key=prefs.flightKeys?.[code];
 return Object.hasOwn(pilotBindings,key)?key:code;
}
function pilotLogical(code){
 if(!prefs.flightKeys||!Object.hasOwn(pilotBindings,code))return code;
 return Object.keys(pilotBindings).find(k=>pilotPhysical(k)===code)||code;
}
// Option with a digit sets a hardpoint and backquote with a digit fires one.
// Neither chord may give the helm an order. Shift is the afterburner, so a digit
// pressed during a boost keeps its plain meaning.
function flightKeyCode(e){
 const seat=Object.hasOwn(numberSeats,e.code)?numberSeats[e.code]:null;
 if(!seat)return pilotLogical(e.code);
 return e.altKey||keys.has('Backquote')?e.code:pilotLogical(seat);
}
// The bare label, for keycaps, tables and aria-keyshortcuts.
function pilotKey(code){
 const key=pilotPhysical(code);
 return seatLabels[key]||pilotLabels.get(key)||key.replace(/^Key/,'');
}
// The Alt key is printed Option on a Mac keyboard, including one paired with an iPad.
function altKeyName(){
 const nav=globalThis.navigator;
 return /mac|iphone|ipad/i.test(nav?.userAgentData?.platform||nav?.platform||'')?'Option':'Alt';
}
// Running text and tooltips put a key in square brackets, so that “Dock [2]”
// cannot be read as a count.
function keyCue(code,modifier=''){return '['+modifier+pilotKey(code)+']'}
function swapPilotKey(logical,physical){
 if(!Object.hasOwn(pilotBindings,logical)||!Object.hasOwn(pilotBindings,physical))return false;
 const other=pilotLogical(physical),old=pilotPhysical(logical);
 prefs.flightKeys={...prefs.flightKeys,[logical]:physical,[other]:old};
 for(const key of [logical,other])if(prefs.flightKeys[key]===key)delete prefs.flightKeys[key];
 return true;
}
async function pilotLayout(){
 try{
  const map=await navigator.keyboard?.getLayoutMap?.();
  if(!map)return;
  pilotLabels.clear();
  for(const code of Object.keys(pilotBindings)){
   const glyph=map.get(code);
   if(code.startsWith('Key')&&glyph?.length===1)pilotLabels.set(code,glyph.toUpperCase());
  }
  if(mode==='menu'&&page==='bindings')bindingsPage();
 }catch{} // The embedded build may not have keyboard layout permission.
}
globalThis.navigator?.keyboard?.addEventListener?.('layoutchange',pilotLayout);
pilotLayout();
// A phone has no keys. Name the switch under Controls that does the same job.
const touchSwitches={F2:'Go To',F3:'Dock',F4:'Formation',F5:'Change view',Tab:'Boost',Space:'Mouse flight',Esc:'Free flight',
 KeyJ:'Fire',KeyB:'Tractor all',KeyU:'Turret view'};
// “Sector F4” is a place on the chart.
const chartCell=/\b(?:[Ss]ector|[Gg]rid|[Cc]ell|[Ss]quare) $/;
function touchHint(text){
 return text.replace(/Shift ?\+ ?N or (?=Controls)/g,'').replace(/Shift ?\+ ?N(?= →)/g,'N').replace(/Shift ?\+ ?B(?: to tractor)?(?![\w’'-])/g,'Tractor target')
  .replace(/(?<![\w’'-])B to tractor(?! \w)/g,'Tractor all').replace(/\bF3 to dock\b/g,'Dock').replace(/\bF4 (?:join|hold)s formation\b/g,'Tap Formation').replace(/\((?:F[2-5]|[A-Z]) (?=within )/g,'(')
  .replace(/ ?\((?:F[2-5]|Tab|Space|Esc|[A-Z])(?: \/ [A-Z])?\)/g,'')
  .replace(/(?<![\w’'–-])(F[2-5]|Tab|Space|Esc|[A-Z])(?![\w’'–-])/g,(token,_,i,line)=>{
   const before=line.slice(0,i),after=line.slice(i+token.length);
   if(/^F\d$/.test(token)&&chartCell.test(before))return token;
   if(token.length===1){
    const asked=/(?:→ ?|\b(?:then|press|hold|holding|tap|with) )$/i.test(before);
    if(!asked&&!(/(?:^|· |\. |\(| or )$/.test(before)&&/^(?: (?:to|then|or|for|within|selects|targets|collects|joins|returns) | ?[→·]|$)/.test(after)))return token;
    if(writtenInitial(before,after)&&!asked)return token;
   }else if((token==='Space'||token==='Tab')&&!/(?:press|tap|hold|holding) $/i.test(before)&&!/^ (?:to|toggles) /.test(after))return token;
   return touchSwitches[token]||touchSwitches['Key'+token]||pilotBindings['Key'+token]||token;
  });
}
// The M in “M. Fenn” and the G in “G.47” are not keys.
function writtenInitial(before,after){
 return /^\. ?[A-Z\d]/.test(after)&&!/(?:→|\+|\b(?:then|press|hold|tap|with)) ?$/i.test(before)||/(?<![\w’'-])[A-Z]\.$/.test(before);
}
// Replace in one pass so swapping N and J cannot relabel a cue twice. A key that
// is already in brackets has been through here.
const keyTokens=/(?<![\w’'–\-[])(\()?(Shift ?\+ ?)?(F[2-5]|Tab|Space|Esc|[A-Z])(?![\w’'–-])(\))?/g;
function namesKey(token,before,after){
 if(/^F\d$/.test(token))return !chartCell.test(before);
 if(token==='Space')return /^ (?:toggles|to |for )/.test(after)||/(?:press|tap|hold) $/i.test(before)||/\($/.test(before)&&/^\)/.test(after);
 if(token.length>1)return true;
 if(writtenInitial(before,after))return false;
 if(/\b(?:flight|plan|pad|gate|bay|dock|sector|group|wing|fleet|route|level|ring|tower|platform|deck|hangar|class|station|team|type|mark|channel) $/i.test(before))return false;
 // “Suncannon B” and “Night Ferry O” are names. “A borrowed suit” is a title.
 const word=before.match(/(?<![\w’'])([A-Z][\w’']+) $/)?.[1];
 if(word&&!/^(?:press|hold|tap|release|use|select|then|or|and)$/i.test(word))return false;
 if(/^[AI]$/.test(token)&&/→ $/.test(before)&&/^ (?!to |then |or )[a-z]/.test(after))return false;
 return !((/^[AI]$/.test(token)||/\d\s*$/.test(before))&&!/[(+→/[]\s*$|\b(press|hold|tap|release) $/i.test(before)&&!/^[)\]/→]|^ to /.test(after));
}
// A lone letter is only bracketed where the sentence plainly asks for it.
function asksForLetter(before,after){
 return /(?:→ ?|[+/] ?|\b(?:then|press|hold|holding|tap|with|use) )$/i.test(before)||
  /(?:^|· |[.,;:] |\(| or | and )$/.test(before)&&/^(?: (?:to|then|or|and|for|at|within|selects?|targets?|collects?|joins?|returns?|restores?|repairs?|tractors|approaches|torpedo) | ?[→·/]|[,;)]|$)/.test(after);
}
function flightHint(text,keysOnly=false){
 if(!text)return text;
 if(keysOnly)return text.replace(/(?<![\w’'–-])(F[2-5]|Tab|Space|[A-Z])(?![\w’'–-])/g,token=>pilotKey(token.length===1?'Key'+token:token));
 if(taskInput()==='touch')return touchHint(text);
 return text.replace(keyTokens,(cue,open='',shift='',token,close='',i)=>{
  const at=i+open.length+shift.length,before=text.slice(0,at),after=text.slice(at+token.length);
  if(/\[Shift ?\+ ?$/i.test(before)||!namesKey(token,before,after))return cue;
  const glyph=pilotKey(token.length===1?'Key'+token:token),closed=open&&close;
  if(token.length===1&&!closed&&!shift&&!asksForLetter(before,after))return open+glyph+close;
  const cap='['+(shift?'Shift+':'')+glyph+']';
  return closed?cap:open+cap+close;
 });
}
// Notes, cards and the flight history name each control beside its key, as in
// “Scan (O)”. Without the key they stay true on touch, on a pad and after a remap.
function withoutKeys(text){
 return text?.replace(/\bShift ?\+ ?N or (?=Controls)/g,'')
  .replace(/ \((?:Shift ?\+ ?)?(?:[A-Z]|F[2-5]|Tab)\)/g,'')
  .replace(/\bN → (F[2-4]|E)\b/g,(_,key)=>'Objective → '+{F2:'Go To',F3:'Dock',F4:'Formation',E:'Interact'}[key])
  .replace(/\bN to select\b/g,'Objective to select')
  .replace(/(?<![\w’'–-])F[2-5](?![\w’'–-])/g,(key,i,line)=>chartCell.test(line.slice(0,i))?key:touchSwitches[key]);
}
function controlText(text){
 return taskInput()==='keyboard'?flightHint(text):withoutKeys(text);
}
function bindingsPage(){
 const body='<p>Choose a flight control and press its new key. If that key is in use, the two controls swap. Press <kbd>Esc</kbd> to cancel.</p>'+
  '<div class="binding-grid">'+Object.entries(pilotBindings).map(([code,label])=>
   '<button type="button" data-action="bind:'+code+'">'+label+'<kbd>'+esc(pilotKey(code))+'</kbd></button>').join('')+'</div>';
 shell('Options','Flight keys',body,button('Restore default keys','defaultkeys','smallBtn'));
}
function captureFlightKey(e){
 const waiting=ui.querySelector('[data-await-key]');
 if(!waiting)return false;
 e.preventDefault();
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return true;
 if(e.code!=='Escape'){
  if(!swapPilotKey(waiting.dataset.awaitKey,numberSeats[e.code]||e.code)){
   notify('Choose a letter, 1–4, Tab or Space',2600,true);return true;
  }
  cfg();
 }
 for(const btn of ui.querySelectorAll('[data-action^="bind:"]')){
  btn.querySelector('kbd').textContent=pilotKey(btn.dataset.action.slice(5));
  delete btn.dataset.awaitKey;
 }
 return true;
}
// Esc first hands back the helm. Press it again to pause, including on a lane or
// in a jump tunnel that keeps the ship coupled.
function escapeHelm(){
 const engaged=()=>!!(transit||flight.auto||flight.cruise||flight.charge||currentManeuver()==='dock');
 const fixed=transit&&!transit.lane&&!transit.arrivalOrder&&!pendingCourier();
 if(!engaged()||fixed||simTime-(flight.coupledAt??-Infinity)<5){delete flight.coupledAt;openPage('pause');return}
 manualFlight();
 if(engaged())flight.coupledAt=simTime;
}
function keyFlight(code,e){
 if(activeSphereFilm()){if(code==='F1')openPage('pause');else if(code==='Escape'||code==='Enter')leaveFlightBroadcast();return}
 const chord=e.altKey||keys.has('Backquote'),answer=({F7:'drop',F8:'decline',...chord?{}:{Digit7:'drop',Digit8:'decline'}})[code];
 if(answer&&p.policeWatch?.order?.phase==='demand'){e.preventDefault?.();respondPoliceOrder(answer);return}
 if(code==='Escape'&&flightBroadcastName()){leaveFlightBroadcast();return}
 switch(code){case 'Backspace':toggleFlightPanels('both');break;case 'BracketLeft':acknowledgeAftWarning();break;case 'Backslash':checkProjector();break;case 'Escape':escapeHelm();break;case 'F1':openPage('pause');break;case 'Slash':openPage('manual');break;case 'KeyM':case 'F6':openPage('map');break;case 'KeyL':openPage('contacts');break;case 'KeyN':
  if(e.shiftKey&&(lifeboatReceiver()||pressPodReceiver())){
   keys.delete('ShiftLeft');keys.delete('ShiftRight');
   if(lifeboatReceiver())locateLifeboat();else locatePressPod();
  }else missionTarget();
  break;
 case 'KeyT':case 'KeyR':
  if(e.shiftKey){keys.delete('ShiftLeft');keys.delete('ShiftRight')}
  findTarget(code==='KeyR',e.shiftKey?-1:code==='KeyR'?0:1);break;
 case 'Semicolon':case 'Quote':cycleTargetFitting(code==='Semicolon'?-1:1);break;
 case 'Period':findTarget(true,1);break;case 'Delete':clearFlightTarget();break;case 'KeyQ':secondary();break;case 'KeyB':if(e.shiftKey){keys.delete('ShiftLeft');keys.delete('ShiftRight')}collect(!!e.shiftKey);break;case 'KeyE':interact();break;case 'F2':pilotCommand('goto');break;case 'F3':pilotCommand('dock');break;case 'F4':pilotCommand('wing');break;case 'KeyC':pilotCommand('cruise');break;case 'KeyW':if(e.shiftKey){keys.delete('ShiftLeft');keys.delete('ShiftRight');pilotCommand('cruise')}break;
 case 'Enter':case 'NumpadEnter':followOrder();break;case 'KeyG':useSupply('bot');break;case 'KeyF':useSupply('bat');break;case 'KeyH':useSupply('mine');break;case 'KeyY':useSupply('cm');break;case 'KeyO':scanTarget();break;case 'KeyP':hail();break;case 'BracketRight':flashPilotSignal();break;case 'Space':pilotCommand('mouse');break;case 'KeyZ':flight.engineKill=!flight.engineKill;flight.cruise=false;flight.charge=0;flight.auto=null;notify(flight.engineKill?'Engines cut · inertial drift':'Engines engaged');break;case 'KeyU':flight.rearLook=false;if(flight.view==='turret'){flight.view=prefs.pilotView;flight.cam=null;notify(flight.view==='cockpit'?'Cockpit view':'Chase view')}else if(ship().turrets){flight.view='turret';flight.turretYaw=Math.PI;flight.turretPitch=0;flight.cam=null;notify(taskInput()==='touch'?'Turret view · drag to turn the guns · tap Turret view to return':'Turret view · mouse turns guns · U returns to flight')}else notify('This hull has no turret hardpoints');break;case 'F5':changeView();break;
 default:if(/^Numpad[0-9]$/.test(code)||keys.has('Backquote')&&/^Digit[0-9]$/.test(code)){const mount=triggerNumber(code);if(mount!==null)firePrimary(mount);break}
 if(e.altKey&&/^Digit[1-9]$/.test(code))toggleWeapon(hardpointKey(Number(code.slice(-1))));
 }

}
document.addEventListener('keydown',e=>{
 if(mode==='menu'&&page==='bindings'&&captureFlightKey(e))return;
 if(turningPhone||$('#aboutDialog[open]')||e.target?.matches?.('input,textarea,select')||e.target?.closest?.('.flight-console button,.police-demand button,.targetpanel button,.gear button,.ship-reader button,.flight-strip button')&&['Space','Enter'].includes(e.code)||e.metaKey||e.ctrlKey||e.altKey&&!(mode==='flight'&&/^Digit[1-9]$/.test(e.code)))return;let code=e.code;
 if(mode==='flight'&&e.code==='Escape'&&ui.querySelector('.ship-reader')){
  e.preventDefault();if(!e.repeat)closeSchematic();return;
 }
 // Tab moves between broadcast controls. A focused button handles Enter or
 // Space itself, while an unfocused Enter keeps the finale's skip shortcut.
 if(mode==='flight'&&(code==='Tab'||['Enter','Space'].includes(code)&&e.target?.closest?.('.flight-broadcast button'))&&flightBroadcastName())return;
 if(mode==='flight'){
  // A digit held past its Option or backquote keeps the meaning it was pressed
  // with, so its repeats cannot engage a command that no release would clear.
  code=e.repeat&&physicalPresses.get(e.code)||flightKeyCode(e);
  // A key held through a menu or a launch first reaches the helm as a
  // repeat. Remember it too, or its release leaves the control engaged.
  if(!e.repeat||!physicalPresses.has(e.code))physicalPresses.set(e.code,code);
  if(code!==e.code||e.altKey)e.preventDefault();
 }
 if(code==='Backspace'&&mode==='menu'&&['map','contacts','targetstatus','cargo','log','notebook','recorder'].includes(page)&&stack.includes('flight')){
  e.preventDefault();if(!e.repeat){stack.splice(stack.lastIndexOf('flight'));enterFlight(true,true);toggleFlightPanels('both')}return;
 }
 if(mode==='flight'){if(/^Numpad[0-9]$/.test(code)||code==='Backquote'||['Backspace','Tab','Space','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','F1','F2','F3','F4','F5','F6'].includes(code))e.preventDefault();keys.add(code);stick.active=false;if(!e.repeat){AudioDeck.unlock();keyFlight(code,e)}}
 else if(mode==='approach'){if(code==='Escape'||code==='Enter'){e.preventDefault();finishApproach()}}else if(mode==='cine'){if(code==='Enter'||code==='Space'||code==='Escape'){e.preventDefault();if(!e.repeat)advanceScene(code==='Escape')}}
 else if(code==='Escape'){e.preventDefault();if(!e.repeat)back()}else if(['ArrowDown','ArrowRight','ArrowLeft','ArrowUp'].includes(code)){e.preventDefault();moveMenu(['ArrowUp','ArrowLeft'].includes(code)?-1:1)}else if(code==='Enter'&&!items().includes(document.activeElement)){e.preventDefault();focusedClick()}
});
document.addEventListener('keyup',e=>{
 const code=physicalPresses.get(e.code)||e.code;
 physicalPresses.delete(e.code);
 // F2 and 1 reach the same seat. Keep it held until both are up.
 if(![...physicalPresses.values()].includes(code))keys.delete(code);
 // A release and new press can both arrive between physics ticks.
 if(code==='KeyJ'&&flight)flight.trackedBurst=false;
});
let flightPointer=null,mousePointer=false;
const flightControl='button,a,input,select,textarea,summary,[role="button"]';
function pointFlightMouse(e){
 const r=ui.getBoundingClientRect();mouse.x=clamp(2*(e.clientX-r.left)/r.width-1,-1,1);mouse.y=clamp(2*(e.clientY-r.top)/r.height-1,-1,1);mouse.inside=true;
}
function readFlightButtons(buttons){
 if((buttons&2)&&!mouse.fire)mouse.firePressed=true;
 const wasSteering=mouse.steer;mouse.steer=!!(buttons&1);mouse.fire=!!(buttons&2);
 if(mouse.steer&&!wasSteering)pickUnderPointer();
}
function resetFlightPointer(keepPress=false){
 if(!keepPress){
  releaseConsole();mouse.firePressed=false;touchShot=null;
  const other=secondTouch?.id;secondTouch=null;
  if(other!=null&&ui.hasPointerCapture(other))ui.releasePointerCapture(other);
 }
 touchPress=null;
 const id=flightPointer;flightPointer=null;mousePointer=false;mouse.steer=false;mouse.fire=false;
 if(id!==null&&ui.hasPointerCapture(id))ui.releasePointerCapture(id);
}
$('#gate-free-flight').addEventListener('click',()=>{
 if(!transit&&builtGateCinemaState()?.hideHud)pilotCommand('manual');
});
ui.addEventListener('pointerdown',e=>{
 AudioDeck.unlock();
 if(mode!=='flight'||activeSphereFilm()||!(e.buttons&3))return;
 if(e.target.closest('.flight-console,.ship-reader,.flight-strip,.status-plot')||e.button!==2&&e.target.closest(flightControl))return;
 if(e.pointerType==='touch'&&e.target.closest('.deck-terminal,.deck-center,.deck-keys,.gear,.targetpanel,.hudtop,.tele,.obj,.maneuvers,.touch-helm,.comms,.flight-broadcast'))return;
 if(flightPointer!==null){
  if(e.pointerType==='touch'&&touchPress&&!flight.pickingContact&&!secondTouch&&windshieldAt(e)){
   e.preventDefault();secondTouch={id:e.pointerId,x:e.clientX,y:e.clientY,tap:true,pressAction:pressTouchAction(e)};ui.setPointerCapture(e.pointerId);
  }
  return;
 }
 if(flight.pickingContact&&e.pointerType!=='touch'){
  if(e.button===0&&windshieldAt(e))pickWindshieldContact(e);
  e.preventDefault();return;
 }
 mousePointer=e.pointerType==='mouse';
 // Keep native mouse button transitions available during a captured drag.
 if(!mousePointer)e.preventDefault();
 flightPointer=e.pointerId;ui.setPointerCapture(e.pointerId);stick.active=false;
 flight.consoleSight=false;pointFlightMouse(e);wasTouchAim=e.pointerType==='touch';touchShot=null;
 if(wasTouchAim){touchPress={x:e.clientX,y:e.clientY,tap:windshieldAt(e),drag:false,pressAction:pressTouchAction(e)};return}
 readFlightButtons(e.buttons);
});
for(const event of ['mousedown','mouseup'])addEventListener(event,e=>{
 if(mode!=='flight'||!mousePointer)return;
 readFlightButtons(e.buttons);
 if(event==='mousedown')e.preventDefault();
});
addEventListener('pointermove',e=>{
 if(mode!=='flight'||consoleHolds.has(e.pointerId))return;
 if(e.pointerId===secondTouch?.id){
  if(Math.hypot(e.clientX-secondTouch.x,e.clientY-secondTouch.y)>9)secondTouch.tap=false;
  return;
 }
 if(flightPointer!==null){
  if(flightPointer!==e.pointerId)return;
  if(mousePointer&&!(e.buttons&3)){resetFlightPointer(true);return;}
  pointFlightMouse(e);
  // A chord change is a pointermove until the last physical button is up.
  if(touchPress){
   if(Math.hypot(e.clientX-touchPress.x,e.clientY-touchPress.y)>9){touchPress.drag=true;touchPress.tap=false}
   mouse.steer=touchPress.drag&&!tiltActive();
  }else readFlightButtons(e.buttons);
 }else{
  if(e.pointerType==='touch'||!ui.contains(e.target)||e.target.closest('.flight-console,.ship-reader,.flight-strip,.status-plot'))return;
  flight.consoleSight=false;
  wasTouchAim=false;pointFlightMouse(e);
 }
 if(e.movementX*e.movementX+e.movementY*e.movementY>9)stick.active=false;
});
ui.addEventListener('pointerleave',()=>{if(flightPointer===null&&!touchShot){mouse.inside=false;mouse.x=mouse.y=0;}});
addEventListener('pointerup',e=>{
 if(e.pointerId===secondTouch?.id){
  if(secondTouch.tap&&windshieldAt(e))queueTouchShot(e);
  secondTouch=null;return;
 }
 if(e.pointerId!==flightPointer)return;
 if(touchPress?.tap&&!touchPress.drag&&windshieldAt(e))queueTouchShot(e);
 if(e.buttons&3)readFlightButtons(e.buttons);else resetFlightPointer(true);
});
addEventListener('pointercancel',e=>{if(e.pointerId===secondTouch?.id)secondTouch=null;else if(e.pointerId===flightPointer)resetFlightPointer()});
ui.addEventListener('lostpointercapture',e=>{
 // Mouse capture can be revoked mid-drag. Window events still report each
 // button transition until release, even when the cursor crosses a HUD control.
 if(e.pointerId===secondTouch?.id)secondTouch=null;
 if(e.pointerId===flightPointer&&!mousePointer)resetFlightPointer();
});
addEventListener('pointerout',e=>{
 if(e.pointerId===flightPointer&&!e.relatedTarget&&!ui.hasPointerCapture(e.pointerId))resetFlightPointer();
});
ui.addEventListener('contextmenu',e=>e.preventDefault());
ui.addEventListener('wheel',e=>{if(mode==='flight'&&!activeSphereFilm()&&!e.target.closest('.gear,.deck-glass,.deck-center,.ship-reader,.status-plot')){e.preventDefault();adjustPilotThrottle(flight.throttle-Math.sign(e.deltaY)*.2)}},{passive:false});
function releaseInputs(){physicalPresses.clear();centerMotionHelm();keys.clear();resetFlightPointer();Object.assign(stick,{x:0,y:0,strafe:0,lift:0,throttle:0,fire:false,boost:false})}
// The phone's own motion prompt takes focus. It answers a tap in the cockpit.
function windowBlurred(){releaseInputs();if(mode==='flight'&&!document.hidden&&motionHelm.mode!=='requesting')openPage('pause')}
addEventListener('blur',windowBlurred);
document.addEventListener('visibilitychange',()=>{
 if(activeSphereFilm()){lastRender=0;if(document.hidden){silenceSphereFilm(true);save()}}
 if(timedHearthPerformance()){lastRender=0;if(document.hidden)save()}
 if(document.hidden){releaseInputs();if(mode==='flight')openPage('pause')}
});
addEventListener('online',()=>Art.reconnect());addEventListener('pagehide',()=>{if(p&&mode!=='dead')save()});addEventListener('resize',()=>{fitCanteenScreen();if(page==='map')drawChart();if(mode==='station'&&counter.view)viewerFrame(0)});
function pollPad(t){let pads;try{pads=navigator.getGamepads?.()}catch{}let gp=pads&&Array.from(pads).find(x=>x?.connected);if(!gp){if(lastPadId){lastPadId='';lastPad=[];Object.assign(stick,{x:0,y:0,strafe:0,lift:0,fire:false,boost:false,throttle:0,active:false});padActive=false;const status=$('#inputstatus');if(status)status.textContent=inputStatusLabel();if(mode==='flight'){openPage('pause');notify('Controller disconnected · flight paused')}}return}
 const buttons=gp.buttons.map(b=>typeof b==='number'?b>.45:b.pressed||b.value>.48),down=i=>buttons[i]&&!lastPad[i],dz=v=>Math.abs(v||0)<.15?0:Math.sign(v)*(Math.abs(v)-.15)/.85;
 if(lastPadId!==gp.id){lastPadId=gp.id;lastPad=buttons.map(()=>false);padActive=true;let e=$('#inputstatus');if(e)e.textContent=inputStatusLabel();notify('Controller connected · '+gp.id.replace(/\s*\(.*/,'').slice(0,52));ensurePadFocus()}
 const about=$('#aboutDialog[open]');if(about){let elems=[...about.querySelectorAll('button,a')],ix=elems.indexOf(document.activeElement);if(down(0))document.activeElement?.click();else if(down(1)||down(9))about.close();else if(down(12)||down(13))elems[(ix+(down(13)?1:-1)+elems.length)%elems.length]?.focus();lastPad=buttons;return}
 const activity=buttons.some((v,i)=>v&&!lastPad[i])||gp.axes.some(v=>Math.abs(v)>.2);if(activity){stick.active=true;padActive=true;AudioDeck.unlock()}
 if(mode==='flight'&&activeSphereFilm()){if(down(9))openPage('pause');else if(down(1))leaveFlightBroadcast();lastPad=buttons;return}
 if(mode==='flight'){
  Object.assign(stick,{x:dz(gp.axes[0]),y:dz(gp.axes[1]),strafe:dz(gp.axes[2]),lift:-dz(gp.axes[3]),fire:!!buttons[7],boost:!!buttons[6],throttle:buttons[4]?0:(buttons[12]?1:0)-(buttons[13]?1:0)});
  if(down(9))openPage('pause');else if(down(8)||down(17))openPage('map');else if(buttons[4]&&down(12))pilotCommand('goto');else if(buttons[4]&&down(13))pilotCommand('dock');else if(buttons[4]&&down(15))pilotCommand('wing');else if(buttons[4]&&down(14))pilotCommand('manual');else if(buttons[4]&&down(5)){const oldx=mouse.x,oldy=mouse.y;mouse.x=mouse.y=0;pickUnderPointer();mouse.x=oldx;mouse.y=oldy}else if(down(15))openPage('contacts');else if(down(14))missionTarget();else if(buttons[4]&&down(10))followOrder();else if(down(10))pilotCommand('cruise');else if(down(11))changeView();else if(down(5))findTarget();
  else if(buttons[4]){if(down(0))useSupply('bat');if(down(1))useSupply('mine');if(down(2))useSupply('bot');if(down(3))useSupply('cm')}
  else{if(down(0))interact();if(down(1))collect();if(down(2))secondary();if(down(3))findTarget(true)}
 }else if(mode==='approach'){if(down(1)||down(0)||down(9))finishApproach()}else if(mode==='cine'){if(down(1)||down(9))advanceScene(true);else if(down(0))advanceScene()}
 else {stick.fire=false;stick.boost=false;let axis=Math.abs(gp.axes[1])>.55?Math.sign(gp.axes[1]):Math.abs(gp.axes[0])>.55?Math.sign(gp.axes[0]):0;
 if(mode==='station'&&counter.view?.el?.isConnected){let dx=dz(gp.axes[2]),dy=dz(gp.axes[3]);if(dx||dy){setModelSpin(false);counter.heading+=dx*.048;counter.tilt=clamp(counter.tilt+dy*.038,-1.37,1.37)}}
 if(down(1)||down(9))back();else if(down(0))focusedClick();else if(down(12)||down(14)){moveMenu(-1);lastMove=t}else if(down(13)||down(15)){moveMenu(1);lastMove=t}else if((axis||buttons[12]||buttons[13])&&t-lastMove>.25){moveMenu(axis||(buttons[12]?-1:1));lastMove=t}}
 lastPad=buttons
}
function veil19Music(room){
 if(p?.system!=='Sigma-19')return null;
 if(mode==='station'&&p.port==='Luxury Liner Laniakea'){
  if(room==='bar')return 'linerLounge';
  if(['concourse','hangar','market','dispatch'].includes(room))return 'linerDeck';
 }
 if(mode!=='flight')return null;
 // The scanner acquires ships at 2.5 km; the ordinary combat entrance takes
 // over at 1.35 km. A distant or undetected enemy cannot announce itself.
 if(world.some(e=>isHostile(e)&&dist(e.pos,flight.pos)<=shipContactRange+(e.r||0)&&sensorVisible(e)))return 'sigmaDanger';
 const region=veil19RegionAt(flight.pos);
 return chartedVeil19Clouds()||region==='hiryuCloud'?region:null;
}
function portMusicRoom(){
 if(mode!=='station')return null;
 const place=storyBackdrop||lastPortTab||'',location=place.toLowerCase();
 if(lastPortTab==='captain')return 'bar';
 if(/bar|booth|afterwatch|private-number|noodle|pub|lounge|supper|canteen/.test(location))return 'bar';
 if(/market|trader/.test(location))return 'market';
 if(/hang[ae]r|ships|outfit|shop|dealer|apron|handover|flight.deck/.test(location))return 'hangar';
 if(/dispatch|news|office|brief/.test(location))return 'dispatch';
 return storyBackdrop?'cinema':'concourse';
}
let nextFlybyCheck=0,passingShip=null;
function nearbyEngine(){
 if(mode!=='flight'){passingShip=null;nextFlybyCheck=0;return null}
 if(simTime>=nextFlybyCheck||nextFlybyCheck>simTime+.25||passingShip?.dead){
  nextFlybyCheck=simTime+.22;let closest=430;passingShip=null;
  for(const e of world){
   if(!['traffic','escort','enemy'].includes(e.kind)||e.dead||e.docked||e.structure||e.cloak>.92)continue;
   const distance=dist(flight.pos,e.pos);if(distance<closest){closest=distance;passingShip=e}
  }
 }
 if(!passingShip)return null;
 const q=passingShip,delta=V.sub(q.pos,flight.pos),distance=V.len(delta),axis=V.mul(delta,1/Math.max(distance,1));
 return {distance,pan:V.dot(axis,flight.direction[0]),receding:V.dot(V.sub(q.vel,flight.vel),axis),load:clamp(V.len(q.vel)/190,0,1),heavy:q.capital||q.scale>4.5};
}
function tickSoundtrack(dt){
 const airborne=mode==='flight',room=portMusicRoom(),heading=airborne&&flightBroadcastName();
 const cordon=airborne&&p.hearthSurvey&&step()?.escapeFlight&&p.mission.escapeFlight;
 const collector=airborne&&outlawStage()==='siege'&&p.mission.outlaw?.collector;
 const ice=airborne&&outlawStage()==='hunters'&&p.mission.outlaw?.ice;
 const evacuation=airborne&&p.mission?.expeditionState?.escapeCollar;
 const lift=airborne&&p.mission?.expeditionState?.liftRun;
 const outer=airborne&&p.mission?.expeditionState?.outerFlight&&p.mission.expeditionState;
 const sortie=airborne&&p.mission?.expeditionState?.gateSortie&&p.mission.expeditionState;
 const blockade=airborne&&p.mission?.expeditionState?.leg==='defectors'&&p.mission.expeditionState;
 const intercept=blockade?.margravineRun;
 const breaking=blockade?.phase==='attack'&&intercept?.fuseAt!=null;
 const chase=airborne&&surveyedWagerStart()&&wagerState().phase==='lap'||margravineChaseActive()||evacuation?.route&&p.mission.expeditionState.phase==='start'||ice&&ice.hail&&!ice.battle||collector&&p.mission.outlaw.pursuit&&!collector.gaveUp||cordon?.chase&&['siege','rescue'].includes(cordon.phase)||cordon?.academyRun&&cordon.phase==='relay'&&!cordon.academyRun.secondRide;
 const dig=airborne&&p.mission?.expeditionState?.digWing&&p.mission.system===p.system&&p.mission.expeditionState.phase;
 const examiner=airborne&&p.mission?.expeditionState?.examinerFlight&&p.mission.system===p.system&&p.mission.expeditionState;
 const exchange=examiner?.exchangeFlight;
 const methane=airborne&&expeditionLeg()==='fleetRun'&&p.mission.expeditionState?.fieldDeparture;
 const cedar=airborne&&p.mission?.expeditionState?.cedarFlight&&p.mission.system===p.system&&p.mission.expeditionState;
 const cedarEscort=airborne&&p.mission?.expeditionState?.cedarEscort&&p.mission.expeditionState;
 const mine=airborne&&p.bellSurvey&&bellLeg()==='station'&&p.mission.bellFlight;
 const veil=p?.mission?.expeditionState?.veilFleet;
 const array=airborne&&p.mission?.expeditionState?.vigilArray&&p.mission.expeditionState;
 const gateWatch=array?.vigilArray?.gateWatch&&['prototypes','codes','open'].includes(array.phase)?array.vigilArray:null;
 // The sentry's completed warning reveals the fleet. Kade's completed attack
 // order starts the battle score, even when the pilot is beyond weapon range.
 const gateChallenge=!!gateWatch&&gateWatch.breakAt==null&&gateWatch.heard.includes('fenceChallenge');
 const prison=airborne&&p.mission?.expeditionState?.prisonEscape;
 const lairFlight=airborne&&step()?.lair&&p.mission?.expeditionState;
 const recovery=airborne&&p.mission?.expeditionState?.prisonReturn;
 const watch=airborne&&p.mission?.expeditionState?.vigilAmbush?p.mission.expeditionState:null;
 const engaged=airborne&&(mine?.phase==='battle'&&mine.clearTime==null||blockade?.phase==='battle'||blockade?.phase==='attack'&&!breaking||evacuation?.attack&&!evacuation.route||dig==='fight'||dig==='reveal'||cordon?.academyRun?.firstRide&&cordon.phase==='academy'||cordon?.pursuit&&['launch','siege','rescue'].includes(cordon.phase)||step()?.kind==='cruiserRun'&&p.mission.sunwardFlight?.squadron&&p.mission.sunwardFlight.phase==='relief'||surveyedPursuit()&&p.mission.hunt?.phase==='chase'||simTime-flight.lastHit<3||world.some(e=>!e.dead&&!e.docked&&
    (e.kind==='enemy'||e.retaliating||e.aggressed||e.expeditionRole||e.kind==='traffic')&&dist(e.pos,flight.pos)<1350&&isHostile(e)));
 const ground=mode==='station'&&lastPortTab==='expedition'&&p.mission?.goldenVisit;
 const descending=ground?.room==='canyon'&&(ground.travel||0)<895;
 const wickRoom=mode==='station'&&(lastPortTab==='wickDeck'||lastPortTab==='expedition'&&p.mission?.wickVisit);
 const shot=mode==='cine'&&cinema?.chapter?.haven?(havenElapsed()<havenReveal?'station':havenElapsed()<havenBreak+4?'battle':'ship'):wickRoom?(lastPortTab==='wickDeck'||p.mission.wickVisit?.alarm?'battle':'deck'):ground?(ground.room==='pad'?'battle':descending?'ship':'dig'):mode==='cine'?cinema?.frames[cinema.index]?.shot:null;
 AudioDeck.tick(dt,{mode:ground||wickRoom?'cinematic':airborne?'flight':mode==='station'?'dock':mode==='cine'||mode==='approach'?'cinematic':'menu',
  holePassage:airborne&&transit?.passagePhase&&transit.passagePhase!=='launch'?{seed:transit.tunnelSeed,age:transit.age+(transit.passagePhase==='in'?holeJumpOut:0)}:null,
  planetRingSounds:planetRingAudioState(),gateChallenge,veil19Music:veil19Music(room),newgateMusic:airborne&&chartedNewgate()&&dist(flight.pos,newgateField.pos)<newgateField.r,missionScore:lairScore(lairFlight),
  darkMatter:airborne&&environment.shelfWeather?.key?environment.shelfWeather.strength:0,
  gloaming:p?.system==='Omicron Beta'&&!!p.shelfWorksChart,colonyWreck:airborne&&inAlboradaField(flight.pos),siltField:airborne&&chartedDawnWorlds()&&zoneDepth(siltSound,flight.pos)>.12,room:ground?(descending?null:ground.room==='pad'?'hangar':'dig'):room,combatCleared:!!gateWatch&&gateWatch.breakAt==null||outer?.phase==='cross'||sortie?.phase==='open'||lift?.arrival||watch?.phase==='regroup'||!!lairFlight?.colonyRescue&&['homeward','berth'].includes(lairFlight.phase),clearedBerth:!!watch?.vigilAmbush.near||!!(step()?.ashbyHandoff&&p.mission.slateDispatch&&(airborne||mode==='approach')),passing:nearbyEngine(),picture:mode==='station'?storyBackdrop:null,shot,port:p?.port,homeward:lift?.arrival||lairFlight?.phase==='homeward'||!!(step()?.custodyCrossing&&homeboundState()?.checkIn)||cedarEscort?.leg==='archReturn',combat:gateWatch?gateWatch.breakAt!=null:outer?outer.phase!=='cross':sortie?sortie.phase==='guard':lift?!lift.relief:lairFlight?.colonyRescue?['fight','relief'].includes(lairFlight.phase):prison?prison.uncloakedAt!=null&&(prison.fuseAt==null||prison.heard.includes('gatePassage')):array&&arrayEngagement(array.phase)?array.phase==='scramble':watch?watch.phase==='ambush':veil?veil.engaged&&!veil.recalled:engaged||cedar?.phase==='rearguard',anticipation:!!array&&['dish','challenge'].includes(array.phase)||airborne&&(p.mission?.expeditionState?.eisenmarkApproach?.cleared||!!p.mission?.expeditionState?.eisenmarkInspection)||veil?.sighted&&!veil.engaged||methane?.outer&&!methane.battle||cedar?.phase==='approach'||!!mine&&['start','lamp','approach'].includes(mine.phase)||!!examiner&&(['start','challenge'].includes(examiner.phase)||examiner.phase==='agents'&&examiner.withdraw||exchange?.riding&&examiner.phase==='firstLane'||exchange?.escapeAge!=null&&examiner.phase==='pit'),chase:sortie?.phase==='approach'||lift?.relief&&!lift.arrival||lairFlight?.plasmaWatch?.exitAt!=null||!!chase||cedar?.phase==='divert',elegy:mode==='cine'&&cinema?.chapter?.haven&&havenElapsed()>havenBreak+5.8||prison?.fuseAt!=null&&!prison.heard.includes('gatePassage')||!!veil?.repaired||!!collector?.gaveUp||cedarEscort?.leg==='archEscape'&&['regroup','open'].includes(cedarEscort.phase),victory:!!lairFlight?.colonyRescue?.victory||breaking||!!cedarEscort?.cedarEscort?.tracks||cedar?.phase==='open'||dig==='regroup'||airborne&&step()?.kind==='standDown'&&!!p.mission.sunwardFlight?.squadron,flyby:descending||mode==='approach'||mode==='cine'&&['battle','ship','convoy','gate'].includes(cinema?.frames[cinema.index]?.shot),
  ...(recovery?recoveryScore(recovery):{}),
  speed:flight?.sequence?.surfaceAge!=null?surfacePadPose(flight.sequence).drive*ship().speed:ground?(descending?.55*ship().speed:0):flight?.speed||0,maxSpeed:p?ship().speed:94,mass:p?clamp(((ship().cargo||20)-20)/160,0,1):0,
  boost:airborne&&flight.boost,cruise:airborne&&flight.cruise,coast:airborne&&flight.engineKill,cinematic:!!heading});
}
function timedHearthPerformance(){
 return mode==='cine'&&(cinema?.chapter.haven||cinema?.chapter.hearthArrival)||mode==='station'&&(
  (lastPortTab==='bar'||lastPortTab==='outfit')&&!!p?.recruitment||lastPortTab==='beckford'&&atBeckford()||lastPortTab==='refuge'&&!!outlawRoom()||lastPortTab==='expedition'&&!!p.mission?.shopVisit);
}
// In a populated rock field a single late frame used to trigger up to
// twelve full traffic passes. Catch up in bounded steps while sweeping
// collisions along the whole path and preserving elapsed simulation time.
function flightStepCount(dt){
 if(!p.mission&&flightSceneIndex()?.groups.length>=8){
  return Math.max(1,Math.min(3,Math.ceil(dt*50)));
 }
 return Math.max(1,Math.ceil(dt*120));
}
function gameLoop(now){
 try{drawGameFrame(now)}
 catch(error){
  // Loss during a draw can interrupt it before the next frame is queued.
  if(![renderer,hangarRenderer,modelRenderer].some(r=>r?.gl?.isContextLost?.()))throw error;
  requestAnimationFrame(gameLoop);
 }
}
function drawGameFrame(now){
 if(renderer.gl?.isContextLost?.()){lastRender=0;requestAnimationFrame(gameLoop);return}
 if(turningPhone){lastRender=0;requestAnimationFrame(gameLoop);return}
 // A frame requested before restoring a pilot can arrive after the load
 // with its old timestamp. Do not move the simulation clock backwards.
 if(now<lastRender){requestAnimationFrame(gameLoop);return}
 const canvasWait=renderer.canvasFrameEnd==null?0:performance.now()-renderer.canvasFrameEnd;
 if(!renderer.gl)renderer.canvasDrawn=false;
 const film=mode==='flight'&&activeSphereFilm();
 const opening=timedHearthPerformance();
 // Recorded calls run in real time. A slow frame in either opening scene has
 // no flight physics to integrate. Hidden tabs suspend both picture and voice.
 const elapsed=lastRender?Math.max(0,(now-lastRender)/1000):.016;
 // A dropped presentation frame can skip ahead to the sound clock. No flight
 // physics run during this sequence, even on a slow software renderer.
 const dt=(opening||film)&&document.hidden?0:Math.min(elapsed,film?sphereFilmDuration-film.age:opening?1:.1);
 lastRender=now;gameClock+=dt;pollPad(now/1000);
 if(mode==='station')updateTerminalClosing(dt);
 if(pumpMonitor)updatePumpMonitor(dt);
 if(mode==='flight'){
  const sub=film?1:flightStepCount(dt),wasCoupled=!!transit?.lane,selected=focusId;
  for(let i=0;i<sub&&mode==='flight';i++)updateFlight(dt/sub);
  if(mode==='flight'){
   // Refresh the target instrument on the same frame as the sight.
   // A lane exit can change the bearing and name before the next HUD tick.
   const refresh=(hudClock+=dt)>.15||wasCoupled!==!!transit?.lane||selected!==focusId;
   if(refresh)hudClock=0;
   // A new call can cover the previous scan. Mount the aft cards before
   // measuring them. Mutation observers run only after this frame returns.
   const aft=refresh&&flight.view==='cockpit'&&lookingBack();
   if(aft){updateHUD();ui.aftLayout?.invalidate()}
   renderFlightFrame(dt);
   if(refresh&&!aft)updateHUD();
  }
 }else if(mode==='menu'&&page==='wagerStart'){if(Math.floor(gameClock*3)!==Math.floor((gameClock-dt)*3))renderWagerStart()}else if(mode==='menu'&&page==='notebook'){viewerFrame(dt)}else if(mode==='approach'){approachFrame(dt)}else if(mode==='station'){const previousClock=worldClock;updatePortDeparture(dt);
 if(mode==='station'){if(lastPortTab==='evac'&&p?.evacCue)updateEvacDialogue(dt);const moor=dockedWalkerRig(),refinery=dockedVeil19Field();if(refinery){if(worldClock===previousClock)worldClock+=dt;renderVeil19Transfer(refinery);viewerFrame(dt)}else if(moor){if(worldClock===previousClock){worldClock+=dt;advanceDockedClaimTraffic(dt)}renderWalkerTransfer(moor,dt);viewerFrame(dt)}else if(lastPortTab==='lair'&&lairSpeechCue())updateLairDialogue(dt);else if(lastPortTab==='president'&&rescueSpeechCue())updateRescueDialogue(dt);else if(lastPortTab==='bell'&&bellRoom()==='mine')updateBellMeeting(dt);else if(lastPortTab==='wager'&&wagerRoom()==='winner'&&p.mission.wagerRevision>=4)updateHollisPayout(dt);else if(lastPortTab==='warning'&&copperInsert)updateCopperInsert(dt);else if(['warning','captain'].includes(lastPortTab)&&copperStage)renderCopperTable(dt);else if((lastPortTab==='krell'||lastPortTab==='krellVisit')&&chartShot)renderChartDesk(dt);else if(lastPortTab==='evac'&&reunionStage)renderReunion(dt);else if(lastPortTab==='departure'&&apronStage)renderApron(dt);else if(lastPortTab==='case'&&ashbyInsert)updateAshbyInsert(dt);else if(lastPortTab==='case'&&ashbyStage)ashbyStage.scene.render(ashbyStage,dt);else if(p.recruitment&&lastPortTab==='bar')renderHearthBar(dt);else if(p.recruitment&&lastPortTab==='outfit')renderMotorPool(dt);else if(lastPortTab==='refuge'&&outlawRoom()==='lantern')renderLanternWorkshop(dt);else if(lastPortTab==='refuge'&&outlawRoom()==='tobin')renderTobinWorkshop(dt);else if(lastPortTab==='beckford'&&atBeckford())renderBeckfordLab(dt);else if(lastPortTab==='wickDeck')renderWickDeck(dt);else if(lastPortTab==='expedition'&&pubStage)renderPubTable(dt);else if(lastPortTab==='expedition'&&p.mission?.shopVisit)updateTobinHome(dt);else if(lastPortTab==='expedition'&&p.mission?.wickVisit)updateWickScene(dt);else if(lastPortTab==='expedition'&&p.mission?.goldenVisit)updateGoldenScene(dt);else if(lastPortTab==='arch'&&archRoom()==='chamber'&&p.mission?.cedarVisit?.location==='deck')renderCedarEscapeDeck();else if(lastPortTab.startsWith('cedarWindow-'))renderCedarWindow();else if(lastPortTab.startsWith('silverWindow-'))renderSilverWindow();else if(lastPortTab.startsWith('spireWindow-'))renderSpireWindow();else if(lastPortTab.startsWith('bellWindow-'))renderBellWindow();else if(lastPortTab.startsWith('wagerWindow-'))renderWagerWindow(dt);else{updatePortVista(dt,worldClock===previousClock);animatePort(dt);viewerFrame(dt)}}}else if(mode==='cine'&&cinema.chapter.haven){updateHavenOpening(dt)}else if(mode==='cine'&&cinema.chapter.hearthArrival){updateHearthArrival(dt)}else if(mode==='cine'){worldClock+=dt;if(p.slot==='register'&&cinema.chapter===Story[5])carbonPlayback(cinema,dt);if(p.homewardDebrief)homewardFoley(cinema,dt);cinema.age+=dt;cinema.shotAge=(cinema.shotAge||0)+dt;for(const fx of eventsFX)fx.age+=dt;eventsFX=eventsFX.filter(fx=>fx.age<fx.ttl);if(p.mission?.transferDeck){const old=cinema.deckAge;cinema.deckAge+=dt;if(Math.floor(old/3)!==Math.floor(cinema.deckAge/3))save()}let f=cinema.frames[cinema.index];if((!f.holdDeckUntil||cinema.deckAge>=f.holdDeckUntil)&&cinema.age>Math.max(5.4,f.line.length*.073+1.5)&&(!AudioDeck.isSpeaking()||cinema.age>Math.max(30,f.line.length*.2))){advanceScene();if(mode!=='cine'){requestAnimationFrame(gameLoop);return}}const shot=cinema.frames[cinema.index].shot,home=homewardCue();if(home)renderHomeward(home);else if(shot==='deck')renderCustodyDeck();else if(shot==='receipt'){const cue=custodyReceiptCue();if(cue)renderCustodyCase(cue);else renderCustodyDeck()}else renderWorld(cinemaCam(),true);resizeOverlay()}
 if((guideClock+=dt)>.15){guideClock=0;updatePortGuide()}
 if(mode==='flight'&&activeSphereFilm()&&!document.hidden)playSphereFilmSound(activeSphereFilm());
 else{silenceSphereFilm((mode==='menu'||mode==='flight')&&!!activeSphereFilm());tickSoundtrack(dt)}
 if(!renderer.gl){
  // A deferred Canvas backend can stall before the cockpit opens too.
  // Never count an idle apron interval as time spent presenting a frame.
  const transfer=renderer.canvasDrawn&&(mode==='station'||mode==='approach');
  if((mode==='flight'||transfer)&&!document.hidden)renderer.presentCanvasFrame(canvasWait);
  else {renderer.canvasFrameEnd=null;renderer.lateCanvasFrames=0;renderer.resolveCanvas=false}
 }
 requestAnimationFrame(gameLoop)
}
try{renderer=new SpaceRenderer($('#space'));watchDisplay(renderer,next=>{renderer=next;lastRender=0});cfg();showHome();installPhoneLayout();setTimeout(loadFlightArt,400);requestAnimationFrame(gameLoop)}catch(error){ui.innerHTML='<section class="panel"><h1>Flight display unavailable</h1><p>'+esc(error.message)+'</p><p>Reload the page with graphics acceleration enabled, or open the standalone copy in another Mac browser.</p></section>';console.error(error)}
