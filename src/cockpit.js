'use strict';

// Coordinates are measured on the four transparent flight deck plates. Instruments
// and hardware use the same seat transform as their bezels, including when banking.
// Clockwise pixel coordinates on the 700 × 394 reference artwork, starting
// inside the upper-left glass edge. The switch rail is a separate metal surface.
const flightDecks={
 courier:{
  center:[[238,270],[463,270],[466,353],[233,353]],
  port:[[113,286],[208,278],[205,347],[101,352]],starboard:[[492,278],[585,285],[596,352],[495,347]],
  rail:[[236,365],[463,365],[463,382],[235,382]],lever:[634/700,322/394],lamps:[[100,376],[121,375],[142,374],[163,373]],light:[.211,.082]},
 fighter:{
  center:[[241,258],[459,258],[460,336],[241,336]],
  port:[[122,270],[214,261],[214,321],[112,327]],starboard:[[486,261],[579,269],[589,326],[486,321]],
  rail:[[242,349],[458,349],[457,366],[241,366]],lever:[.139,.902],lamps:[[209,347],[208,366],[487,347],[487,366]],light:[.258,.035]},
 hauler:{
  center:[[237,269],[466,269],[466,342],[236,342]],
  port:[[70,278],[184,270],[191,329],[65,334]],starboard:[[517,272],[630,279],[634,333],[508,329]],
  rail:[[237,357],[461,357],[462,375],[236,375]],lever:[.844,.922],lamps:[[210,291],[210,306],[210,322],[210,338]],light:[.501,.061]},
 scout:{
  center:[[237,255],[463,255],[463,342],[237,342]],
  port:[[103,277],[211,267],[211,328],[98,335]],starboard:[[488,267],[595,275],[602,335],[487,328]],
  rail:[[242,357],[458,357],[456,376],[242,376]],lever:[199.5/700,358.5/394],lamps:[[148,361],[148,374],[551,350],[551,367]],light:[.501,.039]}
};
const deckFittings=new WeakMap();
function cockpitFit(hull){
 if(deckFittings.has(hull))return deckFittings.get(hull);
 const survey=/racer|scout|survey/i.test(hull.role);
 const freight=/freighter|tug|transport/i.test(hull.role);
 const civilian=hull.maker==='Civilian'||hull.registry==='Waylark Surveyor';
 const frame=freight?'hauler':survey?'scout':civilian?'courier':/light fighter/i.test(hull.role)&&hull.turn>=1.82?'scout':'fighter';
 const specialty={Mainspring:'race',Sounder:'survey',Capstan:'tow',Glasswing:'manifest',Bale:'water',Morrowglass:'gate'};
 const role=specialty[hull.registry]||(freight?'hold':survey?'survey':civilian?'drive':'arms');
 const seed=seeded(hull.registry+' flight deck');
 // The yard's model determines the rake, eyebrow, seat offset and scope bezel.
 // Regional refits keep the common instrument interface but have their own tooling.
 const accent=hull.livery||({Liberty:'#8ac8dc',Bretonia:'#e1bd72',Kusari:'#d5a5ab',Rheinland:'#a9cd9c',Pirates:'#e6a27d',Corsairs:'#dbb588'}[hull.maker]||'#8ecbc2');
 const fit={frame,role,accent,paint:seed()*.38+.15,
  seat:(seed()-.5)*.039,zoom:1.015+seed()*.045,switchType:['bat','paddle','rocker'][Math.floor(seed()*3)],
  handed:seed()>.5,round:seed()>.5,path:'art/cockpit-'+frame+'.webp'};
 deckFittings.set(hull,fit);return fit;
}

const hullPlots=new WeakMap();
function hullPlot(hull){
 if(hullPlots.has(hull))return hullPlots.get(hull);
 const canvas=buildHullPlot(Models.ship(hull.model,hull.livery).p,()=>document.createElement('canvas'));
 hullPlots.set(hull,canvas);return canvas;
}

