'use strict';

// These switches operate the same commands as the pilot's keyboard. Momentary
// controls retain each finger separately so releasing one leaves the others held.
const consolePages={
 Helm:[['Boost','Tab',true],['Reverse','KeyX',true],['Engine kill','KeyZ'],['Strafe left','KeyA',true],['Strafe right','KeyD',true],['Lift','KeyI',true],['Descend','KeyK',true],['Cruise','KeyC'],['Free flight','manual']],
 Combat:[['Fire bank','KeyJ',true],['Launcher','KeyQ'],['Mine','KeyH'],['Decoy','KeyY'],['Shield battery','KeyF'],['Nanobots','KeyG'],['Nearest hostile','KeyR'],['Previous hostile','prevhostile'],['Next hostile','Period'],['Turret view','KeyU']],
 Nav:[['Sight contact','sight'],['Pick on windshield','pickcontact'],['Previous contact','prevcontact'],['Next contact','KeyT'],['Clear target','Delete'],['Objective','KeyN'],['Go To','F2'],['Dock','F3'],['Formation','F4'],['Interact','KeyE'],['Scan','KeyO'],['Hail','KeyP'],['Signal lamp','BracketRight'],['Tractor target','tractorone'],['Tractor all','KeyB']],
 Ship:[['Contacts','KeyL'],['Nav map','KeyM'],['Cargo','cargo'],['Change view','F5'],['Look back','rear'],['Projector check','Backslash'],['Mouse flight','Space'],['Pilot log','log'],['Notebook','notebook'],['Flight manual','Slash'],['Pause','F1']],
 Mounts:[]
};
const consoleHolds=new Map(),consoleShots=new Map();
function releaseConsole(){ui.deck?.drive?.held.clear();consoleHolds.clear();consoleShots.clear();if(flight){flight.consoleSight=false;delete flight.pickingContact}}
function consoleHeld(code){
 for(const held of consoleHolds.values())if(held===code)return true;
 return false;
}
function pilotHeld(code){return keys.has(code)||consoleHeld(code)}
function lookingBack(){return keys.has('KeyV')||!!flight?.rearLook}
function consoleControl(label,code,hold=false){
 const kind=hold?'hold':'cmd';
 return '<button type="button" data-action="flight'+kind+':'+esc(code)+'">'+esc(label)+'</button>';
}
function contractCourseLabel(){return borderJob()?'Plot border course':arrestJob()?.variant===2&&p.mission?.arrest?.phase==='contact'?'Plot escape passage':arrestJob()?'Plot custody course':step()?.kind==='boardDisposal'?'Plot disposal course':step()?.kind==='boardWarrant'||step()?.warrantReceipt?'Plot warrant course':p.mission?.trial?(step()?.trialDesk?'Plot return course':'Plot timing grid'):p.mission?.strike?'Plot strike course':p.mission?.courier?'Plot courier course':obj()?.bountyFix?'Plot intercept':'Plot recovery course'}
function consoleMarkup(page){
 if(!page&&flight.pickingContact)return button('Cancel pick','flightcmd:cancelpick','console-open','Cancel windshield contact selection');
 if(!page)return button('Controls','console:Helm','console-open','Open flight controls');
 const tabs=Object.keys(consolePages).map(name=>'<button type="button" data-action="console:'+name+'" aria-pressed="'+(page===name||['Target','Returns'].includes(page)&&name==='Ship'||['Receiver','Timing'].includes(page)&&name==='Nav')+'">'+name+'</button>').join('');
 let controls='';
 if(page==='Helm')controls='<label class="console-power">Throttle <input type="range" min="0" max="100" data-helm-throttle aria-label="Flight console throttle"><output></output></label>';
 if(page==='Returns')controls='<section class="console-returns"><nav aria-label="Sensor filters">'+receiverBands().map(name=>button(name,'liveband:'+name)).join('')+'</nav><div class="live-returns" aria-label="Visible contacts"></div>'+(inspectionReceiver()?'<output class="watch-readout"></output>':'')+'<div class="return-tools">'+(inspectionReceiver()?consoleControl('Scan cargo','KeyO'):consoleControl('Closest enemy','KeyR'))+button('Formation','liveband:Formation')+button('Schematic','console:Target')+'</div></section>';
 else if(page==='Target'){
  const e=target(),visible=sensorVisible(e);
  controls='<section class="console-target">'+(visible?statusFrame(true):'')+'<div><b>'+esc(visible?e.name:'No contact selected')+'</b><small class="console-target-range"></small>'+button('Contacts','console:Returns')+(visible?consoleControl('Scan','KeyO')+(isFlightVessel(e)||hasFixedBerth(e)?consoleControl('Hail','KeyP'):'')+(['salvage','wreck'].includes(e.kind)?consoleControl('Tractor','tractorone'):'')+button('Target status','status:'+e.id):'')+'</div></section>';
 }else if(page==='Timing')controls=trialInstrumentHTML();
 else if(page==='Receiver')controls=surveyReceiverHTML();
 else if(page==='Mounts'){
  controls+=weaponMounts().map(m=>'<div class="console-mount"><span>'+esc(m.label+' · '+U.guns[m.index].name)+'</span>'+
   consoleControl('Armed','bank/'+m.key)+consoleControl('Fire','mount/'+m.key,true)+'</div>').join('')||'<span>No weapons fitted</span>';
 }else controls+=consolePages[page].map(args=>consoleControl(...args)).join('');
 if(page==='Ship')controls+=button('Sensor returns','console:Returns')+button('Target schematic','console:Target');
 if(page==='Nav'&&['shadow','listen'].includes(p.mission?.border?.phase))controls+=button(flight.autoMode==='trail'?'Release trail':'Trail at 900 m','flightcmd:trail','receiver-open');
 if(page==='Nav'&&contractCourseTarget())controls+=button(contractCourseLabel(),'flightcmd:intercept','receiver-open');
 if(page==='Nav'&&p.mission?.courier?.variant===2&&step()?.kind==='courierCheck'&&p.mission.system===p.system)controls+=button('Transmit witness seal','courierseal','receiver-open');
 if(page==='Nav'&&p.mission?.trial)controls+=button('Timing card','console:Timing','receiver-open');
 if(page==='Nav'&&p.mission?.fieldSurvey)controls+=button('Field receiver','console:Receiver','receiver-open');
 if(page==='Helm'&&navigator.maxTouchPoints>0)controls+=button('Tilt off','tilthelm')+button('Center tilt','tiltcenter');
 return '<nav aria-label="Flight control pages">'+tabs+button('Close','console:close','console-close','Close flight controls')+'</nav><div class="console-grid">'+controls+'</div>';
}
function setConsolePage(page){
 if(mode!=='flight'||page!=='close'&&!['Target','Returns'].includes(page)&&!(page==='Timing'&&p.mission?.trial)&&!(page==='Receiver'&&p.mission?.fieldSurvey)&&!Object.hasOwn(consolePages,page))return;
 if(p.mission?.customs)delete p.mission.customs.autoReceiver;
 releaseConsole();flight.consolePage=page==='close'?null:page;
 updateFlightConsole();
}
function consoleCommand(code){
 if(mode!=='flight')return;
 if(code==='trail')trailBorder();
 else if(code==='rear'){flight.rearLook=!flight.rearLook;setConsolePage('close');}
 else if(code==='pickcontact'){
  setConsolePage('close');resetFlightPointer();flight.pickingContact=true;
  notify('Select a contact on the windshield',3500);
 }else if(code==='cancelpick'){delete flight.pickingContact;notify('Contact selection canceled',1200)}
 else if(code==='sight'){const q=fireFrame().project(forwardPoint(gun().range||800));if(q.z>0)pickUnderPointer(q.x,q.y)}
 else if(code==='intercept'){
  const destination=contractCourseTarget();if(!destination)return;
  if(flight.localCourse?.destination===destination.id)pilotCommand('manual');
  else plotLocalCourse(destination);
 }
 else if(code==='manual')pilotCommand('manual');
 else if(code==='log'||code==='cargo'||code==='notebook')openPage(code);
 else if(code==='tractorone')collect(true);
 else if(code==='prevcontact'||code==='prevhostile')findTarget(code==='prevhostile',-1);
 else if(code.startsWith('bank/'))toggleWeapon(code.slice(5));
 else if(Object.values(consolePages).some(rows=>rows.some(row=>row[1]===code&&!row[2])))keyFlight(code,{shiftKey:false});
 updateFlightConsole();
}
function beginConsoleHold(id,code,control){
 const drive=control?.closest?.('.hauler-drive');
 if(mode!=='flight'||!flight.consolePage&&!drive||control?.disabled)return;
 if(drive)drive.held.add(id);
 consoleHolds.set(id,code);
 if(code==='KeyJ'||code.startsWith('mount/')){
  flight.consoleSight=true;consoleShots.set(code,simTime+.55);
 }
}
function fireConsoleTriggers(){
 for(const [code,until] of consoleShots){
  const held=consoleHeld(code);
  if(!held&&until<simTime){consoleShots.delete(code);continue}
  const fired=firePrimary(code==='KeyJ'?null:code.slice(6),true);
  if(fired){
   if(held)consoleShots.set(code,-Infinity);
   else consoleShots.delete(code);
  }
 }
}
function updateFlightConsole(){
 const host=ui.querySelector('.flight-console');if(!host||!host.isConnected)return;
 if(flight.consolePage==='Receiver'&&!p.mission?.fieldSurvey)flight.consolePage='Nav';
 if(flight.consolePage==='Timing'&&!p.mission?.trial)flight.consolePage='Nav';
 const page=flight.consolePage||'',survey=p.mission?.fieldSurvey;
 let signature=page||(flight.pickingContact?'pickcontact':'');
 if(page==='Returns'){signature+='/'+!!inspectionReceiver();if(flight.sensorBand==='Watch'&&!inspectionReceiver())flight.sensorBand='Important'}
 if(page==='Target')signature+='/'+(sensorVisible(target())?target().id:'');
 if(page==='Mounts')signature+=weaponMounts().map(m=>m.key+'/'+m.index).join(',');
 if(page==='Nav')signature+=[p.mission?.border?.phase,flight.autoMode==='trail',!!survey,!!p.mission?.trial,contractCourseTarget()?.id,contractCourseLabel(),step()?.kind==='courierCheck'&&p.mission?.courier?.variant===2&&p.mission.system===p.system].join('/');
 if(page==='Receiver')signature+=[p.system,p.mission.step,!!survey.acquired,Object.keys(survey.readings)].join('/');

 if(host._page!==signature){
  host._page=signature;host.dataset.open=String(!!page);host.innerHTML=consoleMarkup(page);if(page==='Helm')updateTouchControls();
 }
 if(!page)return;
 if(page==='Returns'){updateLiveReturns(host);return}
 if(page==='Target'){
  const e=target();if(sensorVisible(e)){
   updateLiveSchematic(host,e);
   const range=host.querySelector('.console-target-range'),text=displayDistance(dist(flight.pos,contactFix(e)));
   if(range.textContent!==text)range.textContent=text;
  }
  return;
 }
 if(page==='Timing'){updateTrialInstrument(host);return}
 if(page==='Receiver'){
  updateSurveyReceiver(host);return;
 }
 const seal=host.querySelector('[data-action="courierseal"]');
 if(seal){seal.disabled=!courierSealReady(target(),p.mission?.courier);seal.title=seal.disabled?'Hail a witness launch and approach within 500 m':'Transmit the case seal to the selected launch'}
 const throttle=host.querySelector('[data-helm-throttle]');
 if(throttle){const percent=Math.round(flight.throttle*100);if(throttle.valueAsNumber!==percent)throttle.value=percent;throttle.nextElementSibling.textContent=percent+'%';throttle.disabled=!!(transit||warp||flight.sequence)}
 const stocks={KeyQ:p.missiles,KeyH:p.mines,KeyY:p.cm,KeyF:p.bats,KeyG:p.bots};
 const selected={Backslash:flight.projectorCheckUntil>simTime,BracketRight:simTime<(flight.signalUntil||0),KeyZ:flight.engineKill,KeyU:flight.view==='turret',rear:lookingBack()};
 const maneuvers={manual:'manual',F2:'goto',F3:'dock',F4:'wing',KeyC:'cruise',Space:'mouse'};
 const selection=target(),active=currentManeuver();
 for(const control of host.querySelectorAll('.console-grid button[data-action^="flight"]')){
  const [action,key]=control.dataset.action.split(':');
  if(action==='flighthold')control.setAttribute('aria-pressed',String(consoleHeld(key)));
  else if(key.startsWith('bank/')){
   const armed=weaponEnabled(key.slice(5));control.setAttribute('aria-pressed',String(armed));control.textContent=armed?'Armed':'Standby';
  }else if(key==='intercept'){
   const engaged=flight.localCourse?.destination===obj()?.id&&!!obj();
   control.setAttribute('aria-pressed',String(engaged));
   control.textContent=engaged?'Cancel course':contractCourseLabel();
   control.disabled=!!(warp||flight.sequence||transit&&(!engaged||!transit.lane));
  }else if(Object.hasOwn(maneuvers,key)){
   const state=pilotControlState(maneuvers[key],selection,active);
   control.disabled=!state.available;control.setAttribute('aria-pressed',String(state.selected));
  }else if(Object.hasOwn(selected,key))control.setAttribute('aria-pressed',String(!!selected[key]));
  if(key==='Delete')control.disabled=!selection;
  if(Object.hasOwn(stocks,key)){control.dataset.stock=String(stocks[key]);control.disabled=!stocks[key]}
  if(key==='KeyF'||key==='KeyG'){
   const hull=key==='KeyG',{count,needed}=repairDischarge(hull);
   control.dataset.discharge=String(count);
   control.disabled=count===0;
   control.title=count?'Deploy '+count+' of '+stocks[key]+' aboard':needed?'No reserves remaining':(hull?'Hull':'Shield')+' at full capacity';
   control.setAttribute('aria-label',control.textContent+'. '+control.title);
  }
 }
}
// Mobile range controls can finish a tap at the existing detent without an
// input or click. The released lever still commands idle or powered flight.
for(const type of ['input','pointerup','click'])ui.addEventListener(type,e=>{
 if(!e.target.matches?.('[data-helm-throttle]'))return;
 // Mouse clicks must begin on this control. Touch and pen use implicit pointer capture.
 if(type==='pointerup'&&(e.button!==0||e.pointerType==='mouse'))return;
 if(type==='click'&&e.pointerType&&e.pointerType!=='mouse')return;
 setCockpitThrottle(e.target.valueAsNumber);
});
ui.addEventListener('pointerdown',e=>{
 const key=e.target.closest('[data-action^="flighthold:"]');
 if(!key||e.button!==0||mode!=='flight')return;
 e.preventDefault();e.stopImmediatePropagation();AudioDeck.unlock();key.setPointerCapture(e.pointerId);
 beginConsoleHold(e.pointerId,key.dataset.action.slice(11),key);updateFlightConsole();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(type,e=>{
 ui.deck?.drive?.held.delete(e.pointerId);
 const code=consoleHolds.get(e.pointerId);
 if(consoleHolds.delete(e.pointerId)){
  if(type!=='pointerup'&&!consoleHeld(code))consoleShots.delete(code);
  updateFlightConsole();
 }
});

ui.addEventListener('keydown',e=>{
 const control=e.target.closest('[data-action^="flighthold:"]');
 if(!control||!['Enter','Space'].includes(e.code))return;
 e.preventDefault();e.stopPropagation();
 if(!e.repeat)beginConsoleHold(e.code,control.dataset.action.slice(11),control);
});
ui.addEventListener('keyup',e=>{
 ui.deck?.drive?.held.delete(e.code);
 if(consoleHolds.delete(e.code)){e.preventDefault();e.stopPropagation();updateFlightConsole()}
});
ui.addEventListener('focusout',()=>{consoleHolds.delete('Enter');consoleHolds.delete('Space')});
