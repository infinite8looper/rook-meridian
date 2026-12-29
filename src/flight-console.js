'use strict';

// These switches operate the same commands as the pilot's keyboard. Momentary
// controls retain each finger separately so releasing one leaves the others held.
const consolePages={
 Helm:[['Boost','Tab',true],['Reverse','KeyX',true],['Engine kill','KeyZ'],['Strafe left','KeyA',true],['Strafe right','KeyD',true],['Lift','KeyI',true],['Descend','KeyK',true],['Cruise','KeyC'],['Free flight','manual']],
 Combat:[['Fire bank','KeyJ',true],['Launcher','KeyQ'],['Mine','KeyH'],['Decoy','KeyY'],['Shield battery','KeyF'],['Nanobots','KeyG'],['Nearest hostile','KeyR'],['Previous hostile','prevhostile'],['Next hostile','Period'],['Previous fitting','prevfitting'],['Next fitting','nextfitting'],['Turret view','KeyU']],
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
// Once the bow is pointing out along the berth axis the pilot reverses
// onto the apron. The temporary view belongs to that leg alone.
function sternMonitor(){
 const s=flight?.sequence;
 return s?.aftAt!=null&&!s.forwardSeat&&flight.view==='cockpit'&&s.t>=s.aftAt;
}
function lookingBack(){return keys.has('KeyV')||!!flight?.rearLook||sternMonitor()}
function consoleControl(label,code,hold=false){
 const kind=hold?'hold':'cmd';
 return '<button type="button" data-action="flight'+kind+':'+esc(code)+'">'+esc(label)+'</button>';
}
// Keep both handles mounted throughout a turn, including the instant an
// echo arrives. Replacing the pressed button would lose pointer capture.
function lateralHelm(){
 const handle=(code,arrow)=>'<button type="button" data-action="flighthold:'+code+'" aria-label="Strafe '+(code==='KeyA'?'left':'right')+'">'+arrow+'</button>';
 return '<div class="console-lateral" role="group" aria-label="Lateral thrusters">'+handle('KeyA','← Strafe')+
  '<div class="lateral-display"><span></span><strong></strong></div>'+handle('KeyD','Strafe →')+'</div>';
}
function lateralReading(echo){
 if(echo)return {title:'ECHO · '+echo.time,value:echo.action,fraction:echo.fraction,
  state:echo.clear?'clear':echo.left<1.5?'urgent':'move'};
 const speed=Math.round(V.dot(flight.direction[0],flight.vel));
 return {title:'LATERAL',value:(speed<0?'← ':speed>0?'→ ':'')+Math.abs(speed)+' M/S',state:'drift'};
}
function updateLateralHelm(host){
 const dial=host.querySelector('.lateral-display');
 if(!dial)return;
 const {title,value,fraction,state}=lateralReading(gateEchoReading());
 if(dial.dataset.state!==state)dial.dataset.state=state;
 if(dial.firstElementChild.textContent!==title)dial.firstElementChild.textContent=title;
 if(dial.lastElementChild.textContent!==value)dial.lastElementChild.textContent=value;
 const percent=fraction==null?null:Math.floor(100*fraction);
 if(percent!==dial.escapePercent){
  dial.escapePercent=percent;
  if(percent!==null)dial.style.setProperty('--escape',percent+'%');
 }
}
function echoHelmCue(host,page){
 if(!navigator.maxTouchPoints)return;
 const key=host.querySelector('[data-action="console:Helm"]');
 if(!key)return;
 const echo=gateEchoReading(),warn=!!echo&&!echo.clear&&page!=='Helm';
 if(!!key._echoCue===warn)return;
 key._echoCue=warn;
 key.classList.toggle('echo-helm',warn);
 if(!page){
  key.textContent=warn?'↔ Strafe':'Controls';
  key.title=warn?'Open helm and hold either strafe switch to move clear':'Open flight controls';
  key.setAttribute('aria-label',key.title);
 }
}
// Bits mirror the two independently operated panels. Older pilots start with both open.
function foldedFlightPanels(){return (p?.foldedPanels||0)&3}
function flightPanelSwitch(side,compact=false){
 const folded=!!(foldedFlightPanels()&(side==='target'?1:2)),name=side==='target'?'Target':'Weapons';
 const label=(folded?'Expand ':'Minimize ')+name.toLowerCase()+' panel';
 return '<button type="button" class="panel-switch" data-action="hudpanel:'+side+'" aria-expanded="'+!folded+'" aria-label="'+label+'" title="'+label+'">'+(compact?(folded?'＋':'−'):label)+'</button>';
}
function toggleFlightPanels(side){
 if(mode!=='flight'||!['both','target','status'].includes(side))return;
 const before=foldedFlightPanels();
 p.foldedPanels=side==='both'?(before===3?0:3):before^(side==='target'?1:2);
 if(side==='both'&&flight.consolePage)setConsolePage('close');
 updateFlightPanelControls();updateFlightConsole();save();
}
function compactTargetTools(e){
 const loot=e&&['salvage','wreck'].includes(e.kind),action=e&&sensorAction(e,dist(e.pos,flight.pos));
 const rangeOK=e&&(hasShipManifest(e)?canScanShip(e):inInspectionRange(e)||e.surveySite);
 const inspect=action&&action[0]!=='sensorcmd:KeyP'&&action[0]!=='sensorcmd:F4'?button(action[1],action[0],'smallBtn','',action[2]):
  button(loot?'Tractor':'Scan','flightcmd:'+(loot?'tractorone':'KeyO'),'smallBtn','',!e||(loot?!inTractorRange(e):!rangeOK));
 const comm=loot?button('Collect loot','flightcmd:KeyB','smallBtn','Tractor all nearby loot'):action&&['sensorcmd:KeyP','sensorcmd:F4'].includes(action[0])?button(action[1],action[0],'smallBtn','',action[2]):button('Hail','flightcmd:KeyP','smallBtn','',!e);
 return button('Next','flightcmd:Period','smallBtn','Next hostile')+inspect+comm+button('Target','console:Target','smallBtn','Target schematic')+button('List','console:Returns','smallBtn','Sensor contacts');
}
function updateFlightPanelControls(){
 const mask=foldedFlightPanels();
 const targetFolded=String(!!(mask&1)),statusFolded=String(!!(mask&2));
 if(ui.dataset.targetFolded!==targetFolded)ui.dataset.targetFolded=targetFolded;
 if(ui.dataset.statusFolded!==statusFolded)ui.dataset.statusFolded=statusFolded;
 for(const side of ['target','status']){
  const host=ui.querySelector('.'+side+'-switch'),folded=!!(mask&(side==='target'?1:2));
  if(!host||host._folded===folded)continue;
  host._folded=folded;
  if(!host.firstElementChild){host.innerHTML=flightPanelSwitch(side,true);continue}
  const toggle=host.firstElementChild,name=side==='target'?'target':'weapons';
  toggle.title=(folded?'Expand ':'Minimize ')+name+' panel';
  toggle.setAttribute('aria-label',toggle.title);toggle.setAttribute('aria-expanded',String(!folded));toggle.textContent=folded?'＋':'−';
 }
 if(mask&1){
  const tools=ui.querySelector('.compact-target-tools'),e=target(),html=compactTargetTools(sensorVisible(e)?e:null);
  if(tools&&tools._tools!==html){tools._tools=html;tools.innerHTML=html}
 }
 if(mask&2){
  const tools=ui.querySelector('.compact-status-tools'),unavailable=!maxShield(),stock=p.bots+'/'+p.bats+'/'+unavailable;
  if(tools&&tools._stock!==stock){
   tools._stock=stock;tools.innerHTML=button('Bots '+p.bots,'flightcmd:KeyG','smallBtn','Use nanobots · '+p.bots+' remaining',!p.bots)+button('Bat '+p.bats,'flightcmd:KeyF','smallBtn',unavailable?'No working shield generator':'Use shield battery · '+p.bats+' remaining',unavailable||!p.bats);
  }
 }
}
function contractCourseLabel(){return p.mission?.recovery?.phase==='return'?'Plot return course':borderJob()?'Plot border course':arrestJob()?.variant===2&&p.mission?.arrest?.phase==='contact'?'Plot escape passage':arrestJob()?'Plot custody course':step()?.kind==='boardDisposal'?'Plot disposal course':step()?.kind==='boardWarrant'||step()?.warrantReceipt?'Plot warrant course':p.mission?.trial?(step()?.trialDesk?'Plot return course':'Plot timing grid'):p.mission?.strike?'Plot strike course':p.mission?.courier?'Plot courier course':obj()?.bountyFix?'Plot intercept':'Plot recovery course'}
// Phone cockpits can crop both side screens. Mirror the primary sensor
// command on the center instrument, using the same target and range lock.
function centerSensorCommand(){
 if(flight.pickingContact||innerWidth>=innerHeight&&!phoneDisplay())return '';
 const e=target();
 if(!sensorVisible(e))return '';
 const action=sensorAction(e,dist(e.pos,flight.pos));
 const dial=projectorOnline()||flight.sequence?'':'<button type="button" class="console-sensor console-bearing" data-action="console:Target" aria-label="Backup bearing · open target schematic"><canvas width="368" height="112"></canvas></button>';
 return dial+(action?button(action[1],action[0],'console-sensor',action[1]+' · '+e.name,action[2]):'');
}
function consoleMarkup(page,command=''){
 if(!page&&flight.pickingContact)return button('Cancel pick','flightcmd:cancelpick','console-open','Cancel windshield contact selection');
 if(!page)return command+button('Controls','console:Helm','console-open','Open flight controls');
 const tabs=Object.keys(consolePages).map(name=>'<button type="button" data-action="console:'+name+'" aria-pressed="'+(page===name||['Target','Returns'].includes(page)&&name==='Ship'||['Receiver','Timing','Larch','Cart','School'].includes(page)&&name==='Nav')+'">'+name+'</button>').join('');
 let controls='';
 if(page==='Helm')controls='<label class="console-power">Throttle <input type="range" min="0" max="100" data-helm-throttle aria-label="Flight console throttle"><output></output></label>';
 if(page==='Returns'){
  const roster=flight.sensorBand==='Convoy'&&passageWatch()&&surveyedBorder();
  const filters=roster?'<output class="watch-readout" data-passage-order></output>'+button('Contacts','liveband:Important'):
   receiverBands().map(name=>button(name,'liveband:'+name)).join('');
  const inspection=inspectionReceiver(),watch=inspection?'<output class="watch-readout"></output>':'';
  let tools;
  if(flight.sensorBand==='Convoy'){
   tools=button('Form up','flightcmd:convoywing');
   if(passageWatch())tools+=p.mission.passage.phase==='fight'&&p.mission.passage.convoyOrders?
    button('Call cover','flightcmd:cover')+button('Mark threat','flightcmd:report'):button('Scan Iona','carrierscan');
  }
  else if(flight.sensorBand==='Loot')tools=consoleControl('Tractor target','tractorone')+consoleControl('Collect loot','KeyB');
  else tools=(inspection?consoleControl('Scan cargo','KeyO'):consoleControl('Closest enemy','KeyR'))+button('Formation','liveband:Formation');
  controls='<section class="console-returns"><nav aria-label="'+(roster?'Convoy orders':'Sensor filters')+'">'+filters+'</nav><div class="live-returns" aria-label="Visible contacts"></div>'+
   watch+'<div class="return-tools">'+tools+button('Schematic','console:Target')+'</div></section>';
 } else if(page==='Target'){
  const e=target(),visible=sensorVisible(e);
  controls='<section class="console-target">'+(visible?statusFrame(true):'')+'<div><b>'+esc(visible?e.name:'No contact selected')+'</b><small class="console-target-range"></small>'+(visible?targetFittingControls(true):'')+button('Contacts','console:Returns')+(visible?consoleControl('Scan','KeyO')+(isFlightVessel(e)||hasFixedBerth(e)?consoleControl('Hail','KeyP'):'')+(['salvage','wreck'].includes(e.kind)?consoleControl('Tractor','tractorone'):'')+button('Target status','status:'+e.id):'')+'</div></section>';
 }else if(page==='Timing')controls=trialInstrumentHTML();
 else if(page==='Receiver')controls=surveyReceiverHTML();
 else if(page==='School')controls=swimMail();
 else if(page==='Cart')controls=cartReader();
 else if(page==='Larch')controls=larchReader();
 else if(page==='Mounts'){
  controls+=weaponMounts().map(m=>'<div class="console-mount"><span>'+esc(m.label+' · '+U.guns[m.index].name)+'</span>'+
   consoleControl('Armed','bank/'+m.key)+consoleControl('Fire','mount/'+m.key,true)+'</div>').join('')||'<span>No weapons fitted</span>';
 }else controls+=consolePages[page].filter(([,code])=>page!=='Helm'||code!=='KeyA'&&code!=='KeyD').map(args=>consoleControl(...args)).join('');
 if(page==='Nav'){
  const berth=consoleBerth(),buyer=localFreightBuyer();
  if(buyer)controls=button('Fly to buyer','flightcmd:buyer/'+buyer.id,'receiver-open',
   'Best path and dock at '+DisplayNames.text(buyer.name))+controls;
  if(berth&&berth!==buyer)controls=button(berth.destination?'Best path + jump':'Best path + dock','flightcmd:berth/'+berth.id,'receiver-open')+controls;
  controls=willowNav()+searchNav()+orderNav()+lampNav()+postcardNav()+controls;
 }
 if(page==='Nav'){
  const delivery=birthdayDiversion();
  if(delivery)controls=button(delivery.label,delivery.action,'receiver-open')+controls;
 }
 if(page==='Nav'&&swimMailAvailable())controls=button('Freight mail','console:School','receiver-open')+controls;
 if(page==='Nav'&&cartReaderAvailable())controls=button('Cart slip','console:Cart','receiver-open')+controls;
 if(page==='Nav'&&larchReaderAvailable())controls=button('Larch tally','console:Larch','receiver-open')+controls;
 if(page==='Ship')controls+=button('My ship','inspectship:self')+button('Sensor returns','console:Returns')+button('Target schematic','console:Target')+flightPanelSwitch('target')+flightPanelSwitch('status');
 if(page==='Nav'&&['shadow','listen'].includes(p.mission?.border?.phase))controls+=button(flight.autoMode==='trail'?'Release trail':'Trail at 900 m','flightcmd:trail','receiver-open');
 if(page==='Nav'&&contractCourseTarget())controls+=button(contractCourseLabel(),'flightcmd:intercept','receiver-open');
 if(page==='Nav'&&p.mission?.courier?.variant===2&&step()?.kind==='courierCheck'&&p.mission.system===p.system)controls+=button('Transmit witness seal','courierseal','receiver-open');
 if(page==='Nav'){
  const repair=driftRepairBerth();
  if(repair)controls=button('Repair berth','flightcmd:repairberth/'+repair.id,'receiver-open','Dock for repairs at '+DisplayNames.text(repair.name))+controls;
 }
 if(page==='Nav'&&timingCardAvailable())controls+=button('Timing card','console:Timing','receiver-open');
 if(page==='Nav'&&p.mission?.fieldSurvey)controls+=button('Field receiver','console:Receiver','receiver-open');
 if(page==='Nav'&&lifeboatReceiver())controls+=button('Locate lifeboat','flightcmd:lifeboat','receiver-open');
 if((page==='Nav'||page==='Ship')&&convoyWatch())controls=button('Convoy roster','flightcmd:convoy','receiver-open')+controls;
 const relay=page==='Ship'&&departureRelay();
 if(relay)controls=button(relay+' camera','flightcmd:launchFeed','receiver-open')+controls;
 if(page==='Combat')controls+=consoleControl('Track','track')+consoleControl('Objective','KeyN')+
  '<div class="track-scope"><span></span><strong></strong></div>';
 if(page==='Helm'&&navigator.maxTouchPoints>0)controls+=button(tiltLabel(),'tilthelm')+button('Center tilt','tiltcenter');
 return '<nav aria-label="Flight control pages">'+tabs+button('Close','console:close','console-close','Close flight controls')+'</nav>'+
  (page==='Helm'?lateralHelm():'')+'<div class="console-grid">'+controls+'</div>';
}
function setConsolePage(page){
 if(mode!=='flight'||page!=='close'&&!['Target','Returns'].includes(page)&&!(page==='School'&&swimMailAvailable())&&!(page==='Cart'&&cartReaderAvailable())&&!(page==='Larch'&&larchReaderAvailable())&&!(page==='Timing'&&timingCardAvailable())&&!(page==='Receiver'&&p.mission?.fieldSurvey)&&!Object.hasOwn(consolePages,page))return;
 if(p.mission?.customs)delete p.mission.customs.autoReceiver;
 releaseConsole();flight.consolePage=page==='close'?null:page;
 updateFlightConsole();
}
function consoleBerth(){
 const e=target();
 return !flight.sequence&&!transit&&!warp&&e&&canRouteToBerth(e)?e:null;
}
function consoleCommand(code){
 if(mode!=='flight')return;
 if(code==='track'){
  if(flight.autoMode==='track'&&flight.auto!=null)manualFlight();
  else if(canTrackContact(target()))pilotCommand('goto');
  return;
 }
 if(code==='bridge/lead'||code==='bridge/wing'){
  const bridge=passageShip(code.slice(7));
  if(!passageWatch()||!passageCoverAvailable(bridge))return;
  focusId=bridge.id;flight.sensorBand='Convoy';setConsolePage('Returns');updateTargetPanel();return;
 }
 if(code==='cover'){requestPassageCover();return}
 if(code==='report'){
  if(flight.consolePage!=='Returns'||flight.sensorBand!=='Convoy')return;
  const contact=reportedAttacker(target());
  if(contact){
   focusId=contact.id;setConsolePage('close');updateTargetPanel();
  }
  return;
 }
 if(code==='convoy'){
  if(convoyWatch()){flight.sensorBand='Convoy';setConsolePage('Returns')}
  return;
 }
 if(code==='convoywing'){
  if(flight.consolePage==='Returns'&&flight.sensorBand==='Convoy'&&convoyFormation(target())){
   setConsolePage('close');pilotCommand('wing');
  }
  return;
 }
 if(code.startsWith('repairberth/')){
  const berth=driftRepairBerth();
  if(!berth||flight.consolePage!=='Nav'||code!=='repairberth/'+berth.id)return;
  setConsolePage('close');focusId=berth.id;pilotCommand('dock');return;
 }
 if(code.startsWith('buyer/')){
  const buyer=localFreightBuyer();
  if(!buyer||flight.consolePage!=='Nav'||code!=='buyer/'+buyer.id)return;
  setConsolePage('close');plotLocalCourse(buyer,true);return;
 }
 if(code.startsWith('berth/')){
  const e=consoleBerth();
  if(!e||flight.consolePage!=='Nav'||code!=='berth/'+e.id)return;
  setConsolePage('close');plotLocalCourse(e,true);
 }
 else if(code==='trail')trailBorder();
 else if(code==='launchFeed'){
  const relay=departureRelay();if(!relay)return;
  setConsolePage('close');flight.launchFeed=relay;updateHUD();
 }
 else if(code==='lifeboat'&&lifeboatReceiver()){setConsolePage('close');locateLifeboat()}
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
 else if(code==='prevfitting'||code==='nextfitting')cycleTargetFitting(code==='prevfitting'?-1:1);
 else if(code==='prevcontact'||code==='prevhostile')findTarget(code==='prevhostile',-1);
 else if(code.startsWith('bank/'))toggleWeapon(code.slice(5));
 else if(Object.values(consolePages).some(rows=>rows.some(row=>row[1]===code&&!row[2])))keyFlight(code,{shiftKey:false});
 updateFlightConsole();
}
function beginConsoleHold(id,code,control){
 const drive=control?.closest?.('.hauler-drive');
 if(mode!=='flight'||!flight.consolePage&&!drive&&!control?.closest?.('.order-plate')||control?.disabled)return;
 if(drive)drive.held.add(id);
 consoleHolds.set(id,code);
 if(code==='KeyJ'||code.startsWith('mount/')){
  const contact=target();
  const rock=contact?.miningDrifter?contact.id:null;
  flight.consoleSight=true;
  consoleShots.set(code,{until:simTime+.55,aimed:rock!=null||!!contact&&isHostile(contact),rock});
 }
}
function fireConsoleTriggers(){
 for(const [code,press] of consoleShots){
  const held=consoleHeld(code);
  if(!held&&press.until<simTime){consoleShots.delete(code);continue}
  // The selected contact may have crossed behind the seat, disappeared
  // or handed the marker back to the convoy. Don't substitute free aim.
  const contact=target();
  if(press.aimed){
   if(!contact||!sensorVisible(contact)||contact.cloak>=.99||!flight.consoleSight)continue;
   if(press.rock!=null?press.rock!==contact.id:!isHostile(contact))continue;
  }
  const fired=firePrimary(code==='KeyJ'?null:code.slice(6),true,held&&press.aimed?contact:null);
  if(fired){
   flight.bankPulse=simTime;
   if(held)press.until=-Infinity;
   else consoleShots.delete(code);
  }
 }
}
function updateTrackingReadout(host,e){
 const scope=host.querySelector('.track-scope');
 if(!scope)return;
 const held=consoleHeld('KeyJ'),tracking=flight.autoMode==='track'&&flight.auto===e?.id;
 const visible=!!e&&!(e.cloak>=.99)&&sensorVisible(e)&&(isHostile(e)||e.miningDrifter);
 const range=visible?dist(flight.pos,e.pos):0;
 const heading=visible?V.dot(flight.direction[2],V.sub(e.pos,flight.pos)):0;
 const status=!visible?'Select hostile or drift rock':flight.cruise||flight.charge>0?'Cruise':
  heading<=0?'Aft':heading<range*.5?'Turning':tracking?'Tracking':'Selected';
 const label=visible?DisplayNames.text(e.name):'',value=visible?status+' · '+displayDistance(range):status;
 const left=scope.querySelector('span'),right=scope.querySelector('strong');
 if(left.textContent!==label)left.textContent=label;
 if(right.textContent!==value)right.textContent=value;
 const state=!held?'idle':simTime-flight.bankPulse<.085?'pulse':'held';
 if(scope.dataset.state!==state)scope.dataset.state=state;
}
function updateFlightConsole(){
 const host=ui.querySelector('.flight-console');if(!host||!host.isConnected)return;
 if(flight.consolePage==='School'&&!swimMailAvailable())flight.consolePage='Nav';
 if(flight.consolePage==='Cart'&&!cartReaderAvailable())flight.consolePage='Nav';
 if(flight.consolePage==='Larch'&&!larchReaderAvailable())flight.consolePage='Nav';
 if(flight.consolePage==='Receiver'&&!p.mission?.fieldSurvey)flight.consolePage='Nav';
 if(flight.consolePage==='Timing'&&!timingCardAvailable())flight.consolePage='Nav';
 const page=flight.consolePage||'',survey=p.mission?.fieldSurvey;
 if(flight.sensorBand==='Convoy'&&!convoyWatch())flight.sensorBand='Important';
 let signature=page||(flight.pickingContact?'pickcontact':'');
 if(page==='Nav'||page==='Ship'||page==='Returns')signature+='/'+convoyWatch();
 if(page==='Returns'&&passageWatch())signature+='/'+p.mission.passage.phase;
 const command=!page&&host.parentElement?.classList.contains('deck-center')?centerSensorCommand():'';
 if(command)signature+='/'+command;
 if(page==='Ship')signature+='/'+foldedFlightPanels()+'/'+departureRelay();
 if(page==='School'||page==='Nav'&&swimMailAvailable())signature+='/school/'+p.swimSchool.mail;
 if(page==='Cart')signature+='/'+!!flight.cartReverse;
 if(page==='Nav')signature+='/search/'+(searchActive()?p.reliefSearch.phase:'')+'/post/'+postcardLeg()+'/orders/'+orderRoute().join(',')+'/lamp/'+lampRoute().join(',');
 if(page==='Nav')signature+='/repair/'+driftRepairBerth()?.id+'/berth/'+consoleBerth()?.id+'/buyer/'+localFreightBuyer()?.id+'/letter/'+willowHelmAddress()?.e.id;
 if(page==='Nav'&&cartReaderAvailable())signature+='/cart';
 if(page==='Larch')signature+=[p.secondCopy.channel,larchOffset(p.secondCopy),!!p.secondCopy.missed,!!p.secondCopy.matched].join('/');
 if(page==='Nav'&&larchReaderAvailable())signature+='/larch';
 if(page==='Nav'&&lifeboatReceiver())signature+='/lifeboat';
 if(page==='Returns'){signature+='/'+!!inspectionReceiver()+'/'+(flight.sensorBand==='Loot')+'/'+(flight.sensorBand==='Convoy');if(flight.sensorBand==='Watch'&&!inspectionReceiver())flight.sensorBand='Important'}
 if(page==='Target')signature+='/'+(sensorVisible(target())?target().id:'');
 if(page==='Mounts')signature+=weaponMounts().map(m=>m.key+'/'+m.index).join(',');
 if(page==='Nav')signature+=[p.mission?.border?.phase,flight.autoMode==='trail',!!survey,timingCardAvailable(),birthdayDiversion()?.action,contractCourseTarget()?.id,contractCourseLabel(),step()?.kind==='courierCheck'&&p.mission?.courier?.variant===2&&p.mission.system===p.system].join('/');
 if(page==='Receiver')signature+=[p.system,p.mission.step,!!survey.acquired,surveyPost()?.cleared,surveyPost()?.arrived,surveyPost()?.lost,Object.keys(survey.readings)].join('/');

 if(host._page!==signature){
  host._page=signature;host.dataset.open=String(!!page);host.innerHTML=consoleMarkup(page,command);if(page==='Helm')updateTouchControls();
 }
 echoHelmCue(host,page);
 if(!page){
  if(command&&!projectorOnline()){
   const dial=host.querySelector('.console-bearing canvas');
   if(dial)paintStandbyBearing(dial,target());
  }
  return;
 }
 if(page==='Returns'){updateLiveReturns(host);return}
 if(page==='Target'){
  const e=target();if(sensorVisible(e)){
   updateLiveSchematic(host,e);
   const range=host.querySelector('.console-target-range'),text=displayDistance(dist(flight.pos,pilotSightFix(e)));
   if(range.textContent!==text)range.textContent=text;
  }
  return;
 }
 if(page==='Larch'||page==='Cart'||page==='School')return;
 if(page==='Timing'){updateTrialInstrument(host);return}
 if(page==='Receiver'){
  updateSurveyReceiver(host);return;
 }
 if(page==='Helm')updateLateralHelm(host);
 const seal=host.querySelector('[data-action="courierseal"]');
 if(seal){seal.disabled=!courierSealReady(target(),p.mission?.courier);seal.title=seal.disabled?'Hail a witness launch and approach within 500 m':'Transmit the case seal to the selected launch'}
 const throttle=host.querySelector('[data-helm-throttle]');
 if(throttle){const percent=Math.round(flight.throttle*100);if(throttle.valueAsNumber!==percent)throttle.value=percent;throttle.nextElementSibling.textContent=percent+'%';throttle.disabled=!!(transit||warp||flight.sequence)}
 const stocks={KeyQ:p.missiles,KeyH:p.mines,KeyY:p.cm,KeyF:p.bats,KeyG:p.bots};
 const selected={Backslash:flight.projectorCheckUntil>simTime,BracketRight:simTime<(flight.signalUntil||0),KeyZ:flight.engineKill,KeyU:flight.view==='turret',rear:lookingBack()};
 const maneuvers={manual:'manual',F2:'goto',F3:'dock',F4:'wing',KeyC:'cruise',Space:'mouse'};
 const selection=target(),active=currentManeuver();
 if(page==='Combat')updateTrackingReadout(host,selection);
 for(const control of host.querySelectorAll(':is(.console-grid,.console-lateral) button[data-action^="flight"]')){
  const [action,key]=control.dataset.action.split(':');
  if(action==='flighthold')control.setAttribute('aria-pressed',String(consoleHeld(key)));
  else if(key.startsWith('bank/')){
   const armed=weaponEnabled(key.slice(5));control.setAttribute('aria-pressed',String(armed));control.textContent=armed?'Armed':'Standby';
  }else if(key==='intercept'){
   const engaged=flight.localCourse?.destination===obj()?.id&&!!obj();
   control.setAttribute('aria-pressed',String(engaged));
   control.textContent=engaged?'Cancel course':contractCourseLabel();
   control.disabled=!!(warp||flight.sequence||transit&&(!engaged||!transit.lane));
  }else if(key==='track'){
   const tracking=flight.autoMode==='track'&&flight.auto!=null;
   control.disabled=!tracking&&(!canTrackContact(selection)||!pilotControlState('goto',selection,active).available);
   control.setAttribute('aria-pressed',String(tracking));
   const label=tracking?'Release':'Track';
   if(control.textContent!==label)control.textContent=label;
  }else if(Object.hasOwn(maneuvers,key)){
   const state=pilotControlState(maneuvers[key],selection,active);
   control.disabled=!state.available;control.setAttribute('aria-pressed',String(state.selected));
   if(key==='F2'){
    const label=approachLabel(selection);
    if(control.textContent!==label)control.textContent=label;
   }else if(key==='F4'){
    const label=state.breaking?'Break away':'Formation';
    if(control.textContent!==label)control.textContent=label;
   }
  }else if(Object.hasOwn(selected,key))control.setAttribute('aria-pressed',String(!!selected[key]));
  if(key==='Delete')control.disabled=!selection;
  if(Object.hasOwn(stocks,key)){control.dataset.stock=String(stocks[key]);control.disabled=!stocks[key]}
  if(key==='KeyF'||key==='KeyG'){
   const hull=key==='KeyG',{count,needed}=repairDischarge(hull);
   control.dataset.discharge=String(count);
   control.disabled=count===0;
   control.title=!hull&&!maxShield()?(shieldCaseOffline()?'Generator offline · dock for repairs':'No shield generator fitted'):
    count?'Deploy '+count+' of '+stocks[key]+' aboard':needed?'No reserves remaining':(hull?'Hull':'Shield')+' at full capacity';
   control.setAttribute('aria-label',control.textContent+'. '+control.title);
  }
 }
}
// Mobile range controls can finish a tap at the existing detent without an
// input or click. The released lever still commands idle or powered flight.
// Native sliders may deliver a final input and release after a half turn,
// long after the cockpit has dropped the rest of that grip.
const throttlePressTurn=new WeakMap();
for(const type of ['input','pointerup','click'])ui.addEventListener(type,e=>{
 if(!e.target.matches?.('[data-helm-throttle]'))return;
 const started=throttlePressTurn.get(e.target);
 if(turningPhone||started!==undefined&&started!==phoneTurnCount){
  if(flight)e.target.value=Math.round(flight.throttle*100);
  return;
 }
 if(type==='pointerup')throttlePressTurn.delete(e.target);
 // Mouse clicks must begin on this control. Touch and pen use implicit pointer capture.
 if(type==='pointerup'&&(e.button!==0||e.pointerType==='mouse'))return;
 if(type==='click'&&e.pointerType&&e.pointerType!=='mouse')return;
 setCockpitThrottle(e.target.valueAsNumber);
});
ui.addEventListener('pointerdown',e=>{
 if(e.target.matches?.('[data-helm-throttle]')){
  if(e.button===0)throttlePressTurn.set(e.target,phoneTurnCount);
  return;
 }
 const key=e.target.closest('[data-action^="flighthold:"]');
 if(!key||e.button!==0||mode!=='flight')return;
 e.preventDefault();e.stopImmediatePropagation();AudioDeck.unlock();key.setPointerCapture(e.pointerId);
 beginConsoleHold(e.pointerId,key.dataset.action.slice(11),key);updateFlightConsole();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])ui.addEventListener(type,e=>{
 if(type==='pointercancel')throttlePressTurn.delete(e.target);
 ui.deck?.drive?.held.delete(e.pointerId);
 const code=consoleHolds.get(e.pointerId);
 if(consoleHolds.delete(e.pointerId)){
  if(type!=='pointerup'&&!consoleHeld(code))consoleShots.delete(code);
  updateFlightConsole();
 }
});

ui.addEventListener('keydown',e=>{
 if(e.target.matches?.('[data-helm-throttle]')){throttlePressTurn.delete(e.target);return}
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