function cockpitRadar(g,x,y,r,fit){
 g.save();g.translate(x,y);g.strokeStyle='#39595d';g.lineWidth=.8;
 for(const radius of [r*.5,r]){
  g.beginPath();if(fit.round)g.arc(0,0,radius,0,2*Math.PI);else g.rect(-radius,-radius,radius*2,radius*2);g.stroke();
 }
 g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke();
 g.fillStyle='#baf3e8';g.beginPath();g.moveTo(0,-3);g.lineTo(2.5,3);g.lineTo(-2.5,3);g.fill();
 const locked=target();
 for(const e of world){
  if(!sensorVisible(e)||!['enemy','traffic','escort','salvage','torpedo'].includes(e.kind)&&e!==locked)continue;
  const [right,forward]=radarPosition(e),dx=right*r,dy=forward*r;
  g.fillStyle=missionMarked(e)?'#ffcb7c':isHostile(e)?'#ff9377':e===locked?'#ffcb7c':'#82bdb4';g.fillRect(dx-1.3,dy-1.3,2.6,2.6);
  if(e===locked){g.strokeStyle=g.fillStyle;g.strokeRect(dx-3,dy-3,6,6)}
 }
 g.restore();
}
function deckText(g,text,x,y,size,color,align='left',width=200){
 g.font='600 '+size+'px ui-monospace, monospace';g.fillStyle=color;g.textAlign=align;g.fillText(text,x,y,width);
}
// The flight desk is often reading a call when a wing arrives or a
// shield fails. Leave the voice caption alone and keep the roll visible.
function reliefTelemetry(){
 const m=p?.mission,crew=m?.def?.patrolCrew;
 const leg=m?.expeditionState;
 if(leg?.vigilArray?.gateWatch&&leg.phase==='codes'){
  const r=leg.vigilArray;
  if(r.unlockedAt!=null)return 'Codes accepted · hold';
  if(r.hackAt!=null&&r.heard.includes('codes')){
   const pct=Math.floor(clamp((r.clock-r.hackAt)/frostlineHackSeconds,0,1)*100);
   return 'Cover Kade · codes '+pct+'%';
  }
 }
 if(leg?.prisonArrival&&mode==='flight'){
  if(leg.phase==='landing')return leg.prisonArrival.waiting?'Kade first · dock queued':'Kade first · Dock to queue';
  if(leg.phase==='berth')return 'Door clear · Dock now';
 }
 const watch=m?.bellFlight;
 if(watch?.leg==='station'&&step()?.bellFlight==='station'&&['challenge','battle'].includes(watch.phase)){
  const mine=bellPort(),hull=mine?Math.ceil(100*mine.health/mine.maxHealth):0;
  const count=bellFoes().length;
  const status=watch.standoff?'Hold or engage first':watch.phase==='challenge'?'Boarding demand':count?count+(count===1?' hostile':' hostiles'):'Await clearance';
  return 'Bellwether '+hull+'% · '+status;
 }
 if(passageWatch()){
  const lead=passageShip('lead'),wing=passageShip('wing');
  if(lead&&m.passage.phase==='meet'&&surveyedBorder())return 'Alder <2.5 km · '+passageClock(m.passage)+' s left';
  if(lead)return 'Alder '+convoyHull(lead)+'% · Iona '+(wing?convoyHull(wing)+'%':'lost');
 }
 if(longMeasureWatch()){
  const transport=bellShip('quill');if(!transport||transport.docked)return '';
  const hull=convoyHull(transport);
  const escorts=3-(m.lostWatch?.length||0);
  const status=flight.gateQueued?'Jump queued':transport.driveOut?'Drive offline':escorts+'/3 escorts';
  return 'Long Measure '+hull+'% · '+status;
 }
 if(!crew||!m.bounty?.active)return '';
 const {sent,lost}=patrolRoll(m);
 if(!sent){
  const schedule=m.def.steps[0].terminalSupport;
  const remaining=60-(m.bounty.support?.elapsed||0);
  const eta=schedule.arrivals[0]===60?'in '+Math.max(0,Math.ceil(remaining))+' s':patrolArrival(schedule);
  return 'Allies · '+crew.name+' '+eta;
 }
 let weakest=null,fraction=1;
 for(const e of world){
  if(e.terminalSupportSlot==null||e.dead||e.docked||!e.maxHealth)continue;
  const hull=e.health/e.maxHealth;
  if(hull<fraction){weakest=e;fraction=hull}
 }
 if(weakest&&fraction<=.6)return weakest.name+' · Cover requested · '+Math.ceil(fraction*100)+'% hull';
 return 'Allies · '+crew.name+' · '+(sent-lost.length)+'/'+sent+' flying'+(lost.length?' · Lost '+lost.join(', '):weakest?' · Min hull '+Math.ceil(fraction*100)+'%':' · Hulls intact');
}
function depotBridges(){
 const s=p?.mission?.passage;
 if(!s?.convoyOrders||s.phase!=='fight'||!passageWatch())return;
 return ['lead','wing'].map((role,i)=>{
  const e=passageShip(role),health=e?convoyHull(e):0,name=i?'Iona':'Alder';
  return {role,name,health,covered:s.cover===role,available:passageCoverAvailable(e),
   condition:!e?'lost':health<=30?'critical':health<=80?'damaged':'sound',
   label:name+' '+(e?health+'%':'lost')};
 });
}
function cockpitConsole(g,hull,fit,wing,dose,bridges){
 const f=flight,ink='#dcf8ef',muted='#83a4a3';
 g.save();
 const bg=g.createLinearGradient(0,0,0,120);
 bg.addColorStop(0,'#15262b');bg.addColorStop(.48,'#07151a');bg.addColorStop(1,'#0e1e22');g.fillStyle=bg;g.fillRect(0,0,360,120);
 g.fillStyle=fit.accent;g.fillRect(0,0,3,18);
 deckText(g,hull.name.toUpperCase(),8,14,12,ink,'left',160);
 const boot=projectorIgnition(),online=projectorOnline();
 let projectorStatus=online?(projectorIntegrity()?'SPHERE PROJ':'AUX PROJ'):'RESTART';
 if(online&&boot){
  if(boot.front<Math.PI)projectorStatus='GRID START';
  else if(boot.minor<1)projectorStatus='FINE GRID';
  else if(boot.labels<1)projectorStatus='TAG SCAN';
  else projectorStatus='WIRE SCAN';
 }
 deckText(g,projectorStatus,172,14,9,online&&!boot&&projectorIntegrity()?'#80ffdb':'#ffa674','left',64);
 let drive=f.sequence?(f.sequence.kind==='dock'?'DOCK':'LAUNCH'):transit?(transit.lane?'LANE':transit.age<transit.align?'ALIGN':'COUPLED'):f.engineKill?'DRIFT':f.cruise?'CRUISE':holdingCruiseCharge(f)?'HOLD':f.charge?'CHARGING':f.boost?'BOOST':f.auto&&f.trafficHold?'YIELD':f.auto?'AUTO':'MANUAL';
 deckText(g,Math.round(f.energy)+'% CAP · '+drive,352,14,10,fit.accent,'right',138);
 g.fillStyle='#547577';g.fillRect(5,20,350,.7);g.fillRect(5,100,350,.7);
 const sx=fit.handed?303:54,mx=fit.handed?52:305;
 cockpitRadar(g,sx,60,27,fit);
 g.drawImage(hullPlot(hull),mx-30,28,60,60);
 deckText(g,'1 KM · CONTACTS ›',sx,95,8,muted,'center');deckText(g,'HULL '+Math.round(100*clamp(p.hull/maxHull(),0,1))+'% ›',mx,95,8,muted,'center');
 deckInstrument(g,hull,fit,ink,muted);
 const warn=shieldCaseOffline()?'GENERATOR FAULT':p.shield<=0?'SHIELD OFFLINE':p.hull<maxHull()*.3?'HULL CRITICAL':p.cruiseDisabled>0?'DRIVE DISRUPTED':'SHIELD '+Math.round(p.shield/maxShield()*100)+'%';
 deckText(g,warn,7,114,9,p.shield<=0||p.hull<maxHull()*.3?'#ff9c78':muted);
 if(bridges&&!dose.loss&&!chartedFurnace()){
  bridges.forEach(({label,condition,covered},i)=>{
   const ink={sound:fit.accent,damaged:'#ffca80',critical:'#ff8878',lost:'#c1b7ab'}[condition];
   deckText(g,(covered?'◆ ':'')+label.toUpperCase(),103+i*78,114,9,ink,'left',76);
  });
 }
 else if(wing&&!dose.loss&&!chartedFurnace())deckText(g,wing.toUpperCase(),103,114,9,wing.includes('Cover')?'#ffc183':fit.accent,'left',158);
 else if(dose.loss||chartedFurnace())deckText(g,'☢ '+radiationReport(dose).toUpperCase(),352,114,10,dose.band?'#ffc183':muted,'right',204);
 g.restore();
}
function deckInstrument(g,hull,fit,ink,muted){
 const f=flight;
 const left=106,width=148;
 const legend={hold:'CARGO MANIFEST',survey:'SURVEY RECEIVER',arms:'FIRE CONTROL',drive:'DRIVE CONTROL',tow:'SALVAGE WINCH',race:'CIRCUIT TELEMETRY',manifest:'BONDED MANIFEST',water:'PUMP CONTROL',gate:'GATE INTERCEPT'};
 const queue=f.dockingWait&&!f.sequence&&pilotBerthQueue();
 if(!queue&&p.yardBells&&yardBellScope(g,target(),fit.accent))return;
 deckText(g,legend[fit.role]+' ›',left,queue?96:36,queue?8:10,fit.accent);
 let value,detail,fraction;
 if(queue){
  // Time the ship in the lock only. The next pilot may still be aligning.
  deckText(g,'DOCK HOLD · '+queue.ahead+' AHEAD',left,36,12,'#ffcb7e','left',width);
  value=queue.ship?DisplayNames.text(queue.ship):'Waiting for clearance';
  detail=queue.ship?queue.action.toUpperCase()+(queue.remaining?' · '+queue.remaining+' s':''):'AUTO DOCK STANDING BY';
  fraction=queue.progress;
 }else if(fit.role==='hold'||fit.role==='manifest'){
  value=load()+' / '+holdSize();detail=fit.role==='manifest'?Object.values(p.cargo).filter(n=>n>0).length+' CARGO LINES':'HOLD OCCUPIED';fraction=load()/holdSize();
 }else if(fit.role==='water'){
  const water=p.cargo.Water||0;value=water+' / '+holdSize();detail='WATER ABOARD';fraction=water/holdSize();
 }else if(fit.role==='tow'){
  const beam=beamShots.find(s=>s.tractor&&simTime-s.born<s.life),e=target(),recoverable=e&&['salvage','wreck'].includes(e.kind);
  value=f.tractorTargets?.size||beam?'HAULING':recoverable?displayDistance(dist(contactFix(e),f.pos)):'STANDBY';detail='HOLD FREE '+(holdSize()-load());fraction=beam?1-clamp((simTime-beam.born)/beam.life,0,1):load()/holdSize();
 }else if(fit.role==='race'){
  value=pilotSpeedReading(f)+' m/s';detail=wagerIsRunning()?'GATES '+wagerState().passed+' / 22':'THRUST RESERVE '+Math.round(f.thruster)+'%';fraction=clamp(f.speed/hull.speed,0,1);
  if(p.mission?.trial){const s=p.mission.trial;value=(s.finish??s.elapsed).toFixed(1)+' s';detail='GATES '+s.passed+' / '+s.gates.length;fraction=s.passed/s.gates.length}
 }else if(fit.role==='gate'){
  const gate=transit?.e||target();
  const selected=gate?.kind==='gate',normal=selected&&V.basis(gate.yaw,gate.pitch,gate.roll)[2];
  const error=selected?Math.acos(clamp(Math.abs(V.dot(normal,f.direction[2])),0,1)):Math.PI/2;
  value=selected?(error*180/Math.PI).toFixed(1)+'°':'NO FIX';detail='BORE ALIGNMENT';fraction=1-error/(Math.PI/2);
 }else if(fit.role==='arms'){
  const mounts=weaponMounts();value=mounts.filter(m=>weaponEnabled(m.key)).length+' / '+mounts.length;
  const limited=mounts.find(m=>weaponEnabled(m.key)&&f.mountAim?.[m.key]?.limit);
  const worn=mounts.find(m=>gunSocketWear(m)>0);
  detail=worn?worn.label.toUpperCase()+' · '+weaponIntegrity(gunSocketWear(worn),gunConditionScale(worn.index))+'% INTEGRITY':limited?limited.label.toUpperCase()+' · '+f.mountAim[limited.key].limit:!mounts.length?'NO GUNS FITTED':mounts.some(m=>weaponEnabled(m.key))?'BANKS ARMED':'BANKS STANDBY';fraction=f.energy/100;
 }else if(fit.role==='survey'){
  const contact=target();value=contact?displayDistance(dist(pilotSightFix(contact),f.pos)):'NO FIX';detail=contact?DisplayNames.text(pilotSightName(contact)).toUpperCase():'SCANNER RANGE';fraction=f.energy/100;
 }else{
  value=pilotSpeedReading(f)+' m/s';detail='THROTTLE '+Math.round(f.throttle*100)+'%';fraction=f.throttle;
 }
 deckText(g,value,left,queue?53:62,queue?13:23,ink,'left',width);deckText(g,detail,left,queue?69:78,queue?11:9,queue?'#addbd2':muted,'left',width);
 for(let i=0;i<20;i++){g.fillStyle=i<Math.ceil(clamp(fraction,0,1)*20)?fit.accent:'#294046';g.fillRect(left+i*width/20,queue?76:85,width/20-1.5,5)}
}
function cockpitLamps(){
 const band=radiationReading().band,lowShield=p.shield<.25*maxShield(),lowPower=flight.energy<20;
 const projectorOut=!projectorOnline(),caution=!!(band||lowShield||lowPower||projectorOut),prior=flight.acknowledgedWarnings;
 if(!caution||prior&&(band>prior.band||lowShield&&!prior.lowShield||lowPower&&!prior.lowPower||projectorOut&&!prior.projectorOut))flight.cautionAcknowledged=false;
 return [currentManeuver()!=='manual',!!(flight.cruise||flight.charge>0),caution,simTime<(flight.signalUntil||0)];
}
function setCockpitThrottle(percent){
 if(mode!=='flight'||transit||warp||flight.sequence||!Number.isFinite(percent))return;
 if(flight.auto!=null||flight.cruise||flight.charge||heldDockOrder())manualFlight();
 else if(flight.engineKill)notify('Engines engaged');
 flight.engineKill=false;flight.throttle=clamp(percent/100,0,1);
}
function pressCockpitLamp(id){
 if(mode!=='flight')return;
 if(id==='nav')pilotCommand(currentManeuver()==='manual'?'goto':'manual');
 if(id==='signal')flashPilotSignal();
 if(id==='drive')pilotCommand('cruise');
 if(id==='caution'){
  const caution=cockpitLamps()[2];flight.cautionAcknowledged=caution;
  const dose=radiationReading(),lowShield=p.shield<.25*maxShield(),lowPower=flight.energy<20;
  const projectorOut=!projectorOnline();
  flight.acknowledgedWarnings={band:dose.band,lowShield,lowPower,projectorOut};
  const reasons=[dose.loss||chartedFurnace()?radiationReport(dose):'',lowShield?'Shields low':'',lowPower?'Weapon charge low':'',projectorOut?'Holo restarting · backup power':''].filter(Boolean);
  deckPage('ship');notify((caution?'Caution acknowledged':'Ship status')+(reasons.length?' · '+reasons.join(' / '):''));
  updateDosimeter();
 }
}
function cockpitControls(frame,portrait){
 if(!portrait)return frame;
 const y=frame.center[0][1]-21;
 return {lamps:[[313,y],[343,y],[373,y],[403,y]],lever:[282/700,y/394]};
}
// The narrow seat carries the auxiliary controls on cast brackets above
// the center instrument. Work in plate space so the foot of each bracket
// stays on the coaming as the seat banks or leans towards the console.
const fighterKeySize=44,fighterSightGap=42;
function fighterBankY(height){
 return cockpitControls(flightDecks.fighter,true).lamps[0][1]-14-25*394/height;
}
function sillSeats(frame,width,height){
 const ux=700/width,uy=394/height;
 switch(frame){
  case 'courier':return [courierRepairBox('portrait',width,height),courierManeuverBox('portrait',width,height)];
  case 'scout':return [scoutScanBox('portrait',width,height),scoutTractorBox('portrait',width,height)];
  case 'hauler':{
   const [x,v,w,h]=haulerDriveBox(true,width,height);
   return haulerBanks.map(([offset,span])=>[x+w*offset/268,v,w*span/268,h]);
  }
  case 'fighter':{
   const w=3*fighterKeySize*ux,h=fighterKeySize*uy,gap=fighterSightGap*ux/2;
   return [350-w-gap,350+gap].map(x=>[x,fighterBankY(height)-h/2,w,h]);
  }
 }
}
function sillFastener(g,x,v,sx,sy){
 g.save();g.translate(x,v);g.scale(sx,sy);
 g.fillStyle='#060c10';g.beginPath();g.arc(0,0,3,0,Math.PI*2);g.fill();
 const steel=g.createLinearGradient(0,-2.5,0,2.5);
 steel.addColorStop(0,'#fff5d1');steel.addColorStop(.52,'#645847');steel.addColorStop(1,'#bbaf8c');
 g.fillStyle=steel;g.beginPath();g.arc(0,0,2.35,0,Math.PI*2);g.fill();
 g.rotate(Math.sin(x*52)*2);g.fillStyle='#191f1f';g.fillRect(-1.8,-.6,3.6,1.2);g.restore();
}
function paintSillFrame(g,fit,width,height,shoulders=null){
 const sx=700/width,sy=394/height;
 g.save();g.scale(1/700,1/394);
 const y=cockpitControls(flightDecks[fit.frame],true).lamps[0][1];
 const warm=fit.frame==='hauler',trim=warm?'#a18158':'#808888';
 const shade=(a,b,colors)=>{
  const layer=g.createLinearGradient(0,a,0,b);
  colors.forEach((color,i)=>layer.addColorStop(i/(colors.length-1),color));
  return layer;
 };
 function cast(x,top,w,bottom,lip){
  const r=x+w,dx=Math.min(w*.18,8*sx),dy=6*sy;
  g.beginPath();g.moveTo(x,bottom);g.lineTo(x,top+dy);g.lineTo(x+dx,top);
  g.lineTo(r-dx,top);g.lineTo(r,top+dy);g.lineTo(r,bottom);g.closePath();
  g.fillStyle=shade(top,bottom,[trim,'#3a4140','#21292a','#101619']);g.fill();
  g.lineWidth=1.7*sx;g.strokeStyle='#070d10';g.stroke();
  g.strokeStyle='#d9d5bc';g.lineWidth=.85*sy;g.beginPath();g.moveTo(x+sx,top+dy);
  g.lineTo(x+dx,top+sy);g.lineTo(r-dx,top+sy);g.lineTo(r-sx,top+dy);g.stroke();
  for(const edge of [x+2*sx,r-4*sx]){
   g.fillStyle='#89938577';g.fillRect(edge,top+dy,1.5*sx,bottom-top-dy);
   g.fillStyle='#040a0bb0';g.fillRect(edge+1.5*sx,top+dy,sx,bottom-top-dy);
  }
  if(lip){
   g.fillStyle=shade(bottom-6*sy,bottom,['#070f12',trim,'#293032','#0d1114']);
   g.fillRect(x+sx,bottom-6*sy,w-2*sx,6*sy);
  }
 }
 const seats=shoulders||sillSeats(fit.frame,width,height);
 for(const [x,v,w,h] of seats){
  const base=Math.max(v+h+3*sy,y-7);
  cast(x-5*sx,v-6*sy,w+10*sx,base,false);
  if(base>v+h+6*sy){
   g.fillStyle='#0c1114';g.fillRect(x,v+h,w,base-v-h);
   for(let i=4;i*sy<base-v-h-2;i+=3){
    g.fillStyle='#565e5b';g.fillRect(x+4*sx,v+h+i*sy,w-8*sx,sy);
   }
  }
  if(fit.frame==='fighter'){
   const [rx,ry,rw,rh]=fighterRotorBox(x>350?1:0,'portrait',width,height);
   cast(rx-5*sx,ry-5*sy,rw+10*sx,ry+rh+4*sy,false);
  }
 }
 if(shoulders){g.restore();return}
 // Twin feet bolt the lamp enclosure to the rim of the center display.
 cast(264,y-15,164,y+17,true);
 for(const x of [269,423]){
  sillFastener(g,x,y-9,sx,sy);sillFastener(g,x,y+10,sx,sy);
 }
 g.restore();
}
// Recess the edge of each photographic insert in the casting. Leave the
// switches themselves clear, including the topmost position of each handle.
function sillInserts(fit,width,height){
 const seats=sillSeats(fit.frame,width,height);
 if(fit.frame==='fighter')for(let i=0;i<2;i++)seats.push(fighterRotorBox(i,'portrait',width,height));
 return seats;
}
function finishSill(g,fit,width,height,shoulders=null){
 const seats=shoulders||sillInserts(fit,width,height);
 const sx=700/width,sy=394/height;
 g.save();g.scale(1/700,1/394);
 for(const [x,y,w,h] of seats){
  g.fillStyle='rgba(8,14,16,.28)';g.fillRect(x,y,w,h);
  const edge=g.createLinearGradient(0,y,0,y+h);
  edge.addColorStop(0,'#040b0d');edge.addColorStop(.72,'#22292a');edge.addColorStop(1,'#858578');
  g.lineWidth=2*sx;g.strokeStyle=edge;g.strokeRect(x,y,w,h);
  g.fillStyle='#040b0d';g.fillRect(x,y,w,sy);g.fillRect(x,y+h,w,1.4*sy);
  g.fillStyle='#cfbea2';g.fillRect(x+w*.35,y-3.4*sy,w*.30,.75*sy);
  if(shoulders){
   g.fillStyle='#d4dac1aa';g.fillRect(x+sx,y+1.8*sy,w-2*sx,.8*sy);
   g.fillRect(x+2*sx,y+4*sy,.8*sx,h-8*sy);
   g.fillStyle='#10171999';g.fillRect(x+w-3*sx,y+3*sy,sx,h-6*sy);
   const bays=x<350?2:3;
   for(let i=1;i<bays;i++){
    const seam=x+i*w/bays;
    g.fillStyle='#0e171991';g.fillRect(seam,y+4*sy,sx,h-8*sy);
    g.fillStyle='#c4d6cc66';g.fillRect(seam+sx,y+4*sy,sx,h-8*sy);
   }
   for(const edge of [x+6*sx,x+w-6*sx])for(const v of [y+6*sy,y+h-6*sy])
    sillFastener(g,edge,v,sx,sy);
  }
 }
 g.restore();
}
function cockpitHardware(g,fit,portrait,im,width,height,maneuvers,auxiliary){
 const inboardHelm=portrait||auxiliary==='square';
 const frame=flightDecks[fit.frame],controls=cockpitControls(frame,inboardHelm),f=flight;
 if(portrait)paintSillFrame(g,fit,width,height);
 if(inboardHelm){
  const y=controls.lamps[0][1];g.save();g.scale(1/700,1/394);
  const metal=g.createLinearGradient(0,y-12,0,y+13);
  metal.addColorStop(0,'#72766e');metal.addColorStop(.12,'#484f49');metal.addColorStop(.88,'#2a302e');metal.addColorStop(1,'#171e20');
  g.fillStyle=metal;g.fillRect(271,y-13,146,26);g.strokeStyle='#171d1b';g.lineWidth=1.3;g.strokeRect(271,y-13,146,26);
  for(const x of [275,413])for(const dy of [-9,9]){g.fillStyle='#919088';g.beginPath();g.arc(x,y+dy,1.2,0,Math.PI*2);g.fill();g.fillStyle='#262b2a';g.fillRect(x-.8,y+dy-.3,1.6,.6)}
  g.font='4px ui-monospace, monospace';g.textAlign='center';g.fillStyle='#e2ddc6';
  controls.lamps.forEach(([x],i)=>{
   const outage=i===2&&!projectorOnline();
   g.fillStyle=outage?'#ffcb85':'#e2ddc6';
   g.fillText(outage?'HUD OFF':['NAV','CRS','CHK','SIG'][i],x,y+10);
  });
  g.restore();
 }
 if(fit.frame==='courier'&&im){
  const metal=coatedCanopy(im,fit);
  const shoulders=auxiliary==='landscape'&&projectorControls({fit,width,height},auxiliary);
  if(shoulders){
   paintCourierVents(g);
   paintSillFrame(g,fit,width,height,shoulders);
  }
  paintCourierRepairs(g,metal,auxiliary,width,height);paintCourierManeuvers(g,metal,auxiliary,width,height,maneuvers);
  if(shoulders)finishSill(g,fit,width,height,shoulders);
 }
 if(fit.frame==='fighter'&&im){
  const metal=coatedCanopy(im,fit),state=fighterRotorReadings();
  if(!portrait)paintFighterRotors(g,metal,false,width,height,state);
  if(auxiliary)paintFighterRotors(g,metal,auxiliary,width,height,state);
 }
 if(fit.frame==='scout'&&im){
  const metal=coatedCanopy(im,fit);
  if(!portrait)paintScoutTractor(g,metal,false,width,height);
  if(auxiliary)paintScoutTractor(g,metal,auxiliary,width,height);
 }
 if(fit.frame==='hauler'&&im)paintHaulerDrive(g,im,haulerDriveBox(portrait,width,height),portrait?height:0);
 else if(fit.frame==='scout'&&!portrait)paintScoutThrottle(g,frame.lever);
 else if(fit.frame!=='courier'||portrait){
 const [lx,ly]=controls.lever;
 g.save();g.translate(lx,ly);g.scale(1/900,1/500);g.rotate(fit.frame==='hauler'?-.10:.14);
 const rail=g.createLinearGradient(-7,0,7,0);rail.addColorStop(0,'#737b7a');rail.addColorStop(.2,'#0b141a');rail.addColorStop(.7,'#0a0f12');rail.addColorStop(1,'#646a68');
 g.fillStyle=rail;g.fillRect(-6,-18,12,39);g.fillStyle='#b2a793';
 for(let i=0;i<6;i++)g.fillRect(8,-16+i*7,i%5===0?5:3,1);
 g.translate(0,15-f.throttle*30);const grip=g.createLinearGradient(0,-5,0,6);grip.addColorStop(0,'#c6b8a6');grip.addColorStop(.28,'#68635a');grip.addColorStop(.68,'#25282a');grip.addColorStop(1,'#0d1012');g.fillStyle=grip;g.fillRect(-10,-5,20,11);g.fillStyle=fit.accent;g.fillRect(-6,-2,12,1.4);g.restore();
 }
 if(portrait)finishSill(g,fit,width,height);
 const lights=cockpitLamps();
 g.save();g.scale(1/700,1/394);g.lineWidth=.8;
 for(const [i,[x,y]] of controls.lamps.entries()){
  const color=['#8af6cf','#ffc67b','#ff7354','#ffda90'][i],lit=lights[i];
  g.fillStyle='#1a201e';g.beginPath();g.ellipse(x,y,4.7,4.8,0,0,Math.PI*2);g.fill();
  const lens=g.createRadialGradient(x-1,y-1,0,x,y,4.1);
  lens.addColorStop(0,lit?'#e9f5db':'#525951');lens.addColorStop(.38,lit?color:'#39433b');lens.addColorStop(1,lit?'#5b5741':'#171e1c');
  g.fillStyle=lens;g.beginPath();g.arc(x,y,3.9,0,Math.PI*2);g.fill();
  if(lit){g.globalAlpha=i===2&&!f.cautionAcknowledged?.50+.24*Math.cos(simTime*7):.43;g.drawImage(Art.glow(color),x-10,y-10,20,20);g.globalAlpha=1}
  g.strokeStyle='#ddd6bc';g.beginPath();
  if(i===0){g.moveTo(x-10,y+2);g.lineTo(x-8,y-2);g.lineTo(x-6,y+2);g.lineTo(x-8,y+1);g.closePath()}
  if(i===1){g.moveTo(x-11,y+2);g.lineTo(x-8,y-2);g.moveTo(x-8,y+2);g.lineTo(x-5,y-2)}
  if(i===2){g.moveTo(x-10,y-2);g.lineTo(x-6,y-2);g.lineTo(x-6,y);g.lineTo(x-8,y+2);g.lineTo(x-10,y);g.closePath()}
  if(i===3){
   g.arc(x-10,y,1.4,0,Math.PI*2);
   for(const dy of [-2.5,0,2.5]){g.moveTo(x-7,y+dy*.5);g.lineTo(x-5,y+dy)}
  }
  g.stroke();
 }
 g.restore();
 const flare=Math.max((jumpPresentation()?.opacity||0)*.24,clamp(1-(simTime-f.lastHit)*3,0,1)*.55);
 if(flare){g.globalAlpha=flare;for(const x of [frame.light[0],1-frame.light[0]])g.drawImage(Art.glow(p.shield>0?'#8ddcff':'#ff936b'),x-.11,frame.light[1]-.1,.22,.21);g.globalAlpha=1}
}
// Map a flat rectangular display onto its four measured corners. The perspective
// divide gives text, graphics and browser hit-testing the same projective warp.
function deckProjection(quad,width,height){
 const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=quad;
 const ax=x1-x2,bx=x3-x2,ay=y1-y2,by=y3-y2;
 const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3,det=ax*by-bx*ay;
 const u=(dx*by-bx*dy)/det,v=(ax*dy-dx*ay)/det;
 return [(x1-x0+u*x1)/width,(y1-y0+u*y1)/width,0,u/width,
  (x3-x0+v*x3)/height,(y3-y0+v*y3)/height,0,v/height,
  0,0,1,0,x0,y0,0,1];
}
function deckCorners(fit){
 const frame=flightDecks[fit.frame];
 return Object.fromEntries(['center','port','starboard','rail'].map(key=>[key,frame[key].map(([x,y])=>[x/700,y/394])]));
}
function panelMarkup(side,tabs){
 return '<section class="deck-terminal '+side+'"><div class="deck-glass"><nav aria-label="'+side+' instrument pages">'+tabs.map(([key,label],i)=>'<button type="button" data-action="deckpage:'+key+'" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</nav><div class="deck-scroll"></div></div></section>';
}
const deckRoleActions={
 drive:['Helm','Open helm controls'],race:['Helm','Open racing helm controls'],arms:['Mounts','Manage weapon mounts'],
 hold:['cargo','Open cargo manifest'],manifest:['cargo','Open bonded manifest'],water:['cargo','Inspect water cargo'],
 gate:['Nav','Open gate navigation controls'],tow:['Nav','Open targeting and tractor controls'],
 survey:['contacts','Inspect scanner contacts']
};
function deckRoleAction(role){
 if(role==='race'&&timingCardAvailable())return ['Timing','Open circuit timing card'];
 if(role==='survey'&&p.mission?.fieldSurvey)return ['Receiver','Open field receiver'];
 return deckRoleActions[role];
}
// The receiver replaces the scope during calls. Keep a physical contact key
// above the scrolling transcript, independent of the canopy projector.
function radioThreat(e){
 return isFlightVessel(e)&&!passageFreight(e)&&!(e.cloak>=.99)&&dist(e.pos,flight.pos)<=shipContactRange&&isHostile(e)&&sensorVisible(e);
}
function receiverActive(){
 return mode==='flight'&&flight.view==='cockpit'&&radio?.time>0&&!flight.consolePage&&!flight.sequence&&!transit&&!warp&&!lookingBack()&&!activeSphereFilm();
}
function radioThreatAction(e){
  if(target()!==e||!canTrackContact(e))return 'Target';
  return flight.auto===e.id&&flight.autoMode==='track'?'Release':'Track';
}
function updateRadioThreat(key){
 if(!key)return;
 const contacts=receiverActive()?world.filter(radioThreat):[];
 key.hidden=!contacts.length;
 if(key.hidden){key.contact=null;return}
 const crossing=registerProtectionLeg()||claimsFight(p.mission)||crossingMarkerLeg(p.mission)&&step()?.kind==='kill';
 const e=key.contact=(crossing&&nearestCombatTarget(contacts))||nearest(contacts);
 const delta=V.sub(e.pos,flight.pos),{yaw,pitch}=standbyBearing(delta,flight.direction);
 const sector=Math.abs(pitch)>55?(pitch<0?'DOWN':'UP'):Math.abs(yaw)>135?'AFT':Math.abs(yaw)<45?'FWD':yaw<0?'LEFT':'RIGHT';
 const range=displayDistance(V.len(delta)),fix=sector+' · '+range;
 const required=crossing?contacts.filter(c=>c.mission&&c.kind==='enemy').length:0;
 const count=required&&required<contacts.length?required+' REQUIRED +'+(contacts.length-required):
  contacts.length+' HOSTILE'+(contacts.length===1?'':'S');
 const action=radioThreatAction(e),caption=count+' · '+fix+'  ›  '+action.toUpperCase();
 if(key.textContent!==caption){
  key.textContent=caption;
  key.setAttribute?.('aria-label',caption);
 }
 const title=action+' '+e.name+' · '+fix;
 if(key.title!==title)key.title=title;
 // On a landscape phone the physical display is only a few dozen
 // pixels high. Stack the bearing on the key beside the transcript.
 if(key.dataset){
  const compact=(required?required+' REQ':contacts.length+(contacts.length===1?' FOE':' FOES'))+'\n'+sector+'\n'+range+'\n'+action.toUpperCase();
  if(key.dataset.compact!==compact)key.dataset.compact=compact;
 }
}
function operateDeckInstrument(id){
 const deck=ui.deck;
 if(id==='threat'){
  const e=deck?.threat?.contact;
  if(e&&receiverActive()&&world.includes(e)&&radioThreat(e)){
   // One tap identifies the return without breaking formation. Only
   // the explicit Track action may take the helm.
   if(radioThreatAction(e)==='Target')focusId=e.id;
   else pilotCommand('goto');
   updateRadioThreat(deck.threat);
  }
  return;
 }
 if(mode!=='flight'||flight.view!=='cockpit'||!deck?.fit||flight.consolePage||radio?.time>0||lookingBack())return;
 const action=id==='radar'?'contacts':id==='hull'?'Ship':id==='role'?deckRoleAction(deck.fit.role)[0]:null;
 if(action==='contacts'||action==='cargo')openPage(action);
 else if(action)setConsolePage(action);
}
function fitCockpitSwitch(key){
 key.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter')e.stopPropagation()});
 // Browsers synthesize clicks for the primary finger only. A second
 // finger can operate a switch while the first one holds the helm.
 let secondary=null;
 key.addEventListener('pointerdown',e=>{secondary=e.pointerType==='touch'&&!e.isPrimary?e.pointerId:null});
 key.addEventListener('pointerup',e=>{
  if(e.pointerId===secondary&&document.elementFromPoint(e.clientX,e.clientY)===key)key.click();
 });
 key.addEventListener('pointercancel',()=>{secondary=null});
 key.addEventListener('click',e=>{
  if(e.pointerType==='touch'&&e.pointerId===secondary)e.stopPropagation();
 });
}
// Use the same strip of instrument glass during the distress call.
// Both switches survive changing percentages and a second finger at the helm.
function updateBridgeKeys(deck,bridges){
 if(!bridges){
  if(deck.bridges){deck.bridges.remove();delete deck.bridges}
  return;
 }
 if(!deck.bridges){
  const strip=deck.bridges=document.createElement('div');strip.className='deck-bridges';
  for(const {role} of bridges){
   const key=document.createElement('button');
   key.type='button';key.dataset.action='flightcmd:bridge/'+role;
   fitCockpitSwitch(key);strip.appendChild(key);
  }
  deck.receiverRoll.appendChild(strip);
 }
 bridges.forEach(({label,condition,covered,available},i)=>{
  const key=deck.bridges.children[i];
  const text=(covered?'◆ ':'')+label+' ›';
  if(key.textContent!==text){
   key.textContent=text;key.dataset.condition=condition;
   key.title=label+(covered?' · Kade covering':'')+' · Open convoy roster';
   key.setAttribute('aria-label',key.title);
  }
  if(key.disabled===available)key.disabled=!available;
 });
}
// Inboard knurled caps on the 700 × 394 fighter plate. The next cap out on
// the port console carries the throttle. Both halves turn the same spindle.
const fighterRotors=[
 {x:116.1,y:352.3,name:'Contact',commands:['prevcontact','KeyT'],shortcuts:['Shift+T','T']},
 {x:582.4,y:352.3,name:'Fitting',commands:['prevfitting','nextfitting'],shortcuts:[';',"'"]}
];
function fighterRotorLayout(w,h,fit){
 if(w<h)return 'portrait';
 const span=Math.max(w,h*clamp(w/h,1.48,2.05))*fit.zoom;
 // Square windows can cut off the throttle before they lose the gun switches.
 if(span*(.5+fit.seat-flightDecks.fighter.lever[0]+.017)+h*.018>w/2)return 'square';
 const halfSpan=Math.max(.5+fit.seat-106/700,593/700-.5-fit.seat);
 return span*halfSpan+h*.018>w/2||globalThis.matchMedia?.('(pointer:coarse)').matches&&span*9/700<44?'landscape':false;
}
function fighterRotorBox(index,compact,width,height){
 const {x,y}=fighterRotors[index];
 if(!compact)return index?[x-9.2,y-8,18.4,18]:[x-6.2,y-8,15.4,18];
 const unitX=700/width,unitY=394/height,w=92*unitX,h=46*unitY;
 if(compact==='portrait')return [350+(index?41:-133)*unitX,fighterBankY(height)-72*unitY,w,h];
 // Put the two brass dials on the shoulders of the instrument panel.
 // Leave the sight line and the transmitter strip free on short screens.
 const square=compact==='square',center=350+(index?1:-1)*(square?113:199);
 return [center-w/2,(square?222:251)-h,w,h];
}
let fighterRotorState;
function fighterRotorReadings(){
 const e=focusId==null?null:target(),key=e?.trackedGun;
 if(fighterRotorState&&fighterRotorState.e===e&&fighterRotorState.key===key&&fighterRotorState.report===e?.scanReport)return fighterRotorState;
 const contact=e?world.filter(q=>q.kind!=='rock'&&sensorVisible(q)).indexOf(e)+1:0;
 const rows=e?.scanReport;
 const mounts=key==null?[]:targetFittingRows(e);
 const fitting=mounts.findIndex(m=>m.key===key)+1;
 fighterRotorState={e,key,report:rows,steps:[contact,fitting],readings:[e?pilotSightName(e):'No contact',(key!=null&&targetFittingLabel(e))||(e?'Hull':'No contact')]};
 return fighterRotorState;
}
function paintFighterRotors(g,im,compact,width,height,state){
 g.save();g.scale(1/700,1/394);
 for(let i=0;i<fighterRotors.length;i++){
  const rotor=fighterRotors[i],[x,y,w,h]=fighterRotorBox(i,compact,width,height);
  g.save();g.translate(x,y);g.scale(w,h);
  if(compact){
   paintCourierTray(g,im,0,0,1,1);
   g.fillStyle='#202621';g.fillRect(.035,.638,.93,.32);
   const sx=im.width/700,sy=im.height/394;
   g.drawImage(im,(rotor.x-8)*sx,(rotor.y-8)*sy,16*sx,16*sy,.37,.10,.26,.52);
  }
  const cx=compact?.5:(rotor.x-x)/w,cy=compact?.36:8/18;
  const step=state.steps[i],angle=-2.28+((Math.max(1,step)-1)%10)*.506;
  g.strokeStyle=step?'#ffdb91':'#a9a59a';g.lineWidth=compact?.027:.08;g.lineCap='round';
  const rx=compact?.113:.28,ry=compact?.228:.26;
  g.beginPath();g.moveTo(cx+.32*rx*Math.sin(angle),cy-.32*ry*Math.cos(angle));
  g.lineTo(cx+rx*Math.sin(angle),cy-ry*Math.cos(angle));g.stroke();
  g.fillStyle='#eee4c8';g.textAlign='center';
  // Use physical pixel proportions for type on the wide auxiliary plate.
  const ratio=(w*width/700)/(h*height/394);g.scale(1/ratio,1);
  g.font='.26px monospace';
  const label=(compact?rotor.name.toUpperCase()+' ':rotor.name[0])+(step||'—');
  g.fillText(label,ratio*.5,compact?.92:1.05);
  if(compact){g.font='.34px sans-serif';g.fillText('‹',ratio*.17,.52);g.fillText('›',ratio*.83,.52)}
  g.restore();
 }
 g.restore();
}
function updateFighterRotors(deck,fit,compact,width,height,state){
 if(fit.frame!=='fighter'){
  if(deck.rotors)deck.rotors.hidden=true;
  return;
 }
 if(!deck.rotors){
  const panel=document.createElement('div');panel.className='fighter-rotors';
  panel.setAttribute('role','group');panel.setAttribute('aria-label','Targeting dials');
  panel.keys=[];
  for(const rotor of fighterRotors){
   for(let j=0;j<2;j++){
    const key=document.createElement('button');key.type='button';key.dataset.action='flightcmd:'+rotor.commands[j];
    key.setAttribute('aria-keyshortcuts',rotor.shortcuts[j]);fitCockpitSwitch(key);
    panel.keys.push(key);panel.appendChild(key);
   }
  }
  deck.stage.appendChild(panel);deck.rotors=panel;
 }
 const panel=deck.rotors;panel.hidden=false;
 if(panel.width!==width||panel.height!==height||panel.layout!==compact){
  panel.width=width;panel.height=height;panel.layout=compact;
  for(let n=0;n<4;n++){
   const [x,y,w,h]=fighterRotorBox(n>>1,compact,width,height),key=panel.keys[n];
   const split=compact?w/2:fighterRotors[n>>1].x-x;
   key.style.left=(x+(n%2?split:0))/7+'%';key.style.top=y/394*100+'%';
   key.style.width=(n%2?w-split:split)/7+'%';key.style.height=h/394*100+'%';
  }
 }
 if(panel.readings!==state){
  panel.readings=state;
  for(let n=0;n<4;n++){
   const i=n>>1,key=panel.keys[n],rotor=fighterRotors[i];
   key.title=(n%2?'Next ':'Previous ')+rotor.name.toLowerCase()+' · '+state.readings[i]+' ('+rotor.shortcuts[n%2]+')';
   key.setAttribute('aria-label',key.title);
  }
 }
}
// Six recessed red levers on the fighter plate, left to right in the 700 × 394 artwork.
const fighterBankSeats=[[144,350],[163,350],[183,350],[517,350],[536,350],[555,350]];
function updateFighterBanks(deck,fit,compact,width,height){
 if(fit.frame!=='fighter'){
  if(deck.banks&&!deck.banks.hidden)deck.banks.hidden=true;
  return;
 }
 if(!deck.banks){
  const rail=document.createElement('div');rail.className='deck-banks';
  rail.setAttribute('role','group');rail.setAttribute('aria-label','Weapon hardpoint switches');
  deck.bankKeys=fighterBankSeats.map(seat=>{
   const key=document.createElement('button');key.type='button';key.className='deck-bank';
   key.style.left=seat[0]/7+'%';key.style.top=seat[1]/394*100+'%';
   fitCockpitSwitch(key);
   rail.appendChild(key);return key;
  });deck.stage.appendChild(rail);deck.banks=rail;
 }
 const rail=deck.banks;if(rail.hidden)rail.hidden=false;
 // The portrait crop loses both painted banks. Fit six finger-size switches on
 // the sill instead. Counter-scale here because the deck itself follows the seat.
 if(rail.compact!==compact){rail.compact=compact;rail.classList.toggle('compact',compact)}
 if(compact&&(rail.frameWidth!==width||rail.frameHeight!==height)){
  rail.frameWidth=width;rail.frameHeight=height;
  rail.style.top=fighterBankY(height)/394*100+'%';
  rail.style.setProperty('--bank-gap',fighterSightGap*1000/width+'px');
  rail.style.setProperty('--bank-w',fighterKeySize*1000/width+'px');
  rail.style.setProperty('--bank-h',fighterKeySize*600/height+'px');
 }
 for(let i=0;i<deck.bankKeys.length;i++){
  const button=deck.bankKeys[i],key=hardpointKey(i+1),turret=key?.startsWith('t');
  const index=key==null?null:turret?p.turretMounts?.[Number(key.slice(1))]:p.mounts?p.mounts[Number(key)]:key==='0'?p.gun:null;
  const gun=index!=null&&U.guns[index],state=gun?(weaponEnabled(key)?'armed':'standby'):'empty';
  const locked=mode!=='flight';
  if(button.state===state&&button.gun===gun&&button.socket===key&&button.locked===locked)continue;
  Object.assign(button,{state,gun,socket:key,locked});button.dataset.state=state;
  const shortcut=key==null?'':turret?'Shift+'+(Number(key.slice(1))+1):String(Number(key)+1);
  const label=key==null?'Hardpoint '+(i+1):turret?'Turret '+(Number(key.slice(1))+1):'Gun '+shortcut;
  button.textContent=key==null?'—':(turret?'T':'G')+(turret?Number(key.slice(1))+1:shortcut);
  button.title=label+(gun?' · '+gun.name+' · '+state+' ('+shortcut+')':' · empty');button.setAttribute('aria-label',button.title);
  button.setAttribute('aria-pressed',String(state==='armed'));button.disabled=!gun||locked;
  if(gun){button.dataset.action='weapon:'+key;button.setAttribute('aria-keyshortcuts',shortcut)}
  else{delete button.dataset.action;button.removeAttribute('aria-keyshortcuts')}
 }
}
function initialPortDisplay(){
 // Keep the first set of flying instructions in view even when the deck
 // mounts on the launch animation, before Ward's fighter has spawned.
 if(flight.portDisplay)return flight.portDisplay;
 // Orders carries the actual interception and race controls. A pilot
 // who selects Ship manually keeps it until the next departure.
 const m=p?.mission;
 // These controls live inside the port terminal. Mount Orders before
 // the first launch frame, when the helm button is still warming up.
 if(!m&&(p?.secondCopy?.course||p?.secondCopy?.berth||routeEnd&&(p?.slot==='free'||p?.chapter>=13)))return 'orders';
 if(m?.source==='story'&&(step()?.evac||step()?.sphere))return 'orders';
 if(m?.arrest||m?.strike||m?.recovery||(!m&&p?.wagerCourse)||
    m&&['boardPrisoner','boardStrike','freightRecovery','wagerRace'].includes(step()?.kind))return 'orders';
 // The convoy's formation, crossing and berth controls live here.
 if(m&&['greyRun','iceRun','relayRun','fleetRun','refugeRun'].includes(step()?.expedition))return 'orders';
 if(m&&step()?.expedition==='kesselYard'&&chartedForge())return 'orders';
 // Listening posts, scans and the rescue cradle share the Orders control.
 // The deck mounts during launch, before buildFieldSurvey creates the sites.
 if(p?.mission&&(p.mission.fieldSurvey||step()?.kind==='fieldSurvey'||p.mission.def?.patrolCall?.ward))return 'orders';
 const firstChapter=p?.mission?.source==='story'&&p.mission.index===0;
 const interval=(p?.chapter===1||p?.chapter===2)&&currentStoryWork()?.target!=null&&(!p.mission||p.mission.source==='job');
 const investigation=p?.slot==='classic'&&p.mission?.source==='story'&&[1,2].includes(p.mission.index);
 return firstChapter||interval||investigation||p?.ashbyCourse||p?.willardCourse?'orders':'ship';
}
function installDeck(){
 const stage=document.createElement('div');stage.className='deck-stage';
 stage.innerHTML=panelMarkup('port',[['ship','Ship'],['orders','Orders']])+panelMarkup('starboard',[['target','Target'],['weapons','Weapons']])+
  '<section class="deck-center"><canvas width="720" height="240" aria-label="Flight instruments"></canvas><div class="deck-instruments">'+
  button('Contacts','deckinstrument:radar','instrument-radar','Open radar contacts')+
  button('Systems','deckinstrument:role','instrument-role','Open ship instrument')+
  button('Ship','deckinstrument:hull','instrument-hull','Open ship controls')+'</div><button type="button" class="deck-threat" data-action="deckinstrument:threat" hidden></button><div class="deck-radio"></div><div class="deck-notice"></div></section><div class="deck-keys"></div>';
 const throttle=document.createElement('input');throttle.type='range';throttle.min='0';throttle.max='100';
 throttle.className='deck-throttle';throttle.title='Throttle';throttle.setAttribute('aria-label','Engine throttle');
 throttle.dataset.helmThrottle='';stage.appendChild(throttle);
 const lamps=['nav','drive','caution','signal'].map((id,i)=>{
  const lamp=document.createElement('button');lamp.type='button';lamp.dataset.action='decklamp:'+id;lamp.className='deck-lamp';
  lamp.title=['Engage Go To or return to manual flight','Engage or disengage cruise','Inspect ship status and acknowledge caution','Flash the ship’s signal lamp (])'][i];
  lamp.setAttribute('aria-label',lamp.title);stage.appendChild(lamp);return lamp;
 });
 // Paint before attaching the scope. Resolving its first canvas fonts
 // against the live DOM can lay out all the new controls mid-mount.
 const canvas=stage.querySelector('.deck-center canvas');
 canvas.remove();
 ui.appendChild(stage);
 const center=stage.querySelector('.deck-center'),port=stage.querySelector('.port'),starboard=stage.querySelector('.starboard');
 const rail=stage.querySelector('.deck-keys');
 const deck={stage,center,port,starboard,rail,throttle,lamps,receiverRoll:center.querySelector('.deck-radio'),roleKey:center.querySelector('.instrument-role'),notice:center.querySelector('.deck-notice'),canvas,fit:null,moves:[],pages:{port:initialPortDisplay(),starboard:'target'}};
 for(const [selector,host] of [['.hudtop',port],['.tele',port],['.obj',port],['.targetpanel',starboard],['.gear',starboard],['.comms',center.querySelector('.deck-radio')],['.maneuvers',rail],['.flight-console',center]]){
  const node=ui.querySelector(selector);if(!node)continue;
  const mark=document.createComment(selector);node.before(mark);deck.moves.push([node,mark]);
  (host.querySelector('.deck-scroll')||host).appendChild(node);
 }
 const blank=document.createElement('span');blank.className='deck-no-target';blank.textContent='No contact selected';starboard.querySelector('.deck-scroll').appendChild(blank);
 deck.threat=center.querySelector('.deck-threat');
 fitCockpitSwitch(deck.threat);
 deck.convoy=document.createElement('button');
 deck.convoy.type='button';deck.convoy.className='deck-convoy';deck.convoy.hidden=true;
 deck.convoy.dataset.action='flightcmd:convoy';deck.convoy.title='Open convoy roster';
 fitCockpitSwitch(deck.convoy);deck.receiverRoll.appendChild(deck.convoy);
 deck.receiver=ui.querySelector('#rell-link');
 const clock=stage.querySelector('.courier-clock');
 if(clock){
  deck.clock=clock;deck.clockHome=clock.parentElement;deck.clockNext=clock.nextSibling;
  deck.clockInboard=false;
 }
 // The radio can cover the entire center instrument during a long exchange.
 // Keep a separate fault lamp on the port glass, beside both tab controls.
 const fault=deck.projectorLamp=document.createElement('button');
 fault.type='button';fault.dataset.action='decklamp:caution';fault.className='projector-fault';
 fault.title='Projector restarting · acknowledge caution';fault.hidden=true;
 port.querySelector('nav').appendChild(fault);
 ui.deck=deck;return deck;
}
function leaveDeck(){
 const deck=ui.deck;if(!deck)return;
 clearHaulerHolds(deck);
 if(deck.stage.isConnected){
  if(deck.linkTab)ui.appendChild(deck.receiver);
  if(deck.clockInboard)deck.clockHome.insertBefore(deck.clock,deck.clockNext);
  for(const [node,mark] of deck.moves)mark.replaceWith(node);
  deck.stage.remove();
 }
 delete ui.deck;
}
function deckPage(key){
 const deck=ui.deck;if(!deck||!['ship','orders','target','weapons'].includes(key)&&!(key==='link'&&deck.linkTab))return;
 const side=key==='ship'||key==='orders'?'port':'starboard';deck.pages[side]=key;
 for(const button of deck[side].querySelectorAll('nav button[data-action^="deckpage:"]'))button.setAttribute('aria-pressed',String(button.dataset.action==='deckpage:'+key));
 const previous=deck[side].dataset.page;
 if(side==='port'&&previous&&previous!==key)flight.portDisplay=key;
 deck[side].dataset.page=key;
 if(previous)deck[side].querySelector('.deck-scroll').scrollTop=0;
}
function drawDeckDisplays(fit,w,h,width,height,left,top,roll,maneuvers,auxiliary){
 const deck=ui.deck?.stage.isConnected?ui.deck:installDeck();
 const mounted=w>=1000&&h>=610&&w>=h&&deck.receiver&&!deck.receiver.hidden;
 if(mounted&&!deck.linkTab){
  deck.linkTab=document.createElement('button');
  deck.linkTab.type='button';deck.linkTab.dataset.action='deckpage:link';deck.linkTab.textContent=patrolReceiver()?'Sync':'Rell';
  deck.starboard.querySelector('nav').appendChild(deck.linkTab);
  deck.starboard.querySelector('.deck-scroll').appendChild(deck.receiver);
  deck.beforeLink=deck.pages.starboard;deckPage('link');
 }else if(!mounted&&deck.linkTab){
  deck.linkTab.remove();delete deck.linkTab;ui.appendChild(deck.receiver);
  if(deck.pages.starboard==='link')deckPage(deck.beforeLink);
 }
 const portrait=w<h;
 updateFighterBanks(deck,fit,portrait,width,height);
 const rotorState=fit.frame==='fighter'?fighterRotorReadings():null;
 updateFighterRotors(deck,fit,auxiliary,width,height,rotorState);
 if(fit.frame==='fighter'&&auxiliary&&!portrait){
  updateFighterRotors(deck.outboardRotors??={stage:deck.stage},fit,false,width,height,rotorState);
 }else if(deck.outboardRotors)deck.outboardRotors.rotors.hidden=true;
 updateScoutTractor(deck,fit,auxiliary,width,height);
 if(fit.frame==='scout'&&auxiliary&&!portrait){
  updateScoutTractor(deck.scoutOutboard??={stage:deck.stage},fit,false,width,height);
 }else if(deck.scoutOutboard)hideScoutSwitches(deck.scoutOutboard);
 updateCourierRepairs(deck,fit,auxiliary,width,height);
 updateCourierManeuvers(deck,maneuvers,auxiliary,width,height);
 const inboardHelm=portrait||auxiliary==='square';
 if(deck.fit!==fit||deck.portrait!==portrait||deck.inboardHelm!==inboardHelm){
  deck.inboardHelm=inboardHelm;deck.portrait=portrait;deck.stage.dataset.portrait=String(portrait);
  const {lamps,lever}=cockpitControls(flightDecks[fit.frame],inboardHelm);
  if(fit.frame!=='hauler'){deck.throttle.style.left=lever[0]*100+'%';deck.throttle.style.top=lever[1]*100+'%'}
  else if(deck.drive)deck.drive.boxWidth=0;
  deck.throttle.style.transform='translate(-50%,-50%) rotate('+(fit.frame==='hauler'?-.10:.14)+'rad)';
  lamps.forEach(([x,y],i)=>{deck.lamps[i].style.left=x/7+'%';deck.lamps[i].style.top=y/394*100+'%'});
 }
 updateHaulerDrive(deck,fit,fit.frame==='hauler'?haulerDriveBox(portrait,width,height):null,portrait);
 const clockInboard=portrait||h<=540&&!!globalThis.matchMedia?.('(pointer:coarse)').matches;
 if(deck.clock&&deck.clockInboard!==clockInboard){
  deck.clockInboard=clockInboard;
  if(deck.clockInboard)deck.center.appendChild(deck.clock);
  else deck.clockHome.insertBefore(deck.clock,deck.clockNext);
 }
 if(deck.fit!==fit){
  const corners=deckCorners(fit);
  for(const [key,quad] of Object.entries(corners)){
   const logical=key==='rail'?[430,41]:key==='center'?[480,200]:[224,145];
   const points=quad.map(([x,y])=>[x*1000,y*600]);
   deck[key].style.transform='matrix3d('+deckProjection(points,...logical).join(',')+')';
  }
  const glass=corners.center;
  deck.glassWidth=Math.max(...glass.map(q=>q[0]))-Math.min(...glass.map(q=>q[0]));
  deck.glassHeight=Math.max(...glass.map(q=>q[1]))-Math.min(...glass.map(q=>q[1]));
  deck.center.dataset.radar=fit.handed?'right':'left';
  deck.fit=fit;deck.stage.dataset.frame=fit.frame;deck.stage.dataset.switch=fit.switchType;deck.stage.style.setProperty('--deck-ink',fit.accent);
  deckPage(deck.pages.port);deckPage(deck.pages.starboard);
 }
 deck.stage.style.transform='translate('+w/2+'px,'+h/2+'px) rotate('+roll+'rad) translate('+left+'px,'+top+'px) scale('+width/1000+','+height/600+')';
 // Allow two screen pixels for perspective at the far edge of a 44 px touch target.
 // A landscape phone needs a tab strip and four full rows of switches.
 // Reserve a view ahead even when browser toolbars reduce the usable height.
 const unit=Math.max(1e-3,deck.glassHeight*height/200),touch=Math.ceil(46/unit);
 // Let the open panel use the space above its usual top edge on short
 // screens. Leave room for the glass bezel and scroll on smaller heights.
 const room=Math.round(phoneDisplay()&&w>h?
  Math.min(.93*h/unit,Math.max(.8*h/unit,5*touch+34)):.6*h/unit);
 if(deck.touch!==touch||deck.room!==room){deck.touch=touch;deck.room=room;deck.stage.style.setProperty('--deck-touch',touch+'px');deck.stage.style.setProperty('--deck-room',room+'px')}
 const throttle=Math.round(flight.throttle*100);if(deck.throttle.valueAsNumber!==throttle)deck.throttle.value=String(throttle);
 deck.throttle.disabled=mode!=='flight'||!!(transit||warp||flight.sequence);
 const active=currentManeuver(),selection=target(),lights=cockpitLamps();
 const fault=deck.projectorLamp;
 fault.hidden=projectorOnline();
 if(!fault.hidden){
  const label='Holo restart';
  if(fault.textContent!==label)fault.textContent=label;
  fault.setAttribute('aria-pressed',String(!!flight.cautionAcknowledged));
 }
 for(let i=0;i<deck.lamps.length;i++){
  const lamp=deck.lamps[i],command=i===1?'cruise':active==='manual'?'goto':'manual';
  lamp.disabled=mode!=='flight'||i<2&&!pilotControlState(command,selection,active).available;
  lamp.setAttribute('aria-pressed',String(i===2?!!flight.cautionAcknowledged:lights[i]));
 }
 const roleLabel=deckRoleAction(fit.role)[1];
 if(deck.roleKey.title!==roleLabel){deck.roleKey.title=roleLabel;deck.roleKey.setAttribute('aria-label',roleLabel)}
 const notice=flight.deckNotice,visible=notice&&Date.now()<notice.until&&!radio?.time;
 // The second boat casts off in the pause between Rusk's calls. Leave
 // the scope active and let navigation warnings take priority here.
 const text=visible?notice.text:radio?.time?'':downriverRadio(p.mission?.expeditionState);
 if(deck.notice.textContent!==text)deck.notice.textContent=text;
 const wing=reliefTelemetry();
 const convoy=!!wing&&convoyWatch();
 const bridges=convoy&&depotBridges();
 updateBridgeKeys(deck,bridges);
 if(wing!==deck.lastWing||deck.convoy.hidden===convoy){
  deck.convoy.hidden=!convoy;
  if(convoy){deck.convoy.textContent=wing+' ›';deck.convoy.dataset.sable=String(!!surveyedBorder())}
  if(wing&&!convoy)deck.receiverRoll.dataset.wing=wing;
  else delete deck.receiverRoll.dataset.wing;
  deck.lastWing=wing;
 }
 // The port instrument normally refreshes on the slower HUD clock. At
 // the edge of the launch screen the dose can change in a single frame.
 const dose=radiationReading();
 updateDosimeter(dose);
 if(mode==='flight'&&(flight.consolePage||radio?.time>0))return;
 const density=Math.max(width*deck.glassWidth/360,height*deck.glassHeight/120)*(devicePixelRatio||1);
 const scale=clamp(Math.ceil(density),2,4);
 if(deck.canvas.width!==360*scale){deck.canvas.width=360*scale;deck.canvas.height=120*scale}
 const g=deck.canvas.getContext('2d');g.setTransform(scale,0,0,scale,0,0);cockpitConsole(g,ship(),fit,wing,dose,bridges);
 if(!deck.canvas.parentNode)deck.center.prepend(deck.canvas);
}
// Cache one coated plate. The original alpha still cuts every window and the
// soft-light paint preserves shadows, fasteners and wear in the yard's finish.
let cachedCanopy=null;
function coatedCanopy(im,fit){
 if(cachedCanopy?.fit===fit&&cachedCanopy.image===im)return cachedCanopy.plate;
 const plate=document.createElement('canvas');plate.width=im.width;plate.height=im.height;
 const g=plate.getContext('2d');g.drawImage(im,0,0);
 g.globalCompositeOperation='soft-light';g.globalAlpha=fit.paint;
 g.fillStyle=fit.accent;g.fillRect(0,0,plate.width,plate.height);
 g.globalCompositeOperation='destination-in';g.globalAlpha=1;g.drawImage(im,0,0);
 cachedCanopy={fit,image:im,plate};return plate;
}
function auxiliaryLayout(w,h,fit){
 if(fit.frame==='fighter')return fighterRotorLayout(w,h,fit);
 if(fit.frame==='scout')return scoutTractorCompact(w,h,fit);
 if(fit.frame==='courier')return courierAuxiliaryBank(w,h,fit);
 return false;
}
function pilotPlateFrame(w,h){
 const f=flight;if(f.view!=='cockpit')return null;
 const hull=ship(),fit=cockpitFit(hull),aft=lookingBack(),im=Art.image(aft?'art/cockpit-aft-'+fit.frame+'.webp':fit.path);
 if(!im)return null;
 const roll=(f.controlBank||0)*.023;
 const aspect=clamp(w/h,1.48,2.05);
 let width=Math.max(w,h*aspect)*fit.zoom,height=width/aspect;
 let left=-width*(.5+fit.seat),top=h/2-height*(.5+.5/fit.zoom);
 if(w<h){
  // An upright handset sees only the middle of the plate. Narrow the plate, at its full
  // height, until the whole center glass and the switch rail under it are on screen.
  const deck=flightDecks[fit.frame],x=[...deck.center,...deck.rail].map(q=>q[0]/700);
  const low=Math.min(...x),span=Math.max(...x)-low;
  width=Math.min(width,.97*w/span);left=-width*(low+span/2);
 }
 if(aft){
  const ratio=(im.naturalWidth||1672)/(im.naturalHeight||941);
  const height=Math.max(h,w/ratio)*1.015,width=height*ratio;
  const seatShift=clamp(width*fit.seat,-(width-w)*.45,(width-w)*.45);
  const frame={fit,im,aft,width,height,left:-width*.5+seatShift,top:h*.5-height*.992,roll:-roll};
  prepareAftSeat(w,h,frame);
  return frame;
 }
 // Lean toward the instrument while keeping its painted bezel and hit targets
 // in the same projection. Leave the upper windshield visible in combat.
 const now=Date.now(),elapsed=Math.min(.15,(now-(f.consoleFrame||now))/1000);
 f.consoleFrame=now;
 f.consoleLean=(f.consoleLean||0)+((f.consolePage&&mode==='flight'&&!flightBroadcastName()?1:0)-(f.consoleLean||0))*(1-Math.exp(-elapsed*12));
 if(f.consoleLean>.001){
  const corners=flightDecks[fit.frame].center,x=corners.map(q=>q[0]/700),y=corners.map(q=>q[1]/394);
  const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
  const zoom=Math.max(1,Math.min(2.8,(w<h?.95:.84)*w/(width*dx),.45*h/(height*dy)));
  const t=f.consoleLean;left+=(-width*zoom*(Math.min(...x)+dx/2)-left)*t;
  const instrumentTop=(w<h?.30:.255)*h-height*zoom*(Math.min(...y)+dy/2);
  top+=(Math.max(instrumentTop,h*.5-height*zoom)-top)*t;
  width*=1+(zoom-1)*t;height*=1+(zoom-1)*t;
 }
 // Keep the plate over the rotated viewport. On a handset the glass
 // already fills the width, so leaning down used to expose sky above the roof.
 const c=Math.abs(Math.cos(roll)),s=Math.abs(Math.sin(roll));
 const spanX=(w*c+h*s)/2+1,spanY=(h*c+w*s)/2+1;
 width=Math.max(width,2*spanX);height=Math.max(height,2*spanY);
 left=clamp(left,spanX-width,-spanX);top=clamp(top,spanY-height,-spanY);
 const auxiliary=auxiliaryLayout(w,h,fit);
 // Measure the hardware before scaling the glass raster for a large screen.
 const controls=projectorControls({fit,width,height},w<h?'portrait':auxiliary);
 return {fit,im,width,height,left,top,roll,auxiliary,controls};
}
// Summed opacity on the painted plate lets labels find clear glass without
// reading the flight canvas or testing every character on every frame.
const windshieldMasks=new WeakMap();
function windshieldMask(im){
 if(!windshieldMasks.has(im)){
  const mask=buildWindshieldMask(im,()=>document.createElement('canvas'));
  if(!mask)return null;
  windshieldMasks.set(im,mask);
 }
 return windshieldMasks.get(im);
}
function windshieldBox(w,h,frame){
 if(!frame)return null;
 const {im,width,height,left,top,roll}=frame,cols=160,rows=90,stride=cols+1;
 const mask=windshieldMask(im);if(!mask)return null;
 const cos=Math.cos(roll),sin=Math.sin(roll);
 // Compact controls are painted after the canopy texture, including the
 // two raised switch banks on landscape phones. Reserve their full width.
 const controls=frame.controls??(w<h&&!frame.aft&&frame.fit?sillInserts(frame.fit,width,height):null);
 const sill=controls?.length?controls.map(([x,y,span])=>[
  x*cols/700-6*cols/width,(x+span)*cols/700+6*cols/width,y*rows/394-7*rows/height
 ]):null;
 return (x,y,half,tall)=>{
  if(x-half<2||x+half>w-2||y-tall<2||y+tall>h-2)return false;
  if(frame.panels?.some(b=>x+half>b.left&&x-half<b.right&&y+tall>b.top&&y-tall<b.bottom))return false;
  const u=((x-w/2)*cos+(y-h/2)*sin-left)*cols/width;
  const v=(-(x-w/2)*sin+(y-h/2)*cos-top)*rows/height;
  const dx=(Math.abs(cos)*half+Math.abs(sin)*tall)*cols/width,dy=(Math.abs(sin)*half+Math.abs(cos)*tall)*rows/height;
  if(sill)for(const [lo,hi,lip] of sill)if(v+dy>=lip&&u+dx>=lo&&u-dx<=hi)return false;
  const x0=clamp(Math.floor(u-dx),0,cols),x1=clamp(Math.ceil(u+dx),0,cols);
  const y0=clamp(Math.floor(v-dy),0,rows)*stride,y1=clamp(Math.ceil(v+dy),0,rows)*stride;
  return mask[y1+x1]-mask[y1+x0]-mask[y0+x1]+mask[y0+x0]===0;
 };
}
const projectorMasks=new WeakMap();
// This only warms caches. A quick launch still builds the missing parts
// on demand, and the worker must never replace a mask already in use.
function warmGlassStencils(im,fit,aft,current){
 return new Promise(resolve=>{
  let worker,timer;
  const hull=ship();
  const finish=()=>{
   clearTimeout(timer);worker?.terminate();resolve();
  };
  try{
   worker=new Worker(new URL('src/glass-worker.js',document.baseURI));
   timer=setTimeout(finish,4000);
   worker.onmessage=({data})=>{
    const shell=data?.shell;
    try{
     if(data?.plot){
      if(current()&&ship()===hull&&!hullPlots.has(hull))hullPlots.set(hull,data.plot);
      else data.plot.close();
     }
     if(!shell)return;
     if(!current()||projectorMasks.has(im)){
      for(const key of ['edge','core','field','metal'])shell[key].close();
      return;
     }
     if(!windshieldMasks.has(im))windshieldMasks.set(im,data.glass);
     projectorMasks.set(im,shell);
    }finally{finish()}
   };
   worker.onmessageerror=finish;
   worker.onerror=event=>{event.preventDefault();finish()};
   // Transfer a copy. The original mesh must remain available for the
   // inspection camera and the live hangar while the pilot waits.
   const points=!aft&&!hullPlots.has(hull)?new Float32Array(Models.ship(hull.model,hull.livery).p):null;
   // A refit can reuse the windshield. Only the silhouette changes.
   const url=points&&projectorMasks.has(im)?null:im.currentSrc||im.src;
   worker.postMessage({url,deck:flightDecks[fit.frame],aft,points},points?[points.buffer]:[]);
  }catch{finish()}
 });
}
// Decode the glass and read its fixed stencils between frames. Work on
// the forward plate at port so release doesn't stall for a canvas read.
// A launch, turn or refit can still request either stencil on demand.
const flightGlassPending=new WeakSet();
async function prepareFlightGlass(im,fit,aft,home=false){
 if(!im?.decode||flightGlassPending.has(im))return;
 // Masks are keyed by the glass, paint by fit, and the scope by hull.
 // purchaseShip starts preloading before assigning the new registry.
 if(windshieldMasks.has(im)&&projectorMasks.has(im)&&
    (aft||cachedCanopy?.image===im&&cachedCanopy.fit===fit&&hullPlots.has(ship())))return;
 flightGlassPending.add(im);
 const idle=()=>new Promise(resolve=>{
  if(typeof requestIdleCallback==='function')requestIdleCallback(resolve,{timeout:200});
  else setTimeout(resolve,32);
 });
 try{
  try{await im.decode()}catch{return}
  // On the title screen ship() supplies the starter hull. Only the static
  // glass is shared if the chosen pilot has a different hull in that class.
  const current=()=>(p||home&&mode==='home')&&cockpitFit(ship()).frame===fit.frame&&im.naturalWidth;
  if(current()&&(home||p?.port||aft)&&im.src&&
   (!projectorMasks.has(im)||!aft&&!hullPlots.has(ship()))&&typeof Worker!=='undefined'&&
   typeof OffscreenCanvas!=='undefined'&&OffscreenCanvas.prototype.transferToImageBitmap){
   await warmGlassStencils(im,fit,aft,current);
   if(!current())return;
  }
  if(!windshieldMasks.has(im)){
   await idle();if(!current())return;
   windshieldMask(im);
  }
  if(!projectorMasks.has(im)){
   await idle();if(!current())return;
   projectorMask({im,fit,aft});
  }
  // The starter hull is also available on the title screen. Prepaint
  // only its own finish. A refit sharing the glass needs its own plate.
  const canPaint=()=>current()&&(p?.port||home&&mode==='home')&&cockpitFit(ship())===fit;
  if(!aft&&canPaint()){
   await idle();
   if(canPaint()){
    const plate=coatedCanopy(im,fit);
    if(plate&&fit.frame==='courier'){
     await idle();
     if(canPaint()&&cachedCanopy?.plate===plate)courierLeverSprites(plate);
    }
   }
  }
 }finally{
  flightGlassPending.delete(im);
  // The yard may have changed hulls during decode or worker transfer.
  // A second request for this same image was coalesced above.
  if(!aft&&p?.port){
   const next=cockpitFit(ship());
   if(next!==fit&&next.frame===fit.frame)prepareFlightGlass(im,next,false);
  }
 }
}
let projectorNet={bow:1,major:[],minor:[]};
// Cockpit coordinates are metres relative to the pilot's eye. The shell fits
// inside the canopy in every hull, including when the pilot looks aft.
const projectorRadius=.28;
function projectorIntegrity(){return clamp(p?.projectorIntegrity??1,0,1)}
// The emergency circuit has its own clock. A burst can knock out the
// primary once, but cannot keep resetting the pilot's backup sights.
// Only the physical repair bill persists. An older save that was flying
// blind comes back on the auxiliary supply on its first flight tick.
const projectorBlackout=1.65,projectorRescan=.85;
function projectorOnline(){
 return projectorIntegrity()>0||((mode==='flight'||mode==='approach')&&
  flight.projectorRestoreAt!=null&&simTime>=flight.projectorRestoreAt);
}
function primeProjector(){
 if(projectorIntegrity())delete flight.projectorRestoreAt;
 else flight.projectorRestoreAt=simTime-projectorRescan-1;
}
function damageProjector(fraction){
 const before=projectorIntegrity();
 if(before<=0)return;
 p.projectorIntegrity=Math.max(0,before-1.3*fraction);
 if(!p.projectorIntegrity){
  flight.projectorRestoreAt=simTime+projectorBlackout;
  // A failure during a cold start also gets the fast restart.
  flight.projectorLaunchAt=null;
 }
}
function checkProjector(){
 if(projectorOnline())flight.projectorCheckUntil=simTime+1;
 notify(!projectorOnline()?'Projector restarting on backup power':!projectorIntegrity()?
  'HUD on backup power · Repair the primary at port':'Projector check · '+Math.round(projectorIntegrity()*100)+'% integrity');
}
function shellPoint(az,el){
 const level=projectorRadius*Math.cos(el);
 return [level*Math.sin(az),projectorRadius*Math.sin(el),level*Math.cos(az)];
}
// A phone sees only the middle of a latitude. Give the moving scan the
// same horizontal span as the windings. Squeeze only the pattern on the
// shell, never the camera lens or the bearing of a projected contact.
function projectorScanSpan(){
 const [sx,sy]=renderer.lens;
 return clamp(sy/sx,1,Math.sqrt(5));
}
const projectorRows=[];
let projectorRowSpan=1;
function projectorRasterRow(address){
 const index=(address+128)%128,el=(index/127-.5)*Math.PI;
 const span=projectorScanSpan();
 // Ignore roundoff in the lens ratio while the field of view is moving.
 if(Math.abs(projectorRowSpan-span)>1e-9){projectorRows.length=0;projectorRowSpan=span}
 return projectorRows[index]??=Array.from({length:73},(_,i)=>{
  const p=shellPoint(i*Math.PI/36,el);
  if(span===1)return p;
  p[0]/=span;
  return V.mul(V.unit(p),projectorRadius);
 });
}
function strokeProjectorArc(ctx,arc,optics){
 ctx.beginPath();let drawing=false;
 for(const point of arc){
  const q=optics?optics.field(point):point;if(!q){drawing=false;continue}
  ctx[drawing?'lineTo':'moveTo'](...q);drawing=true;
 }
 ctx.stroke();
}
function projectorInterference(){
 const age=simTime-(flight.projectorHitAt??-Infinity),hit=age>=0?clamp(1-age/.32,0,1):0;
 const epoch=Math.floor(simTime*16),damage=projectorIntegrity()?1-projectorIntegrity():.42;
 if(!hit&&epoch%89>=damage*15+1)return null;
 const strength=Math.max(hit,damage,.13);
 // A strike loses vertical sync. The bad row rolls from the brow to the
 // sill in 320 ms, even at frame rates below the normal refresh rate.
 const start=hit?Math.round(37+47*hit):(epoch*37)%113+7;
 return {hit,strength,start,shift:(epoch%2?1:-1)*(1+3*strength)};
}
// Both optical surfaces lose the same scan addresses. Operate on the ink alone
// so the view through the glass and the illuminated instruments stay steady.
function disturbProjectorInk(ctx,source,w,h,optics,factor,{hit,strength,start,shift}){
 ctx.save();ctx.globalCompositeOperation='destination-out';
 if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  const width=(1.5+5*strength)/factor;
  // A self-copy can snapshot the entire canopy even with an empty clip.
  // Test all three strokes as well as the displaced band. The upper
  // strokes can still cross the bottom of the glass after the band leaves.
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  const rows=[0,1,3,6].map(n=>projectorRasterRow(start+n).map(point=>{
   const q=optics.field(point);
   if(q){
    left=Math.min(left,q[0]);right=Math.max(right,q[0]);
    top=Math.min(top,q[1]);bottom=Math.max(bottom,q[1]);
   }
   return q;
  }));
  const pad=width*5+2;
  if(right>=-pad&&bottom>=-pad&&left<=w+pad&&top<=h+pad){
   ctx.strokeStyle='rgba(0,0,0,'+(.28+.67*strength)+')';ctx.lineWidth=width;
   const [lower,upper,middle,last]=rows;
   for(const row of [lower,middle,last])strokeProjectorArc(ctx,row);
   ctx.save();ctx.beginPath();
   for(let i=1;i<lower.length;i++){
    const q=[lower[i-1],lower[i],upper[i],upper[i-1]];
    if(q.some(v=>!v))continue;
    ctx.moveTo(...q[0]);for(let j=1;j<4;j++)ctx.lineTo(...q[j]);ctx.closePath();
   }
   ctx.clip();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=.34+.31*strength;
   ctx.drawImage(source,shift,0,w,h);ctx.restore();
  }
 }
 if(hit>0){ctx.fillStyle='rgba(0,0,0,'+(.30*hit)+')';ctx.fillRect(0,0,w,h)}
 ctx.restore();
}
function projectorGraticule(minor=false,bow=1){
 // A portrait pane only samples the flat middle of the desktop winding.
 // Compensate for its narrower tangent span in both families together.
 // Keep one pair in memory even through a continuous window resize.
 if(projectorNet.bow!==bow)projectorNet={bow,major:[],minor:[]};
 const arcs=minor?projectorNet.minor:projectorNet.major;
 if(arcs.length)return arcs;
 // Seen from inside a sphere, great circles project to straight lines.
 // Form a curved net on the shell by compressing the tangent plane
 // radially. Both families share the same strictly increasing radius,
 // so their crossings can't fold back on themselves in the corners.
 // Only the winding pattern bends. Contact bearings keep the true optics.
 for(const vertical of [true,false])for(let degrees=-76;degrees<=76;degrees+=2){
  const isMajor=Math.abs(degrees)%12===6;
  if(!degrees||isMajor===minor)continue;
  const slope=Math.tan(degrees*Math.PI/180);
  arcs.push(Array.from({length:97},(_,i)=>{
   const phase=i*Math.PI/48,z=Math.cos(phase),side=Math.sin(phase);
   const offset=slope*Math.abs(z);
   const x=vertical?offset:side,y=vertical?side:offset;
   // Bow both arms of the winding, including the side windows.
   // Keep the exponent below .5 so radius increases even at the rim.
   const depth=Math.abs(z)<1e-8?0:z*(1+(1.54*bow*x*x+1.32*y*y)/(z*z))**.38;
   const r=projectorRadius/Math.hypot(depth,side,offset);
   return [r*x,r*y,r*depth];
  }));
 }
 return arcs;
}
// Curve the scales into a closed winding. Give the switches more clearance
// than the compass. Both cubics have positive slope all the way to the poles.
function projectorScalePoint(side,i,aft,tick=0){
 const [sx,sy]=renderer.lens,phase=i*Math.PI/150,y=Math.sin(phase);
 return V.mul(V.unit([side*(sx*.88-tick)*Math.cos(phase),
  sy*(1.24*y-(y>0?.37:.29)*y**3)-tick*y,aft?-1:1]),projectorRadius);
}
// The inboard scales measure elevation relative to the forward (or aft)
// sight plane. Graduate by angle, not pixels. The outer race is displaced
// in depth like the existing windings and remains outside the aiming area.
function projectorRaces(optics,aft,w,h){
 const [sx,sy]=renderer.lens,side=aft?-1:1;
 const inner=new Path2D(),outer=new Path2D(),ticks=new Path2D(),studs=new Path2D();
 const points=[],labels=[],sparks=[],bands=[],tiny=h<510;
 const reference=new Path2D(),vernier=new Path2D(),amber=new Path2D();
 const project=(x,y)=>optics.field(V.mul(V.unit([side*x*sx,y*sy,side]),projectorRadius));
 const wing=(s,y,t=0)=>project(s*(.608*Math.sqrt(1-1.4*y*y)-t),y);
 const edge=(s,t,gap=0)=>project(s*(.984-gap)*Math.cos(t),1.43*Math.sin(t));
 const trace=(path,q,move)=>{if(q)path[move?'moveTo':'lineTo'](...q)};
 const below=tiny?.22:.32,above=.505;
 for(const sign of [-1,1]){
  const cells=[];
  for(let j=-48;j<=48;j++){
   const y=j*(j<0?below:above)/48,t=j*.0145;
   trace(inner,wing(sign,y),j===-48);trace(outer,edge(sign,t),j===-48);

   trace(reference,edge(sign,t,.024),j===-48);
   const path=j%8?studs:amber;
   trace(path,edge(sign,t),true);trace(path,edge(sign,t,j%4?.008:j%8?.015:.029),false);
   if(!tiny){
    trace(vernier,edge(sign,t+.00725),true);trace(vernier,edge(sign,t+.00725,.005),false);
   }
  }
  for(let j=-48;j<=48;j++)trace(reference,wing(sign,j*(j<0?below:above)/48,-.012),j===-48);
  // Store lens-space traces with the rest of the optical assembly. Only
  // the number of lit segments changes as the drive spools up.
  const count=tiny?20:40;
  for(let j=0;j<=count;j++){
   const y=-below+(above+below)*j/count;
   cells.push(wing(sign,y,-.024));
   if(!(j%5)){
    trace(amber,wing(sign,y,-.034),true);trace(amber,wing(sign,y,-.044),false);
   }
  }
  bands.push(cells);
  for(let degrees=-Math.floor(Math.atan(below*sy)*180/Math.PI);degrees<=Math.floor(Math.atan(above*sy)*180/Math.PI);degrees++){
   const y=Math.tan(degrees*Math.PI/180)/sy,major=degrees%5===0;
   const q=wing(sign,y),end=wing(sign,y,major?.022:.009);
   if(!q||!end||tiny&&!major&&degrees%2)continue;
   ticks.moveTo(...q);ticks.lineTo(...end);
   if(degrees%10===0&&(!tiny||!degrees))labels.push([end[0]-sign*(tiny?7:13),end[1],Math.abs(degrees)]);
   if(!degrees)points.push({q,diamond:true});
  }
  for(const i of [0,17,37,54]){
   const q=optics.field(projectorScalePoint(sign,i,aft));
   if(q)points.push({q,diamond:!i});
  }
  const wave=[];
  for(let i=0;i<=60;i++){
   const t=(i-30)*.021,q=edge(sign,t,.012),r=edge(sign,t+.01,.012);
   if(q&&r)wave.push([...q,Math.atan2(r[1]-q[1],r[0]-q[0])]);
  }
  if(wave.length>1)sparks.push(wave);
 }
 const top=optics.field(projectorScalePoint(1,75,aft));
 if(top)points.push({q:top,diamond:true});
 return {inner,outer,ticks,studs,points,labels,sparks,reference,vernier,amber,bands};
}
function projectorDriveLevels(){
 const speed=pilotSpeedReading();
 const limit=foundersSpeedLimit()?300:565*(1+p.up.drive*.06);
 return [clamp(speed/limit,-1,1),flight.engineKill?0:clamp(flight.throttle,0,1)];
}
function lightProjectorRaces(g,races,w,h,factor,boot,motion){
 const fine=boot?.minor??1,power=smoothStep(clamp((fine-.54)/.46,0,1));
 if(!power||w<h)return;
 const {inner,outer,ticks,studs,points,labels,sparks,reference,vernier,amber,bands}=races;
 const scale=clamp(h/850,.64,1.2),size=1/factor;
 g.save();g.scale(Math.round(w*factor)/w,Math.round(h*factor)/h);
 const stroke=(path,width,ink,alpha)=>{
  g.strokeStyle=ink;g.globalAlpha=alpha*power;g.lineWidth=width*size;g.stroke(path);
 };
 // Reflection from the two sides of the cover glass. Do not brighten
 // the volume inside the arc, even in the launch test.
 stroke(outer,14,'#067bff',.065);stroke(outer,5,'#3cafff',.14);
 for(const sign of [-1,1]){
  g.save();g.translate(w/2,h/2);g.scale(1+sign*.005,1+sign*.006);g.translate(-w/2,-h/2);
  stroke(outer,1.6,sign===1?'#ffac52':'#1d8bff',.55);g.restore();
 }
 stroke(outer,1.5,'#b2edff',.98);stroke(studs,1.25,'#d6f9ff',.88);
 stroke(vernier,.88,'#9ce4ff',.76);stroke(reference,1,'#99dfff',.84);
 stroke(amber,4,'#ff9200',.24);stroke(amber,1.68,'#ffcf72',.98);
 stroke(inner,4,'#042441',.49);stroke(inner,8,'#0b87ec',.13);
 stroke(inner,1.42,'#a4eaff',.98);stroke(ticks,1.2,'#c0f3ff',.96);
 const levels=projectorDriveLevels();
 for(const [side,trace] of bands.entries()){
  const level=levels[side],lit=Math.abs(level)*(trace.length-1)*(boot?.labels??1);
  const rail=new Path2D(),charge=new Path2D();
  for(let i=0;i<trace.length-1;i++){
   const a=trace[i],b=trace[i+1];
   if(!a||!b)continue;
   rail.moveTo(...a);rail.lineTo(...b);
   const portion=Math.min(.87,lit-i);
   if(portion>0){
    charge.moveTo(...a);charge.lineTo(a[0]+portion*(b[0]-a[0]),a[1]+portion*(b[1]-a[1]));
   }
  }
  const thick=clamp(w*.0045,2.5,7)*factor;
  stroke(rail,thick+1,'#07243d',.56);
  stroke(charge,thick+5,level<0?'#ff8030':'#00caff',.22);
  stroke(charge,thick,level<0?'#ffb262':'#45edff',.97);
 }
 const lit=(x,y,rad,alpha)=>{
  const pool=g.createRadialGradient(x,y,0,x,y,rad);
  pool.addColorStop(0,'#e4fbff');pool.addColorStop(.075,'#8ae6ff');
  pool.addColorStop(.26,'#369fff99');pool.addColorStop(1,'#006aff00');
  g.globalAlpha=alpha*power;g.fillStyle=pool;g.fillRect(x-rad,y-rad,2*rad,2*rad);
 };
 const marks=new Path2D();
 for(const {q:[x,y],diamond} of points){
  const r=(diamond?6:4.5)*scale;
  lit(x,y,5*r,.78);
  if(diamond){
   marks.moveTo(x,y-r);marks.lineTo(x+r,y);marks.lineTo(x,y+r);marks.lineTo(x-r,y);marks.closePath();
   g.fillStyle='#08294d';g.globalAlpha=.85*power;g.fillRect(x-r*.55,y-r*.55,r*1.1,r*1.1);
  }else{
   marks.moveTo(x-r,y);marks.lineTo(x+r,y);marks.moveTo(x,y-r);marks.lineTo(x,y+r);
  }
 }
 stroke(marks,1.55,'#e9fcff',.99);
 // Mirrored crest travels with the raster refresh. The residual optical
 // streak is tangent to the shell, not a second point on the world map.
 const phase=motion?(simTime*.188)%1:.79;
 for(const wave of sparks){
  for(const lag of [0,.05]){
   const t=((phase+1-lag)%1)*(wave.length-1),i=Math.min(wave.length-2,Math.floor(t));
   const a=wave[i],b=wave[i+1],u=t-i;
   const alpha=Math.min(1,t*.26,(wave.length-1-t)*.26)*(lag?.36:.96);
   g.save();g.translate(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u);g.rotate(a[2]);
   lit(0,0,31*scale,alpha*.76);g.scale(1.75,.18);lit(0,0,51*scale,alpha);g.restore();
  }
 }
 if(!boot||boot.labels>0){
  g.globalAlpha=power*(boot?.labels??1);g.font='bold '+Math.max(10,Math.round(13*scale))+'px monospace';
  g.textAlign='center';g.textBaseline='middle';g.strokeStyle='#051322';g.lineWidth=2.6;g.fillStyle='#c9f5ff';
  for(const [x,y,label] of labels){g.strokeText(label,x,y);g.fillText(label,x,y)}
 }
 g.restore();
}
// The luminous studs are true crossings of both families, not dots in
// screen space. Reuse the tangent plane compression of projectorGraticule.
function projectorCrossings(optics,aft,bow){
 const points=[];
 for(let a=-66;a<=66;a+=12)for(let b=-54;b<=54;b+=12){
  const x=Math.tan(a*Math.PI/180),y=Math.tan(b*Math.PI/180);
  const z=(aft?-1:1)*(1+1.54*bow*x*x+1.32*y*y)**.38;
  const q=optics.field(V.mul(V.unit([x,y,z]),projectorRadius));
  if(!q||q[0]<0||q[1]<0||q[0]>optics.width||q[1]>optics.height)continue;
  points.push(q);
 }
 return points;
}
function projectorScales(optics,aft){
 const rail=new Path2D(),rim=new Path2D(),marks=new Path2D(),taps=new Path2D(),labels=[];
 let drawing=false;
 for(let i=-75;i<=225;i++){
  const q=optics.field(projectorScalePoint(1,i,aft));
  const next=optics.field(projectorScalePoint(1,i,aft,-.012));
  if(!q||!next){drawing=false;continue}
  rail[drawing?'lineTo':'moveTo'](...q);
  rim[drawing?'lineTo':'moveTo'](...next);drawing=true;
 }
 // Number the clock angle around the pilot. Always measure clockwise
 // from the crown, including when reading the aft winding.
 for(const side of [-1,1])for(let d=-44;d<=44;d++){
  const i=d/1.2,major=d%10===0;
  const at=t=>optics.field(projectorScalePoint(side,i,aft,t));
  const q=at(0),p=at(major?.031:d%5?.008:.017);if(!q||!p)continue;
  const path=major?taps:marks;
  path.moveTo(...p);path.lineTo(...q);
  if(!major||optics.width<760||optics.height<420)continue;
  const anchor=at(.043);
  if(anchor)labels.push([...anchor,side,String(side===1?90-d:270+d).padStart(3,'0')]);
 }
 return {rail,rim,marks,taps,labels};
}
function drawProjectorNodes(field,points,factor,boot,motion,coverage){
 // One phosphor point sprite per display. The four-point flare is only
 // a few pixels wide. Energise neighbouring crossings as the row passes.
 if(!projectorField.node){
  const im=projectorField.node=document.createElement('canvas');im.width=im.height=40;
  const g=im.getContext('2d'),light=g.createRadialGradient(20,20,0,20,20,20);
  light.addColorStop(0,'#fff');light.addColorStop(.09,'#9cecff');
  light.addColorStop(.23,'#2ba3ff99');light.addColorStop(1,'#106fff00');
  g.fillStyle=light;g.fillRect(0,0,40,40);
  g.fillStyle='#eaffff';g.beginPath();g.moveTo(20,9);
  for(const [x,y] of [[21,19],[31,20],[21,21],[20,31],[19,21],[9,20],[19,19]])g.lineTo(x,y);
  g.fill();
 }
 field.save();field.globalCompositeOperation='lighter';
 const h=projectorField.height/factor,w=projectorField.width/factor;
 const size=clamp(h/44,10/factor,21/factor);
 const address=simTime*(64+32*projectorIntegrity())%128;
 for(const [x,y] of points){
  if(!coverage(x,y,true)&&coverage(x,y)>.5)continue;
  const edge=Math.min(1,Math.hypot(2*x/w-1,2*y/h-1));
  const row=127*(.5+Math.atan((1-2*y/h)*renderer.lens[1])/Math.PI);
  const pulse=motion?Math.max(0,1-Math.abs(address-row)/4):0;
  const r=size*(.55+.22*edge+.32*pulse);
  field.globalAlpha=Math.min(1,.69+.27*edge+.31*pulse+(boot?.minor===0?.22:0));
  field.drawImage(projectorField.node,x-r,y-r,2*r,2*r);
 }
 field.restore();
}
// When the main wave goes behind the seat, carry its last visible crest
// from the crown down both side rails. The short inner edge travels along
// the ends of the graduations, converging with the rail at the head.
function projectorCrownPass(boot){
 if(!boot)return null;
 const t=boot.age-.72;
 if(t<=0||t>=1.46)return null;
 // Meet below the switches. The moving cores die before lettering starts.
 return {index:75-150*Math.min(1,t/1.36),power:smoothStep(Math.min(1,t/.14,(1.46-t)/.15))};
}
// The two fronts meet 2.08 s after first light. Leave one fading charge
// on the shared rail through the first interlaced pass of the lettering.
function projectorJoinLight(boot){
 if(!boot)return 0;
 const t=boot.age-2.08;
 return smoothStep(clamp(t/.085,0,1))*(1-smoothStep(clamp((t-.085)/.33,0,1)));
}
function lightProjectorJoin(field,optics,aft,factor,rail,power){
 const join=optics.field(projectorScalePoint(1,-75,aft));
 if(!join)return;
 const width=Math.min(optics.width,optics.height)*.24;
 const glow=field.createRadialGradient(...join,0,...join,width);
 glow.addColorStop(0,'#ffeac2');glow.addColorStop(.18,'#b7f6ff');
 glow.addColorStop(.62,'#60ccff80');glow.addColorStop(1,'#60ccff00');
 // Follow the projected line itself. No wash over the bank of switches.
 field.save();field.globalCompositeOperation='lighter';field.strokeStyle=glow;
 field.globalAlpha=.21*power;field.lineWidth=11/factor;field.stroke(rail);
 field.globalAlpha=.85*power;field.lineWidth=2.4/factor;field.stroke(rail);
 field.restore();
}
function lightProjectorRails(field,optics,aft,factor,pass,radius){
 const {index,power}=pass;
 field.save();field.globalCompositeOperation='lighter';field.lineCap='round';
 for(const side of [-1,1]){
  const at=(i,inset=0)=>optics.field(projectorScalePoint(side,i,aft,inset));
  const end=Math.min(75,index+18),head=at(index),tail=at(end);
  if(!head||!tail)continue;
  // Excite the winding at the head, including the divisions just inside
  // the rim. Only the tiny emitter itself blooms into the empty glass.
  field.save();
  field.beginPath();field.arc(...head,radius,0,2*Math.PI);field.clip();
  const charge=field.createRadialGradient(...head,0,...head,radius);
  charge.addColorStop(0,'#ffedd0');charge.addColorStop(.22,'#bafcffce');
  charge.addColorStop(.6,'#68ccff5a');charge.addColorStop(1,'#65caff00');
  field.strokeStyle=charge;field.globalAlpha=.85*power;
  field.lineWidth=1.9/factor;field.stroke(projectorField.spines);
  field.lineWidth=2.3/factor;field.stroke(projectorField.scales.marks);
  field.lineWidth=3.6/factor;field.stroke(projectorField.scales.taps);
  const glow=field.createRadialGradient(...head,0,...head,radius*.24);
  glow.addColorStop(0,'#fff3d3');glow.addColorStop(.13,'#a5e8ffac');
  glow.addColorStop(.43,'#56c5ff35');glow.addColorStop(1,'#3b9dff00');
  field.fillStyle=glow;field.fill();
  // Past the last graduation the two traces have no illuminated ticks
  // to follow. Keep a small hot core until the fronts meet on the sill.
  if(index<-36){
   const heat=smoothStep(Math.min(1,(-36-index)/20));
   field.globalAlpha=heat*power;
   const r=4.6/factor;
   const spark=field.createRadialGradient(...head,0,...head,r*3);
   spark.addColorStop(0,'#fff5cf');spark.addColorStop(.29,'#d1faff');
   spark.addColorStop(.5,'#5dc4ff65');spark.addColorStop(1,'#5dc4ff00');
   field.fillStyle=spark;field.fill();
  }
  field.restore();
  const strip=field.createLinearGradient(...head,...tail);
  strip.addColorStop(0,'#ffefbd');strip.addColorStop(.18,'#c5f6ff');
  strip.addColorStop(.6,'#7adfff6b');strip.addColorStop(1,'#7adfff00');
  field.strokeStyle=strip;
  for(const inset of [0,.021]){
   field.beginPath();field.moveTo(...head);
   for(let i=1;i<=18;i++){
    const q=at(index+(end-index)*i/18,inset*smoothStep(Math.min(1,i/8)));
    if(q)field.lineTo(...q);
   }
   if(!inset){
    field.save();field.globalCompositeOperation='source-over';
    field.strokeStyle='#082238';field.lineWidth=5.8/factor;field.globalAlpha=.52*power;field.stroke();
    field.restore();
    field.lineWidth=12/factor;field.globalAlpha=.30*power;field.stroke();
   }
   field.lineWidth=(inset?1.35:2.2)/factor;field.globalAlpha=(inset?.62:.90)*power;field.stroke();
  }
 }
 field.restore();
}
// controlBank already follows the turn with a 250 ms time constant. The
// harness allows a few millimetres of lateral travel before taking the load.
function projectorSway(bank){
 return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:.0045*Math.tanh(bank*5);
}
// Differentiate the departure curve in approachPose. The harness loads
// after the shutters open and relaxes as the drive throttles back. No
// displacement for the separate surface lift or orbital lane.
function projectorSetback(s){
 if(s?.kind!=='launch'||s.surfaceAge!=null||s.berthRoute||!s.start||!s.end)return 0;
 const delay=s.launchDelay||0,age=s.t-delay,duration=s.duration-delay-(s.orbitClimb?.duration||0);
 if(!(age>0&&age<duration))return 0;
 const q=age/duration;
 const acceleration=(6*(1-2*q)*dist(s.start,s.end)/duration+(6*q-2)*(s.exitSpeed??35))/duration;
 const settle=smoothStep(Math.min(1,age/.42,(duration-age)/.55));
 return .00265*settle*smoothStep(clamp(acceleration/36,0,1));
}
function cockpitOptics(w,h,frame){
 // The harbour camera uses local coordinates while flight.direction
 // already describes the orbital departure. The pilot faces straight
 // ahead throughout the lift, including the blend through the clouds.
 const surface=flight.sequence?.kind==='launch'&&flight.sequence.surfaceAge!=null;
 const axes=surface?V.basis():renderer.cam.basis.map(axis=>flight.direction.map(v=>V.dot(axis,v)));
 const [sx,sy]=renderer.lens;
 // Head travel in metres within the seat, independent of the distance to
 // a contact. The same turn or lean moves metal and projected ink differently.
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const heave=reduced?0:flight.seatHeave||0,setback=reduced?0:projectorSetback(flight.sequence);
 const offset=[projectorSway(flight.controlBank||0),heave-(frame.aft?0:flight.consoleLean||0)*.009,.0015-setback];
 const eye=axes.map(a=>V.dot(offset,a));
 // The port coil lies outside an upright handset's field of view. The
 // narrow helm routes its starter through the inboard NAV indicator.
 let source=projectorEmitter;
 if(w<h&&!frame.aft&&frame.fit&&frame.width){
  const [px,py]=cockpitControls(flightDecks[frame.fit.frame],true).lamps[0];
  const x=frame.left+px*frame.width/700,y=frame.top+py*frame.height/394;
  const c=Math.cos(frame.roll),s=Math.sin(frame.roll);
  const u=2*(c*x-s*y)*sx/w,v=-2*(s*x+c*y)*sy/h;
  const barrel=1-.009*Math.min(2,u*u+v*v);
  const ray=V.unit(V.add(V.add(V.mul(axes[0],u/barrel),V.mul(axes[1],v/barrel)),axes[2]));
  const ahead=V.dot(ray,offset),travel=Math.sqrt(ahead*ahead+projectorRadius**2-V.dot(offset,offset))-ahead;
  source=V.unit(V.add(offset,V.mul(ray,travel)));
 }
 const emitter=axes.map(a=>V.dot(a,source));
 const eyeSquared=V.dot(eye,eye),eyeDotEmitter=V.dot(eye,emitter);
 function pixel(x,y,z){
  z-=eye[2];if(z<projectorRadius*.2)return null;
  const u=(x-eye[0])/z,v=(y-eye[1])/z;
  const edge=1-.009*Math.min(2,u*u+v*v);
  return [(1+u*edge/sx)*w/2,(1-v*edge/sy)*h/2];
 }
 return {
  axes,width:w,height:h,sway:offset[0],rise:offset[1],setback,source,
  // Angle from the physical emitter to this pixel's intersection with the shell.
  emitterAngle:(u,v)=>{
   let x=u*sx,y=v*sy;const barrel=1-.009*Math.min(2,x*x+y*y);x/=barrel;y/=barrel;
   const length=Math.hypot(x,y,1),ahead=(eye[0]*x+eye[1]*y+eye[2])/length;
   const travel=Math.sqrt(ahead*ahead+projectorRadius**2-eyeSquared)-ahead;
   const cosine=(eyeDotEmitter+travel*(emitter[0]*x+emitter[1]*y+emitter[2])/length)/projectorRadius;
   return Math.acos(clamp(cosine,-1,1));
  },
  field:point=>pixel(V.dot(point,axes[0]),V.dot(point,axes[1]),V.dot(point,axes[2])),
  contact:q=>{
   if(q.z<=.2)return null;
   // Write a contact where the eye ray hits the shell. Projecting that
   // intersection back through the same eye gives the original bearing.
   // Moving the ray with the winding makes a hull jump at the sill.
   const x=(2*q.x-1)*sx,y=(1-2*q.y)*sy;
   if(x*x+y*y>24)return null;
   return [q.x*w,q.y*h];
  }
 };
}
// Direction of the emitter on the port coaming, in the ship's frame.
const projectorEmitter=V.unit([-.38,-.43,1]);
let projectorIgnitionRaster=null;
const projectorStartupSeconds=5.2;
// Charge from the port console. The readback runs in reverse, lighting the
// fine winding from behind the head and converging back onto the emitter.
function projectorChargeAngle(t){
 const tail=clamp((t-.74)/.26,0,1);
 return t<.74?1.26*(t/.74)**1.42:
  1.26+(Math.PI-1.26)*smoothStep(tail)+.629*tail*(1-tail)**2;
}
function projectorIgnition(at=flight.projectorLaunchAt){
 if(at==null){
  // Restart at the contact scan, bypassing the long launch calibration.
  const t=simTime-flight.projectorRestoreAt;
  if(!projectorIntegrity()&&t>=0&&t<projectorRescan){
   const labels=clamp(t/.32,0,1),wires=clamp((t-.32)/(projectorRescan-.32),0,1);
   return {age:2.2+1.35*labels+1.45*wires,front:Math.PI,readback:0,focus:1,minor:1,labels,wires};
  }
  return null;
 }
 const elapsed=simTime-at;
 if(elapsed>=projectorStartupSeconds)return null;
 const stage=(start,duration)=>clamp((elapsed-start)/duration,0,1);
 const major=stage(.2,1.2),minor=stage(1.4,1),labels=stage(2.4,1.35),wires=stage(3.75,1.45);
 // Spend most of the first pass in the forward hemisphere. A symmetric
 // sweep races past the glass while the pilot is still clearing the berth.
 // Give the visible forward arc most of the sweep, then close around
 // the head. Slow the advance near the coaming enough to read the source.
 return {age:elapsed-.2,front:projectorChargeAngle(major),readback:projectorChargeAngle(1-minor),
  focus:major,minor,labels,wires};
}
// In the scan plane x/z = tan(azimuth)/span. Undo that spacing to
// recover the latitude at each column. Use the same angular front for
// windshield lettering and the lower-resolution returns below the sill.
function projectorScanRow(w,h,fraction){
 const [sx,sy]=renderer.lens,scanWidth=sx*projectorScanSpan();
 const slope=Math.tan((1-2*fraction)*Math.atan(sy*1.12))/sy;
 return Array.from({length:49},(_,i)=>{
  const u=i/24-1;
  return [w*i/48,h*.5*(1-slope*Math.hypot(1,u*scanWidth))];
 });
}
// Each four-field alignment drives one slower verification pass over the
// windings. Catch the light where the sweep crosses a coil or a scale.
function projectorReadback(ctx,w,h,boot,factor){
 const wire=boot.labels===1;
 const t=wire?boot.wires:boot.labels;
 if(t<=0||t>=1)return;
 const row=projectorScanRow(w,h,wire?1-t:t);
 const ribbon=new Path2D();
 ribbon.moveTo(...row[0]);
 for(const q of row)ribbon.lineTo(...q);
 ctx.save();
 ctx.lineWidth=h*.065;
 ctx.strokeStyle=wire?'#ffda92':'#adf7ff';
 ctx.globalCompositeOperation='source-atop';
 ctx.globalAlpha=.68;ctx.stroke(ribbon);
 // Illuminate the curved edge even where it crosses an empty side pane.
 // Break the trace before it reaches the flight director in the center.
 const glint=ctx.createLinearGradient(0,0,w,0);
 const hot=wire?'#ffdc9e':'#c1f7ff';
 glint.addColorStop(0,hot);glint.addColorStop(.16,hot);
 glint.addColorStop(.42,'transparent');glint.addColorStop(.58,'transparent');
 glint.addColorStop(.84,hot);glint.addColorStop(1,hot);
 ctx.globalCompositeOperation='lighter';ctx.strokeStyle=glint;
 ctx.globalAlpha=.13;ctx.lineWidth=7/factor;ctx.stroke(ribbon);
 ctx.globalAlpha=.84;ctx.lineWidth=1.5/factor;ctx.setLineDash([14/factor,3/factor,2/factor,3/factor]);
 ctx.stroke(ribbon);
 ctx.restore();
}
// Four interlaced fields lock in succession. Only the next address in
// each group is swept by the moving front. Later rows are still dark.
function rasterProjectorInk(ctx,w,h,progress,up=false){
 if(progress>=1)return;
 if(progress<=0){ctx.clearRect(0,0,w,h);return}
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle='rgba(0,0,0,'+progress+')';
  ctx.fillRect(0,0,w,h);ctx.restore();return;
 }
 const address=progress*4,field=Math.floor(address);
 const fraction=address-field;
 const row=projectorScanRow(w,h,up?1-fraction:fraction);
 ctx.save();ctx.beginPath();ctx.moveTo(...row[0]);
 for(let i=1;i<row.length;i++)ctx.lineTo(...row[i]);
 // Restrict phosphor persistence to lit strokes. Empty space, stars and
 // the painted panels must never acquire a blue wash from the scanner.
 ctx.save();ctx.globalCompositeOperation='source-atop';
 ctx.strokeStyle='rgba(177,244,255,.27)';ctx.lineWidth=h*.045;ctx.stroke();
 ctx.strokeStyle='rgba(238,255,255,.65)';ctx.lineWidth=h*.009;ctx.stroke();ctx.restore();
 const edge=up?0:h;
 ctx.lineTo(w,edge);ctx.lineTo(0,edge);ctx.closePath();ctx.clip();
 for(let y=field;y<h;y+=4)ctx.clearRect(0,y,w,1);
 ctx.restore();
 if(field<3)for(let y=field+1;y<h;y+=4)ctx.clearRect(0,y,w,3-field);
}
function lightProjectorShell(ctx,layer,optics,boot,returning=false){
 const w=layer.width,h=layer.height;
 if(boot.front===0){ctx.clearRect(0,0,w,h);return}
 if(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
  ctx.save();ctx.globalCompositeOperation='destination-in';ctx.fillStyle='rgba(0,0,0,'+clamp(boot.age/.52,0,1)+')';
  ctx.fillRect(0,0,w,h);ctx.restore();return;
 }
 // Rasterize the angular wave at the coarse resolution of the starter coils.
 // The arc reaches an aft-looking pilot from the opposite side of the seat.
 const cols=144,rows=Math.max(40,Math.round(cols*h/w));
 if(!projectorIgnitionRaster||projectorIgnitionRaster.mask.height!==rows){
  const make=()=>{const cv=document.createElement('canvas');cv.width=cols;cv.height=rows;return cv};
  const mask=make(),rim=make();
  projectorIgnitionRaster={mask,rim,coverage:mask.getContext('2d').createImageData(cols,rows),light:rim.getContext('2d').createImageData(cols,rows)};
 }
 const {mask,rim,coverage,light}=projectorIgnitionRaster;
 const focus=returning?1-boot.minor:boot.focus,front=returning?boot.readback:boot.front;
 const power=returning?.62*Math.sin(boot.minor*Math.PI):1-focus**3;
 // Before the scan locks, neighboring columns converge on the same address.
 if(!returning&&focus<1&&front>0){
  const fringe=projectorFringe.getContext('2d');fringe.clearRect(0,0,w,h);fringe.save();
  const spread=1-focus;fringe.filter='blur('+(1.6*spread+.1)+'px)';fringe.globalAlpha=.32*spread;
  fringe.drawImage(layer,Math.sin(boot.age*12)*2*spread,spread);fringe.restore();ctx.drawImage(projectorFringe,0,0);
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=4*(y*cols+x),angle=optics.emitterAngle(2*(x+.5)/cols-1,1-2*(y+.5)/rows);
  const gap=returning?angle-front:front-angle;
  const on=smoothStep(clamp((gap+.014)/.080,0,1)),settled=clamp(gap/.42,0,1);
  coverage.data[i+3]=255*on*(returning?1:.69+.31*Math.max(settled,focus));
  const core=Math.exp(-((gap/.054)**2)),echo=Math.exp(-(((gap-.125)/.048)**2));
  const current=Math.exp(-((gap/.17)**2));
  light.data[i]=103+89*core;light.data[i+1]=202+52*core;light.data[i+2]=252;
  light.data[i+3]=255*(.74*core+.19*echo+.32*current)*power;
 }
 mask.getContext('2d').putImageData(coverage,0,0);rim.getContext('2d').putImageData(light,0,0);
 ctx.save();ctx.globalCompositeOperation='destination-in';ctx.drawImage(mask,0,0,w,h);
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=returning?.14:.26;ctx.drawImage(rim,0,0,w,h);ctx.restore();
 if(front<=0||front>=Math.PI)return;
 // The highest current follows the windings. Between them a thin double
 // trace marks the advancing charge front without filling the windshield.
 const trace=projectorFringe.getContext('2d');trace.clearRect(0,0,w,h);trace.save();
 trace.drawImage(projectorField,0,0);trace.globalCompositeOperation='source-in';trace.drawImage(rim,0,0,w,h);trace.restore();
 ctx.save();ctx.globalCompositeOperation='lighter';ctx.drawImage(projectorFringe,0,0);
 // The optical frame is capped independently of the DOM viewport. Keep
 // the bright filaments registered with the mask on large displays.
 ctx.scale(w/optics.width,h/optics.height);
 const emitter=optics.source,rimU=V.unit(V.cross(emitter,[0,1,0])),rimV=V.cross(emitter,rimU);
 const source=optics.field(V.mul(emitter,projectorRadius));
 if(source&&!returning){
  const size=clamp(optics.height*.07,24,72),glow=ctx.createRadialGradient(...source,0,...source,size);
  glow.addColorStop(0,'#fffad9');glow.addColorStop(.10,'#91edff');
  glow.addColorStop(.29,'#55b9ff66');glow.addColorStop(1,'#449dff00');
  ctx.save();
  ctx.globalAlpha=(1-smoothStep(focus))*Math.min(1,focus*8);
  ctx.fillStyle=glow;
  ctx.fillRect(source[0]-size,source[1]-size,2*size,2*size);
  ctx.fillRect(source[0]-3*size,source[1]-1,6*size,2);ctx.restore();
 }
 for(const [lag,level] of [[0,.94],[.018,.49],[.067,.29]]){
  const theta=clamp(front+(returning?lag:-lag),0,Math.PI),axial=projectorRadius*Math.cos(theta),radial=projectorRadius*Math.sin(theta);
  ctx.beginPath();let drawing=false;
  for(let j=0;j<=144;j++){
   const a=j*Math.PI/72,u=radial*Math.cos(a),v=radial*Math.sin(a);
   const q=optics.field(emitter.map((n,k)=>axial*n+u*rimU[k]+v*rimV[k]));
   if(!q){drawing=false;continue}ctx[drawing?'lineTo':'moveTo'](...q);drawing=true;
  }
  ctx.strokeStyle='rgba(159,233,255,'+level*power+')';ctx.lineWidth=lag?1:1.6;
  ctx.setLineDash(lag||returning?[2,5]:[36,1,3,1]);ctx.stroke();
 }
 // Hot segments of the coil leave a short afterimage along the surface.
 // Sweep the same angular addresses on the return. The glints converge
 // on the source instead of hanging in front of the distant stars.
 const signal=power*smoothStep(clamp(front/.19,0,1));
 ctx.setLineDash([]);
 for(let j=0;j<36&&signal>.01;j++){
  const angle=j*Math.PI/18,dir=V.add(V.mul(rimU,Math.cos(angle)),V.mul(rimV,Math.sin(angle)));
  const at=t=>optics.field(V.mul(V.add(V.mul(emitter,Math.cos(t)),V.mul(dir,Math.sin(t))),projectorRadius));
  const q=at(front);
  if(!q||q[0]<-18||q[1]<-18||q[0]>optics.width+18||q[1]>optics.height+18)continue;
  const a=at(front+(returning?1:-1)*(.032+.022*Math.sin(j*9)));
  if(!a)continue;
  ctx.globalAlpha=signal*(j%3?.46:.9);
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...q);
  ctx.strokeStyle='#79d5ff46';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='#bdeeffac';ctx.lineWidth=1.1;ctx.stroke();
  ctx.fillStyle='#fff0bf';ctx.fillRect(q[0]-1.5,q[1]-1.5,3,3);
 }
 ctx.restore();
}
let projectorLayer=null,projectorFringe=null,projectorField=null,projectorReturns=null,projectorPixelTile=null;
let projectorSample=null,projectorCaptions=null;
// Portrait switch trays sit above the painted sill. Include their actual
// castings in the shell stencil, leaving the slit between them
// clear. Use physical plate dimensions even when the HUD draws at half scale.
let sillStencil=null;
function projectorOccluder(plate,layout){
 const {im,fit,width,height}=plate;
 if(plate.aft||!layout)return im;
 const portrait=layout==='portrait';
 const controls=portrait?null:plate.controls??projectorControls(plate,layout);
 if(!portrait&&!controls.length)return im;
 // Round only the cache key. Subpixel changes during a lean or bank should
 // not rebuild the aperture and edge masks every frame.
 const w=Math.round(width/4),h=Math.round(height/4);
 if(sillStencil?.im===im&&sillStencil.layout===layout&&sillStencil.w===w&&sillStencil.h===h&&sillStencil.frame===fit.frame)
  return sillStencil.canvas;
 const canvas=document.createElement('canvas');canvas.width=700;canvas.height=394;
 const g=canvas.getContext('2d');
 g.drawImage(im,0,0,700,394);
 if(portrait){
  g.scale(700,394);paintSillFrame(g,fit,width,height);
 }else{
  // The inboard switch trays and target dials cover real sky. Include
  // them in the return stencil, so the pilot can see through them too.
  g.fillStyle='#fff';
  for(const box of controls)g.fillRect(...box);
 }
 sillStencil={im,layout,frame:fit.frame,w,h,canvas};
 return canvas;
}
function projectorMask(frame,layout){
 const {fit}=frame,im=projectorOccluder(frame,layout);
 if(projectorMasks.has(im))return projectorMasks.get(im);
 const mask=buildProjectorMask(im,flightDecks[fit.frame],frame.aft,()=>document.createElement('canvas'));
 projectorMasks.set(im,mask);return mask;
}
// The painted mask is cached by canopy image. Switches that move inboard
// on small screens need their current plate coordinates instead.
function projectorControls(plate,layout){
 if(plate.aft||!layout)return [];
 const {fit,width,height}=plate;
 const boxes=[];
 if(layout==='portrait'||layout==='square'){
  const y=cockpitControls(flightDecks[fit.frame],true).lamps[0][1];
  boxes.push([271,y-13,146,26]);
 }
 if(layout==='portrait')boxes.push(...sillInserts(fit,width,height));
 else if(fit.frame==='fighter')for(let i=0;i<2;i++)boxes.push(fighterRotorBox(i,layout,width,height));
 else if(fit.frame==='courier')boxes.push(courierRepairBox(layout,width,height),courierManeuverBox(layout,width,height));
 else if(fit.frame==='scout')boxes.push(scoutScanBox(layout,width,height),scoutTractorBox(layout,width,height));
 return boxes;
}
// Use the detached caption buffer to exercise the same raster, font and
// glass composite as the first live label. It is cleared before use and
// never copied to either display during the grid sweeps.
function prepareProjectorLabels(w,h,sw,sh){
 if(projectorCaptions?.width===sw&&projectorCaptions.height===sh&&
    canopyProjection?.layer.width===overlay.width&&canopyProjection.layer.height===overlay.height)return;
 projectorCaptions??=document.createElement('canvas');
 projectorCaptions.width=sw;projectorCaptions.height=sh;
 const ink=windshieldInk(w,h),back=projectorCaptions.getContext('2d');
 back.save();
 try{
  drawFlightInstruments(w,h,ink);
  back.scale(sw/w,sh/h);
  exposeWindshield(w,h,null,.5,back);
 }finally{
  back.restore();back.clearRect(0,0,sw,sh);
  clearWindshieldBuffer();
 }
}
function drawCockpitProjector(w,h,frame,layout=false){
 const boot=projectorIgnition(),online=projectorOnline(),aux=!online&&backupSightPower()>0;
 // The shell spends 200 ms dark. Give the seat its first frame before
 // allocating the raster layers and projecting thousands of vertices.
 // Warm them in the second half of that interval, before the first spark.
 if(!online&&!aux||!renderer.canvas.width||boot?.age<-.1){
  if(projectorLayer)projectorLayer.hidden=true;
  projectorSample=null;return;
 }
 const plate=frame;
 if(plate.ink)({w,h,frame}=plate.ink);
 if(!projectorLayer){
  projectorLayer=document.createElement('canvas');projectorLayer.className='cockpit-projector';
  projectorLayer.setAttribute('aria-hidden','true');
 }
 if(projectorLayer.parentNode!==ui)ui.appendChild(projectorLayer);
 projectorLayer.hidden=false;
 const factor=renderer.gl?Math.min(1,1440/w,1100/h):Math.min(1,900/w,660/h),width=Math.max(1,Math.round(w*factor)),height=Math.max(1,Math.round(h*factor));
 const fitSurface=layer=>{
  if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
 };
 fitSurface(projectorLayer);
 const g=projectorLayer.getContext('2d',{willReadFrequently:!renderer.gl});
 g.clearRect(0,0,width,height);
 // A damaged projector loses the grid and full sensor return. Its gyro
 // still drives the same eye-side sight, above the live deck screens.
 if(aux){
  projectorSample=null;
  g.save();g.scale(width/w,height/h);drawBackupSight(w,h,frame,g);g.restore();
  return;
 }
 fitSurface(projectorFringe??=document.createElement('canvas'));
 fitSurface(projectorField??=document.createElement('canvas'));
 const mask=projectorMask(plate,layout);
 const cos=Math.cos(frame.roll),sin=Math.sin(frame.roll);
 const controls=plate.controls??projectorControls(plate,layout);
 const coverage=(x,y,caption=false)=>{
  const dx=x-w/2,dy=y-h/2;
  const u=Math.floor(((dx*cos+dy*sin)-frame.left)*mask.width/frame.width);
  const v=Math.floor(((-dx*sin+dy*cos)-frame.top)*mask.height/frame.height);
  if(u<0||u>=mask.width||v<0||v>=mask.height)return 0;
  const index=v*mask.width+u;
  if(caption){
   // The aft status cards float above the plate. Their rectangles already
   // use the projector's screen coordinates, independent of the plate roll.
   if(frame.panels?.some(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom))return 0;
   if(mask.displays?.[index])return 0;
   for(const [x,y,w,h] of controls)if(u>=x-4&&u<=x+w+4&&v>=y-4&&v<=y+h+4)return 0;
  }
  return mask.coverage[index*4+3]/255;
 };
 g.save();g.scale(width/w,height/h);
 const optics=cockpitOptics(w,h,frame),field=projectorField.getContext('2d',{willReadFrequently:!renderer.gl});
 const integrity=projectorIntegrity(),tick=Math.floor(simTime*(14+16*integrity));
 // Store one vector scan at the emitter's native resolution. The flight
 // controls and the view through the glass still update every frame.
 projectorReturns??=document.createElement('canvas');
 const nativeScale=Math.min(factor,1440/w,900/h),sw=Math.max(1,Math.round(w*nativeScale)),sh=Math.max(1,Math.round(h*nativeScale));
 if(boot&&boot.labels===0&&boot.age>.36){
  if(boot.minor>0)prepareProjectorLabels(w,h,sw,sh);
  else prepareNextProjectorHull(w,h);
 }
 const glass=frame.glassLabels?[...frame.glassLabels].join(','):'';
 const tracked=boot||flight.sequence?.surfaceAge!=null?null:projectorTrackedHull(frame.glassLabels);
 if(!projectorSample||projectorSample.panels!==frame.panelBounds||projectorSample.tracked!==tracked||projectorSample.glass!==glass||projectorSample.tick!==tick||projectorSample.flight!==flight||projectorSample.aft!==frame.aft||
    projectorSample.focus!==focusId||projectorSample.startup!==!!boot||projectorReturns.width!==sw||projectorReturns.height!==sh){
  if(projectorReturns.width!==sw||projectorReturns.height!==sh){projectorReturns.width=sw;projectorReturns.height=sh}
  const returns=projectorReturns.getContext('2d',{willReadFrequently:!renderer.gl});
  returns.clearRect(0,0,sw,sh);returns.save();returns.scale(sw/w,sh/h);returns.lineWidth=1.2;
  // Use the same separate caption pass during flight as during ignition.
  // A label can straddle a rivet, a thin strut or an aperture. Stencilling
  // the letters against the plate would cut pieces out of the text.
  const captions=!boot||boot.labels>0;
  if(captions){
   projectorCaptions??=document.createElement('canvas');
   if(projectorCaptions.width!==sw||projectorCaptions.height!==sh){projectorCaptions.width=sw;projectorCaptions.height=sh}
   const labels=projectorCaptions.getContext('2d');
   labels.clearRect(0,0,sw,sh);labels.save();labels.scale(sw/w,sh/h);labels.lineWidth=1.2;
   drawProjectorContacts(returns,w,h,coverage,optics,labels,frame.glassLabels,frame.harborSignal,
    boot?{captionsOnly:!boot.wires}:{omit:tracked});
   if(boot){
    if(boot.wires)rasterProjectorInk(returns,w,h,boot.wires,true);
    rasterProjectorInk(labels,w,h,boot.labels);
   }
   labels.restore();
  }
  returns.restore();
  projectorSample={captions,tick,glass,flight,aft:frame.aft,panels:frame.panelBounds,focus:focusId,startup:!!boot,tracked};
 }
 g.save();g.globalAlpha=coreLockSignal();
 g.drawImage(projectorReturns,0,0,w,h);
 if(tracked){
  // Same optics, interference, pixel gaps and stencil as the cached field.
  // Sample only the selected hull again, with this frame's mesh and pose.
  g.save();g.lineWidth=1.2;
  drawProjectorContacts(g,w,h,coverage,optics,g,frame.glassLabels,null,{only:tracked});
  g.restore();
 }
 g.restore();
 field.save();field.clearRect(0,0,width,height);field.scale(width/w,height/h);
 // Continuous winding with a broken higher-energy return down its middle.
 const bow=clamp((h/w)**2,1,5),windings=projectorGraticule(false,bow);
 // Cache the fine winding in the pilot's reference frame. System heading
 // can change every frame without moving the eye relative to the windings.
 const minorPose=optics.axes.flatMap(axis=>axis.map(v=>Math.round(v*2000)));
 minorPose.push(Math.round(optics.sway*10000),Math.round(optics.rise*10000),Math.round(optics.setback*20000),frame.aft,w,h,...renderer.lens);
 const minorKey=minorPose.join(',');
 if(projectorField.minorKey!==minorKey){
  const path=new Path2D(),spines=new Path2D();
  for(const arc of [...projectorGraticule(true,bow),...windings]){
   const stroke=windings.includes(arc)?spines:path;
   let drawing=false;
   for(const p of arc){
    const q=optics.field(p);if(!q){drawing=false;continue}
    stroke[drawing?'lineTo':'moveTo'](...q);drawing=true;
   }
  }
  projectorField.minorKey=minorKey;projectorField.minorPath=path;projectorField.spines=spines;
  projectorField.crossings=projectorCrossings(optics,frame.aft,bow);
  projectorField.scales=projectorScales(optics,frame.aft);
  projectorField.races=projectorRaces(optics,frame.aft,w,h);
 }
 if(boot?.front===0){
  // No photons can pass the ignition mask yet. Leave the freshly
  // cleared layer transparent and both context stacks balanced.
  field.restore();g.restore();return;
 }
 const fine=boot?.minor??1;
 const motion=!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const {rail,rim,marks,taps,labels}=projectorField.scales;
 if(fine>0){
  field.save();field.globalAlpha=motion?1:fine;
  field.strokeStyle='rgba(136,209,228,'+(.127+(motion?.23*(1-fine):0))+')';field.lineWidth=.81/factor;
  field.stroke(projectorField.minorPath);
  field.lineWidth=1/factor;field.strokeStyle='#b7f2ffb8';field.stroke(marks);
  if(fine<1&&motion){
   field.resetTransform();
   lightProjectorShell(field,projectorField,optics,boot,true);
  }
  field.restore();
 }
 const striking=boot&&motion?
   smoothStep(clamp(boot.focus*3,0,1))*(1-smoothStep(boot.minor)):0;
 field.lineWidth=(1.25+.5*striking)/factor;field.strokeStyle='rgba(113,206,255,'+(.40+.49*striking)+')';
 field.stroke(projectorField.spines);
 field.lineWidth=1.28/factor;field.lineCap='round';field.strokeStyle='#afdeffab';field.setLineDash([.65/factor,7.2/factor]);
 field.stroke(projectorField.spines);
 field.setLineDash([]);field.lineCap='butt';
 // The outer windings catch grazing light. Never flood the glass. A
 // travelling pulse lights the copper taps and the next piece of the
 // circuit in sequence, taking one long lap after the startup checks.
 const horizon=field.createRadialGradient(w/2,h/2,0,w/2,h/2,Math.hypot(w,h)/2);
 horizon.addColorStop(0,'rgba(135,223,255,0)');horizon.addColorStop(.46,'rgba(135,223,255,.02)');
 horizon.addColorStop(.83,'rgba(135,223,255,.13)');horizon.addColorStop(1,'rgba(135,223,255,.29)');
 field.lineWidth=3.1/factor;field.strokeStyle=horizon;field.stroke(projectorField.spines);
 // The wide cockpit's gain mask is cropped in portrait. Restore the
 // grazing response on the curved grid alone, away from the sight.
 const narrow=(bow-1)/4;
 if(narrow>0){
  const sides=field.createLinearGradient(0,0,w,0);
  for(const [x,a] of [[0,.74],[.16,.43],[.38,0],[.62,0],[.84,.43],[1,.74]])
   sides.addColorStop(x,'rgba(149,224,244,'+a*narrow+')');
  field.strokeStyle=sides;field.lineWidth=1.4/factor;field.stroke(projectorField.spines);
 }
 field.save();
 // A narrow filament inside a broader glow gives the glass a lit edge.
 // Taper before reaching the switches, never fill the area between tracks.
 const filament=field.createLinearGradient(0,0,0,h);
 filament.addColorStop(0,'#92e0ff');filament.addColorStop(.34,'#a6e9ff');
 filament.addColorStop(.62,'#c4f5ff');filament.addColorStop(.86,'#63c1ff51');filament.addColorStop(1,'#95e4ffb5');
 // The crown passes over polished brass and a hot lamp. A thin backing
 // on the upper arc keeps the core continuous through both highlights.
 const backing=field.createLinearGradient(0,0,0,h*.30);
 backing.addColorStop(0,'#032337ad');backing.addColorStop(1,'#03233700');
 field.strokeStyle=backing;field.lineWidth=3.6/factor;field.stroke(rail);
 field.strokeStyle=filament;
 field.lineWidth=11/factor;field.globalAlpha=.055+.06*striking;field.stroke(rail);
 field.lineWidth=5/factor;field.globalAlpha=.10+.14*striking;field.stroke(rail);
 field.lineWidth=1.55/factor;field.globalAlpha=.61+.34*striking-.14*narrow*fine;field.stroke(rail);
 field.lineWidth=.95/factor;field.globalAlpha=.82;field.stroke(rim);
 field.setLineDash([11/factor,3/factor,2/factor,3/factor]);
 field.lineWidth=3/factor;field.globalAlpha=.21;field.stroke(rim);field.setLineDash([]);
 field.strokeStyle='#ffb43d';field.lineWidth=4/factor;field.globalAlpha=.29;field.stroke(taps);
 field.strokeStyle='#ffcf70';field.lineWidth=1.65/factor;field.globalAlpha=1;field.stroke(taps);
 // Text lamps follow the tag bus. During the first pass only the
 // measuring lines carry current.
 if(!boot||boot.labels>=1){
  field.font='bold '+clamp(h/85,9/factor,13/factor)+'px ui-monospace,monospace';
  field.fillStyle='#edfbff';field.strokeStyle='#021627c9';field.lineWidth=3/factor;
  field.textBaseline='middle';field.lineJoin='round';
  for(const [x,y,side,text] of labels){
   if(!coverage(x,y,true)&&coverage(x,y)>.5)continue;
   field.textAlign=side>0?'right':'left';
   field.strokeText(text,x,y);field.fillText(text,x,y);
  }
 }
 field.restore();
 const crown=motion&&projectorCrownPass(boot);
 if(crown)lightProjectorRails(field,optics,frame.aft,factor,crown,Math.min(w,h)*.14);
 const residual=motion&&projectorJoinLight(boot);
 if(residual)lightProjectorJoin(field,optics,frame.aft,factor,rail,residual);
 // Hand off to the slower perimeter check as the two side pulses fade.
 if(motion&&fine>.7&&!crown){
  const age=simTime-(flight.projectorLaunchAt??0),period=projectorStartupSeconds;
  const angle=Math.PI/2+2*Math.PI*(Math.max(0,Math.min(age,period)-2.4)/(period-2.4)+Math.max(0,age-period)/10);
  const pulse=optics.field(projectorScalePoint(frame.aft?-1:1,-angle*150/Math.PI,frame.aft));
  if(pulse){
   const width=Math.min(w,h)*(.42+.14*narrow),crest=field.createRadialGradient(...pulse,0,...pulse,width);
   crest.addColorStop(0,'#c9f7ff');crest.addColorStop(.46,'#8eeaff75');crest.addColorStop(1,'#80dbff00');
   field.save();field.globalCompositeOperation='lighter';field.strokeStyle=crest;
   const power=(.54+.24*narrow)*smoothStep((fine-.7)/.3);
   field.globalAlpha=.24*power;field.lineWidth=6/factor;field.stroke(projectorField.spines);
   field.globalAlpha=power;field.lineWidth=1.6/factor;field.stroke(projectorField.spines);
   field.lineWidth=2/factor;field.stroke(rail);field.stroke(taps);
   if(fine===1){
    field.lineWidth=1.2/factor;
    field.setLineDash([2/factor,12/factor]);field.lineDashOffset=-age*17/factor;
    field.stroke(projectorField.minorPath);
   }
   field.restore();
  }
 }
 drawProjectorNodes(field,projectorField.crossings,factor,boot,motion,coverage);
 // The transmitter steps through latitude addresses. The two falling
 // exposures immediately behind the active winding are residual phosphor.
 if(motion){
  if(boot&&boot.labels>0)projectorReadback(field,w,h,boot,factor);
  const row=Math.floor(simTime*(64+32*integrity))%128;
  const checking=flight.projectorCheckUntil>simTime;
  for(const [lag,power] of [[0,.40],[1,.17],[3,.065]]){
   field.strokeStyle='rgba(186,212,192,'+(power*(checking?1.55:1))+')';
   field.lineWidth=(lag===0?1.2:1)/factor;strokeProjectorArc(field,projectorRasterRow(row-lag),optics);
  }
 }
 field.restore();
 // The emitter has a fine pixel pitch. Cut gaps out of the vector ink
 // itself so empty space on the display stays completely transparent.
 if(!projectorPixelTile){
  projectorPixelTile=document.createElement('canvas');projectorPixelTile.width=4;projectorPixelTile.height=4;
  const dots=projectorPixelTile.getContext('2d');
  dots.fillStyle='rgba(0,0,0,.20)';dots.fillRect(0,3,4,1);
  dots.fillStyle='rgba(0,0,0,.14)';dots.fillRect(3,0,1,3);
 }
 for(const ctx of [g,field]){
  ctx.save();
  if(ctx===field)ctx.scale(width/w,height/h);
  ctx.globalCompositeOperation='destination-out';ctx.fillStyle=ctx.createPattern(projectorPixelTile,'repeat');ctx.fillRect(0,0,w,h);ctx.restore();
 }
 const fault=projectorInterference(),hit=fault?.hit||0;
 if(fault){
  disturbProjectorInk(g,projectorReturns,w,h,optics,factor,fault);
  field.save();field.scale(width/w,height/h);
  disturbProjectorInk(field,projectorField,w,h,optics,factor,fault);
  field.restore();
 }
 g.restore();
 function clip(layer,stencil){
  layer.save();layer.globalCompositeOperation='destination-in';layer.scale(width/w,height/h);
  layer.translate(w/2,h/2);layer.rotate(frame.roll);
  layer.drawImage(stencil,frame.left,frame.top,frame.width,frame.height);layer.restore();
 }
 const fringe=projectorFringe.getContext('2d',{willReadFrequently:!renderer.gl});fringe.clearRect(0,0,width,height);fringe.save();
 fringe.filter='blur(.6px)';
 // Just over half a pixel of outward displacement at the lateral limits.
 fringe.drawImage(projectorLayer,-.65,-.4,width+1.3,height+.8);fringe.restore();
 clip(fringe,mask.edge);clip(g,mask.core);
 g.drawImage(projectorFringe,0,0);
 // Run the grid at test brightness across the glass during warmup.
 // Once locked, leave only the faint steady windings over open space.
 const testLight=boot&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?
  1-smoothStep(clamp((boot.minor-.65)/.35,0,1)):0;
 g.save();
 if(testLight>0){g.globalAlpha=(1-hit*.25)*testLight;g.drawImage(projectorField,0,0)}
 if(testLight<1){
  clip(field,mask.field);g.globalAlpha=(1-hit*.25)*(1-testLight);g.drawImage(projectorField,0,0);
 }
 g.restore();
 // The calibrated scales have their own drive. Keep them legible
 // across the window where we have just attenuated the background net.
 if(!hit||hit<.8)lightProjectorRaces(g,projectorField.races,w,h,factor,boot,motion);
 if(boot&&boot.front<Math.PI)lightProjectorShell(g,projectorLayer,optics,boot);
 // The reflection stays on the rolled cockpit while the wave travels over
 // the shell. Use the same radiance on the return trip, behind the ink.
 if(motion&&boot&&boot.age>0&&boot.minor<1&&(boot.front<Math.PI||boot.minor>0)){
  fringe.clearRect(0,0,width,height);
  fringe.save();fringe.scale(width/w,height/h);
  fringe.translate(w/2,h/2);fringe.rotate(frame.roll);
  fringe.drawImage(mask.metal,frame.left,frame.top,frame.width,frame.height);
  fringe.restore();
  fringe.save();fringe.globalCompositeOperation='destination-in';
  fringe.drawImage(projectorIgnitionRaster.rim,0,0,width,height);
  fringe.restore();
  g.save();g.globalCompositeOperation='destination-over';g.drawImage(projectorFringe,0,0);g.restore();
 }
 // The grid and wires are complete. No further hull stencil can touch
 // either set of captions or the primary sight, in either seat.
 finishProjectorInk(g,frame,width,height,projectorSample.captions?projectorCaptions:null);
}
function finishProjectorInk(g,frame,width,height,captions){
 if(captions){
  g.save();g.globalCompositeOperation='source-over';g.globalAlpha=.96*coreLockSignal();
  g.drawImage(captions,0,0,width,height);g.restore();
 }
 if(frame.hudLayer)compositeFlightInk(g,frame.hudLayer,width,height);
}
const aftSeatLayouts={
 scout:{lamp:[.008,.456],size:.034,sill:.956},fighter:{lamp:[.10,.11],size:.08,sill:.92},
 hauler:{lamp:[.105,.077],size:.08,sill:.926},courier:{lamp:[.053,.134],size:.08,sill:.923}
};
// Both lights repeat the same alarm on opposite sides of the rear glass.
function aftSeatWarning(){
 const nose=flight.direction[2];
 const selected=target();
 const selectedAft=selected&&sensorVisible(selected)&&V.dot(V.sub(pilotSightFix(selected),flight.pos),nose)<0?selected:null;
 let threat=null,closest=2700;
 for(const e of world){
  if(!isHostile(e))continue;
  const delta=V.sub(e.pos,flight.pos),range=V.len(delta);
  if(range>=closest||V.dot(delta,nose)>=0||!sensorVisible(e))continue;
  // Mission contacts can stay marked beyond the receiver, including inside a cloud.
  if(range>environment.sensorRange||range>environmentAt(e.pos).sensorRange||scannerContact(e)&&range>shipContactRange+(e.r||0))continue;
  threat=e;closest=range;
 }
 const contact=threat||selectedAft;
 const hit=flight.lastHit>simTime-1.4?flight.lastHit:null;
 const ack=flight.aftAcknowledgement;
 if(ack&&ack.threat!==threat?.id)ack.threat=null;
 const active=!!threat||hit!==null;
 const acknowledged=active&&(!threat||ack?.threat===threat.id)&&(hit===null||ack?.hit===hit);
 return {contact,threat,hit,active,acknowledged};
}
function acknowledgeAftWarning(){
 if(mode!=='flight'||flight.view!=='cockpit'||!lookingBack())return;
 const {threat,hit,active}=aftSeatWarning();
 if(!active)return;
 flight.aftAcknowledgement={threat:threat?.id,hit};
 const reasons=[];
 if(threat)reasons.push(threat.name+' astern · '+displayDistance(dist(flight.pos,pilotSightFix(threat))));
 if(hit!==null)reasons.push('Impact · shield '+Math.round(100*p.shield/Math.max(1,maxShield()))+'%, hull '+Math.round(100*p.hull/maxHull())+'%');
 notify('Warning acknowledged · '+reasons.join(' / '));
}
// Project the painted sockets into screen axes before fitting the full touch
// target to the viewport. An occluding HUD control takes priority over the lamp.
function aftLampCenters(w,h,frame,lx,ly,size,blocked=[]){
 const {width,height,left,top,roll}=frame,margin=Math.max(22,size*.55);
 const y=top+height*ly,c=Math.cos(roll),s=Math.sin(roll);
 return [lx,1-lx].map((u,i)=>{
  const x=left+width*u,xMin=i?22:-w/2+margin,xMax=i?w/2-margin:-22,yMin=-h/2+margin,yMax=h/2-margin;
  const cx=clamp(x*c-y*s,xMin,xMax),cy=clamp(x*s+y*c,yMin,yMax);
  const clear=(a,b)=>blocked.every(r=>a+22<=r.left||a-22>=r.right||b+22<=r.top||b-22>=r.bottom);
  if(clear(cx,cy))return [cx,cy];
  const xs=[cx],ys=[cy];
  for(const r of blocked){xs.push(r.left-22,r.right+22);ys.push(r.top-22,r.bottom+22)}
  let nearest=null,distance=Infinity;
  for(const a of xs)for(const b of ys){
   if(a<xMin||a>xMax||b<yMin||b>yMax||!clear(a,b))continue;
   const d=(a-cx)**2+(b-cy)**2;
   if(d<distance){distance=d;nearest=[a,b]}
  }
  return nearest;
 });
}
const aftObstaclePanels='.hudtop,.external-instruments,.maneuvers,.gear,.tele,.comms,.police-demand,.obj,.order-plate,#rell-link,#toast';
function clearAftObstacleCache(){
 const cache=ui.aftLayout;if(!cache)return;
 cache.mutations?.disconnect();cache.resize?.disconnect();ui.removeEventListener?.('scroll',cache.invalidate,true);
 delete ui.aftLayout;
}
function aftWarningObstacles(w,h){
 let cache=ui.aftLayout;
 if(!cache){
  cache=ui.aftLayout={dirty:true,nodes:new Set()};
  cache.invalidate=()=>{cache.dirty=true};
  if(typeof MutationObserver!=='undefined'&&typeof ResizeObserver!=='undefined'){
   const changed=records=>{
    for(const record of records){
     const el=record.target.nodeType===3?record.target.parentElement:record.target;
     if(el===ui||el?.closest?.(aftObstaclePanels)){cache.invalidate();return}
    }
   };
   cache.changed=changed;
   cache.mutations=new MutationObserver(changed);
   cache.mutations.observe(ui,{subtree:true,attributes:true,childList:true,characterData:true});
   // Flight notices are siblings of the HUD, outside its observer.
   const toast=document.getElementById?.('toast');
   if(toast)cache.mutations.observe(toast,{subtree:true,attributes:true,childList:true,characterData:true});
   cache.resize=new ResizeObserver(cache.invalidate);
   ui.addEventListener('scroll',cache.invalidate,true);
  }
 }
 // A new radio line or clearance can be posted on this very flight tick.
 if(!cache.dirty&&cache.mutations?.takeRecords)cache.changed(cache.mutations.takeRecords());
 if(cache.mutations&&!cache.dirty&&cache.w===w&&cache.h===h)return cache.boxes;
 // A long station name can widen the target card after the range updates.
 // Resolve queued aliases before measuring its edge for this scan.
 DisplayNames.flush();
 const nodes=new Set(ui.querySelectorAll(':scope > .hudtop button, :scope > .hudtop .hudlocation, :scope > .external-instruments > *, :scope > .maneuvers, :scope > .gear, :scope > .tele, :scope > .comms:not(.hidden), :scope > .police-demand:not([hidden]), :scope > #rell-link:not([hidden]), :scope > .order-plate, :scope > .obj'));
 const notice=document.getElementById?.('toast');
 if(notice?.classList.contains('show'))nodes.add(notice);
 else if(notice){
  // The class comes off at the start of the fade. Keep the clearance
  // until the actual opacity transition finishes or is interrupted.
  const fade=notice.getAnimations?.().find(a=>a.transitionProperty==='opacity');
  if(fade){
   nodes.add(notice);
   if(fade!==cache.fade){
    cache.fade=fade;
    fade.finished.then(cache.invalidate,cache.invalidate);
   }
  }
 }
 const boxes=[];
 for(const e of nodes){
  if(!cache.nodes.has(e))cache.resize?.observe(e);
  if(e.checkVisibility?.({visibilityProperty:true})===false)continue;
  const r=e.getBoundingClientRect();
  if(r.width&&r.height)boxes.push({left:r.left-w/2,right:r.right-w/2,top:r.top-h/2,bottom:r.bottom-h/2});
 }
 for(const e of cache.nodes)if(!nodes.has(e))cache.resize?.unobserve(e);
 Object.assign(cache,{nodes,boxes,w,h,dirty:false});
 return boxes;
}
function aftControlStyle(button,key,value){
 if(button.style[key]!==value)button.style[key]=value;
}
function aftWarningPoints(w,h,frame,boxes,sillBox){
 const layout=aftSeatLayouts[frame.fit.frame],[lx,ly]=layout.lamp;
 return aftLampCenters(w,h,frame,lx,ly,frame.height*layout.size,sillBox?[...boxes,sillBox]:boxes);
}
function updateAftWarningLamps(g,w,h,frame,warning,sillBox){
 if(!warning.active){for(const button of ui.aftLamps||[])if(!button.hidden)button.hidden=true;return}
 if(!ui.aftLamps?.every(b=>b.isConnected)){
  ui.aftLamps=['left','right'].map(side=>{
   const button=document.createElement('button');
   button.type='button';button.className='aft-warning-lamp';
   button.dataset.side=side;button.setAttribute('aria-keyshortcuts','[');
   button.addEventListener('click',acknowledgeAftWarning);
   // A focused switch uses native Enter/Space. Space elsewhere still steers.
   button.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter')e.stopPropagation()});
   ui.appendChild(button);return button;
  });
 }
 const size=frame.height*aftSeatLayouts[frame.fit.frame].size;
 const points=frame.lampPoints??aftWarningPoints(w,h,frame,aftWarningObstacles(w,h),sillBox);
 g.save();g.translate(w/2,h/2);g.globalCompositeOperation='screen';
 g.globalAlpha=warning.acknowledged ? .34 : .38+.55*(.5+.5*Math.cos(simTime*6));
 const reasons=[];
 if(warning.threat)reasons.push('Aft threat · '+warning.threat.name);
 if(warning.hit!==null)reasons.push('Recent impact');
 const title=reasons.join(' / ');
 for(const [i,point] of points.entries()){
  const button=ui.aftLamps[i];if(button.hidden!==!point)button.hidden=!point;
  if(!point)continue;
  const [cx,cy]=point;
  aftControlStyle(button,'left',(w/2+cx)+'px');aftControlStyle(button,'top',(h/2+cy)+'px');
  if(button.title!==title){button.title=title;button.setAttribute('aria-label','Acknowledge '+title+' ('+button.dataset.side+' lamp)')}
  if(button.acknowledged!==warning.acknowledged){
   button.acknowledged=warning.acknowledged;button.setAttribute('aria-pressed',String(button.acknowledged));
  }
  g.drawImage(Art.glow('#ff854a'),cx-size/2,cy-size/2,size,size);
 }
 g.restore();
}
// Restore the instrument cards and set the mobile sill before either
// layer of the projector measures them, even on the first frame after V.
function prepareAftSeat(w,h,frame){
 leaveDeck();
 const {fit,width,height,left,top,roll}=frame;
 const y=aftSeatLayouts[fit.frame].sill;
 const x=w/2+(left+width*.5)*Math.cos(roll)-(top+height*y)*Math.sin(roll);
 const py=h/2+(left+width*.5)*Math.sin(roll)+(top+height*y)*Math.cos(roll);
 const sill=Math.round(h-py+26);
 if(ui.aftSill!==sill){ui.aftLayout?.invalidate();ui.aftSill=sill;ui.setAttribute('data-aft','');ui.style.setProperty('--aft-sill',sill+'px')}
 // The painted sill and both touch targets turn with the seat. Reserve
 // the whole strip even when the warning divides it into ACK and FWD.
 const scale=clamp(height/720,1.1,1.45),sillWidth=134*scale;
 const c=Math.abs(Math.cos(roll)),s=Math.abs(Math.sin(roll)),dx=sillWidth*c/2+22*s,dy=sillWidth*s/2+22*c;
 const box={left:x-w/2-dx,right:x-w/2+dx,top:py-h/2-dy,bottom:py-h/2+dy};
 frame.sill={x,py,scale,sillWidth,box};
}
function aftProjectorObstacles(w,h,frame){
 const boxes=aftWarningObstacles(w,h),cache=ui.aftLayout;
 const moving=[frame.sill.box];
 frame.warning=aftSeatWarning();
 if(frame.warning.active){
  frame.lampPoints=aftWarningPoints(w,h,frame,boxes,frame.sill.box);
  for(const point of frame.lampPoints)if(point){
   const [x,y]=point;moving.push({left:x-22,right:x+22,top:y-22,bottom:y+22});
  }
 }
 // Preserve the scan cache while a switch stays within the same pixel.
 // Round outward so each region includes the full clickable area.
 const reserved=moving.map(b=>({left:Math.floor(b.left),right:Math.ceil(b.right),top:Math.floor(b.top),bottom:Math.ceil(b.bottom)}));
 const last=cache.reserved;
 if(cache.cards===boxes&&last.length===reserved.length&&reserved.every((b,i)=>
  b.left===last[i].left&&b.right===last[i].right&&b.top===last[i].top&&b.bottom===last[i].bottom))return cache.obstacles;
 cache.cards=boxes;cache.reserved=reserved;
 return cache.obstacles=boxes.concat(reserved);
}
function paintAftSeat(w,h,frame){
 const {fit,im,width,height,left,top,roll,sill:{x,py,scale,sillWidth,box}}=frame,g=pen;
 g.save();g.translate(w/2,h/2);g.rotate(roll);g.drawImage(im,left,top,width,height);g.restore();
 const warning=frame.warning??aftSeatWarning(),{contact,threat:risk}=warning;
 g.save();g.translate(x,py);g.rotate(roll);g.scale(scale,scale);
 g.fillStyle='#101a1de6';g.fillRect(-67,-11,134,21);
 g.fillStyle=warning.active?'#ff996e':fit.accent;g.fillRect(-63,-6,2,12);
 deckText(g,warning.active&&!warning.acknowledged?'AFT  /  [  ACKNOWLEDGE':'AFT  /  '+ship().name.toUpperCase(),-55,-1,8,'#c2d6d1','left',112);
 let state=pilotSpeedReading()+' m/s  ·  NO LOCK';
 if(contact)state=(risk?'THREAT  ':'CONTACT  ')+displayDistance(dist(flight.pos,pilotSightFix(contact)));
 if(sternMonitor()&&!warning.active){
  const pad=flight.sequence.berthRoute.frame.inside;
  state='PAD  '+Math.round(dist(flight.pos,pad))+' m  ·  '+Math.round(V.len(flight.vel))+' m/s';
 }
 if(warning.hit!==null&&!risk)state='IMPACT';
 if(warning.acknowledged)state='ACK · '+state;
 deckText(g,state,-55,7,7,warning.active?'#ffab7b':'#8ea9a4','left',83);
 deckText(g,'↶ FWD',60,7,7,'#bad6ca','right',29);g.restore();
 let button=ui.aftReturn;
 if(!button?.isConnected){
  button=document.createElement('button');button.type='button';button.className='aft-return';
  button.setAttribute('aria-label','Face forward');button.title='Face forward';
  button.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter')e.stopPropagation()});
  button.addEventListener('click',()=>{
   if(sternMonitor())flight.sequence.forwardSeat=true;
   flight.rearLook=false;keys.delete('KeyV');setConsolePage('close');
  });
  ui.appendChild(button);ui.aftReturn=button;
 }
 // During a warning the illuminated text and FWD are separate controls.
 // Both follow the same bank pivot as their painted legends.
 const forwardWidth=warning.active?44:sillWidth;
 const forwardOffset=(sillWidth-forwardWidth)/2;
 aftControlStyle(button,'left',(x+forwardOffset*Math.cos(roll))+'px');aftControlStyle(button,'top',(py+forwardOffset*Math.sin(roll))+'px');
 aftControlStyle(button,'width',forwardWidth+'px');
 let ack=ui.aftAck;
 if(warning.active){
  if(!ack?.isConnected){
   ack=document.createElement('button');ack.type='button';ack.className='aft-return aft-ack';
   ack.setAttribute('aria-label','Acknowledge aft warning');ack.title='Acknowledge aft warning · [';ack.setAttribute('aria-keyshortcuts','[');
   ack.addEventListener('click',acknowledgeAftWarning);
   ack.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter')e.stopPropagation()});
   ui.appendChild(ack);ui.aftAck=ack;
  }
  if(ack.hidden)ack.hidden=false;
  if(ack.acknowledged!==warning.acknowledged){ack.acknowledged=warning.acknowledged;ack.setAttribute('aria-pressed',String(warning.acknowledged))}
  aftControlStyle(ack,'left',(x-forwardWidth/2*Math.cos(roll))+'px');aftControlStyle(ack,'top',(py-forwardWidth/2*Math.sin(roll))+'px');
  aftControlStyle(ack,'width',(sillWidth-forwardWidth)+'px');aftControlStyle(ack,'transform','translate(-50%,-50%) rotate('+roll+'rad)');
 }else if(ack&&!ack.hidden)ack.hidden=true;
 aftControlStyle(button,'transform','translate(-50%,-50%) rotate('+roll+'rad)');
 updateAftWarningLamps(g,w,h,frame,warning,box);
 drawCockpitProjector(w,h,frame);thinRearProjection();

}
function paintPilot(w,h,frame){
 if(!frame?.aft&&ui.aftReturn){
  clearAftObstacleCache();
  for(const lamp of ui.aftLamps||[])lamp.remove();
  delete ui.aftLamps;ui.aftAck?.remove();delete ui.aftAck;ui.aftReturn.remove();delete ui.aftReturn;delete ui.aftSill;ui.removeAttribute?.('data-aft');
 }
 if(!frame){if(projectorLayer)projectorLayer.hidden=true;leaveDeck();return}
 if(frame.aft){paintAftSeat(w,h,frame);return}
 const {fit,im,width,height,left,top,roll}=frame,g=pen;
 const seat=()=>{g.translate(w/2,h/2);g.rotate(roll);g.translate(left,top);g.scale(width,height)};
 g.save();seat();g.drawImage(coatedCanopy(im,fit),0,0,1,1);
 const maneuvers=fit.frame==='courier'?courierManeuverReadings():null;
 const auxiliary=frame.auxiliary??auxiliaryLayout(w,h,fit);
 cockpitHardware(g,fit,w<h,im,width,height,maneuvers,auxiliary);g.restore();
 drawDeckDisplays(fit,w,h,width,height,left,top,roll,maneuvers,auxiliary);
 drawCockpitProjector(w,h,frame,w<h?'portrait':auxiliary);
}
