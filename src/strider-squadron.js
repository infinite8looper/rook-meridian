'use strict';

// The system survey uses the opposite nose and starboard axes to the flight meshes.
const striderYaw=Math.atan2(-.99797,-.0632);
const striderSlots=[[0,0,0],[-100,0,-300],[100,0,-300],[55,50,-188],[-55,50,-189],[110,60,-225],[-110,60,-225]];
const striderPilots=['Tern','Plover','Kite'];
const striderSeconds={muster:4.64,wardOpen:4.4,wardReply:1.84,confirm:9.28,crossBorder:5.76,wardAlarm:3.68,callBack:3.36,wardClose:4.16,privateChannel:4.64,recall:8.48,query:3.68,yard:8.24,mayday:5.84,rescue:9.04,guardLost:8,divert:9.6,status:6.64,ice:5.6,impact:5.12,rally:4.08};

function beginStriderFlight(){
 const s=sunwardFlight();
 if(s.squadron||!p.copperSurvey)return;
 // An old save at the canteen may already have built the former, nearby formation.
 world=world.filter(e=>!e.returnRole&&!e.returnToCanteen);
 Object.assign(s,{phase:'assembly',poses:{},air:null,calls:['muster'],wait:0,age:0,squadron:{leg:0,stationAssault:true}});
}
function buildStriderSquadron(){
 if(!p.port&&step()?.kind==='cruiserRun'){
  buildStationGuard();
  const fleet=sunwardFlight().squadron;
  if(fleet?.stationAssault){
   defenseStation().reachDamage=1-defenseState().hull/1200;
   fleet.launchAssault??=paleApproachSnapshot();
  }
 }
 const muster=passagePoint(5924,0,48057),basis=V.basis(striderYaw,0);
 for(let i=0;i<6;i++){
  const pos=mountToWorld(striderSlots[i],muster,basis,1);
  if(i<3)returnActor('cruiser'+i,'CNS '+cruiserNames[i],35,pos,i===0?greyfinHull:1250,{capital:true,returnCruiser:i+1,vesselClass:'Concord cruiser',scale:18,r:43,gunIndex:reliefGunIndex(),yaw:striderYaw,passSlot:i+1});
  else returnActor('screen'+(i-3),'Greyfin escort · '+striderPilots[i-3],6,pos,180,{fleetScreen:true,vesselClass:'Naval patrol fighter',yaw:striderYaw,passSlot:i-3});
 }
 const lead=returnShip('cruiser0'),fleet=sunwardFlight().squadron;
 // Leg 2 used to mean the flagship had stopped at the other map's lab.
 // Reissue only that obsolete final order; keep its actual helm and hull.
 if(lead&&fleet?.leg===2&&partialPaleChart()&&!p.mission.defense?.flagOnScene&&nearerOldPalePosition(lead.pos,paleStationPoint(-8908,0,48340))){
  fleet.leg=1;
  if(dist(flight.pos,defenseStation().pos)<=5000)fleet.pilotAhead=true;
 }
 return lead;
}
// Arriving at the lab early starts the battle, but Strider still has to
// receive the distress call in person. Keep his waypoint until his wing
// actually returns, even if Rook has already cleared the first wave.
function earlyGreyfinMeeting(s=p?.mission?.sunwardFlight){
 if(!s?.squadron?.stationAssault||step()?.kind!=='stationDefense')return false;
 if(s.phase==='assembly'||s.phase==='recall')return true;
 const d=p.mission.defense;
 return s.phase==='relief'&&!!d?.marks?.player&&!d.flagOnScene&&!s.squadron.pilotAhead&&dist(flight.pos,defenseStation().pos)>3000;
}
function rememberStriderHelm(s){
 if(!s.squadron||!flight.striderHelm||p.port||mode!=='flight'||step()?.kind!=='cruiserRun'&&!earlyGreyfinMeeting(s))return;
 const e=getE(flight.auto),name=e?.returnRole||(e===defenseStation()?'station':null);
 s.squadron.helm=name?{name,mode:flight.autoMode}:null;
}
function resumeStriderHelm(s){
 flight.striderHelm=true;
 const helm=s.squadron.helm;
 if(helm){const e=helm.name==='station'?defenseStation():returnShip(helm.name);if(e)maneuver(helm.mode,e)}
}
// The formation slot puts the flagship below the cockpit sill. Stay on
// the helm for manual approaches and cut back as soon as control calls.
function greyfinCameraActive(){
 const s=p?.mission?.sunwardFlight;
 if(!s?.squadron||s.phase!=='recall'||s.squadron.skipRecall||step()?.kind!=='cruiserRun'&&!earlyGreyfinMeeting(s))return false;
 if(!['recall','query','yard'].includes(s.air)||flight.autoMode!=='formation')return false;
 const lead=getE(flight.auto);
 return lead?.returnRole==='cruiser0'&&!lead.dead&&dist(flight.pos,lead.pos)<1000;
}
function greyfinCamera(){
 const s=sunwardFlight(),lead=returnShip('cruiser0'),basis=V.basis(lead.yaw,lead.pitch,lead.roll);
 const fromHull=offset=>mountToWorld(offset,lead.pos,basis,1);
 const duration=key=>striderSeconds[key]+.3;
 if(s.air==='recall'){
  const t=smoothStep(clamp(1-s.wait/duration('recall'),0,1));
  // Track aft along the gun deck. The 43 m lock sphere is much taller
  // than the hull. Compose for the actual mast, bow and keel instead,
  // keeping the brass lock above the subtitle and both ends in frame.
  const aspect=renderer.canvas.clientWidth/renderer.canvas.clientHeight||16/9;
  const lens=2*Math.atan(Math.tan(.395)*Math.max(1,16/9/aspect));
  return {...lookAt(fromHull([48+14*t,15,54-24*t]),fromHull([0,1.2,4.8]),lens,basis[1]),greyfin:true};
 }
 const remaining=s.wait+(s.air==='query'?duration('yard'):0);
 const t=smoothStep(clamp(1-remaining/(duration('query')+duration('yard')),0,1));
 const ships=[lead,returnShip('cruiser1'),returnShip('cruiser2')].filter(Boolean);
 return {...frameFlightGroup(lookAt(fromHull([-315+90*t,150,195+52*t]),fromHull([0,0,-143]),.87,basis[1]),ships),greyfin:true};
}
function greyfinRelayLight(linear){
 // Both private-channel cameras use the same exposure. Lock the key
 // to the muster bearing so it never follows the moving camera.
 const axes=V.basis(striderYaw,0);
 const ray=(dir,rgb)=>({axis:V.unit(mountToWorld(dir,[0,0,0],axes,1)),rgb});
 const lamps={ambient:[.065,.082,.122],rays:[
  ray([.19,.77,.61],[1.96,1.22,.68]),
  ray([.81,.26,-.55],[.17,.21,.30])
 ]};
 if(!linear){
  lamps.ambient=lamps.ambient.map(Math.sqrt);
  for(const r of lamps.rays)r.rgb=r.rgb.map(v=>Math.sqrt(v)*.74);
 }
 return {sample:()=>lamps};
}
function striderResponse(s){
 const calls=s.lost.some(role=>role.startsWith('cruiser'))?[]:['status'];
 calls.push(defenseState().lost.includes('guard')?'guardLost':'rescue','rally');return calls;
}
function paleApproachSnapshot(){
 saveDefense();
 const {ships,lost,hull}=defenseState();
 return JSON.parse(JSON.stringify({ships,lost,hull}));
}
function retryStriderFlight(){
 const s=sunwardFlight(),fleet=s.squadron,diverted=!!fleet.diversionPilot;
 const assault=diverted?fleet.diversionAssault:fleet.launchAssault;
 const ids=new Set(world.filter(e=>e.returnRole||assault&&e.defenseRole).map(e=>e.id));
 if(assault)Object.assign(defenseState(),JSON.parse(JSON.stringify(assault)));
 world=world.filter(e=>!ids.has(e.id));bolts=bolts.filter(b=>!ids.has(b.source)&&!ids.has(b.victim));
 s.poses=diverted?JSON.parse(JSON.stringify(fleet.diversionShips)):{};
 s.lost=diverted?fleet.diversionLoss.slice():s.lost.filter(role=>role.startsWith('pilot'));
 Object.assign(fleet,{leg:0,ward:diverted,ice:false,pilotAhead:false,helm:null});
 Object.assign(s,{phase:diverted?'relief':'assembly',air:null,wait:0,calls:diverted?striderResponse(s):['muster']});
 AudioDeck.stopVoice();radio=null;restoreShortcutPilot(fleet.diversionPilot||fleet.launchPilot);enterFlight();flight.striderHelm=true;
 buildStage(false);save();notify(diverted?'Distress call checkpoint restored':'Cruiser rendezvous checkpoint restored');
}
function striderIceCall(s,lead){
 if(!s.squadron.ice&&lead&&dist(lead.pos,paleStationPoint(-4644,0,47394))<=1500){
  s.squadron.ice=true;s.calls.push('ice','impact');save();
 }
}
function updateStriderDispatch(s,lead,dt){
 const fleet=s.squadron;
 shortcutRadio(s,dt);
 if(!fleet.stationAssault&&(s.air==='mayday'||s.phase==='relief'))defenseStation().reachDamage=.25;
 const speaking=s.air||s.calls.length,range=dist(flight.pos,lead.pos);
 if(s.phase==='assembly'&&!speaking){
  if(!fleet.ward&&range<=10000){
   fleet.ward=true;s.calls.push('wardOpen','wardReply','confirm','crossBorder','wardAlarm','callBack','wardClose');
  }else if(fleet.ward&&range<=1000){
   s.phase='recall';s.calls.push('privateChannel','recall','query','yard','mayday','divert');
  }else return;
  shortcutRadio(s,0);save();
 }else if(s.phase==='recall'&&!speaking){
  s.phase='relief';s.calls.push(...striderResponse(s));
  rememberReturnShips();fleet.diversionPilot=shortcutCheckpoint();fleet.diversionShips=JSON.parse(JSON.stringify(s.poses));fleet.diversionLoss=s.lost.slice();
  if(fleet.stationAssault)fleet.diversionAssault=paleApproachSnapshot();
  shortcutRadio(s,0);save();
 }else if(s.phase==='relief'){
  striderIceCall(s,lead);
  if(dist(flight.pos,defenseStation().pos)<=5000)fleet.pilotAhead=true;
 }
}
function updateStriderSquadron(s,dt){
 const fleet=s.squadron,lead=returnShip('cruiser0');if(!lead)return;
 const port=defenseStation(),early=fleet.stationAssault&&dist(flight.pos,port.pos)<=3000;
 if(!early&&(s.phase!=='relief'||Math.min(dist(flight.pos,port.pos),dist(lead.pos,port.pos))>3000)){
  updateStriderDispatch(s,lead,dt);return;
 }
 rememberReturnShips();const helm=fleet.helm;
 progressStage();
 if(helm?.mode==='formation'){
  const ship=returnShip(helm.name),selected=focusId;
  if(ship){maneuver('formation',ship);focusId=selected}
 }
}
function moveStriderShip(e,dt){
 const s=sunwardFlight(),fleet=s.squadron,lead=returnShip('cruiser0');
 if(!lead)return true;
 if(e===lead){
  if(s.phase!=='relief'||fleet.leg===2){e.vel=[0,0,0];e.cruise=false;return true}
  const point=fleet.leg===0?paleStationPoint(-4644,0,47394):paleStationPoint(-8908,0,48340);
  const gap=dist(flight.pos,e.pos);
  // The column waits for a straggler. A pilot who reaches the lab first releases it.
  if(!fleet.pilotAhead&&gap>1400){e.vel=[0,0,0];e.cruise=false;return true}
  const speed=fleet.pilotAhead||gap<=600?300:clamp(300*(1400-gap)/800,45,300);
  if(steerPatrol(e,point,speed,dt))fleet.leg++;
  e.cruise=V.len(e.vel)>170;return true;
 }
 if(e.returnRole==='kade'&&s.phase==='assembly'){followWingSlot(e,dt,[42,14,65]);return true}
 const i=e.returnRole==='kade'?6:e.returnCruiser?e.returnCruiser-1:3+e.passSlot;
 followWingSlot(e,dt,striderSlots[i],lead);e.cruise=lead.cruise;return true;
}

function reliefStanding(){
 p.reputationEvents??=[];
 const ratings={'Liberty Navy':91,'Liberty Security Force':95,'Liberty Police, Inc.':75};
 for(const [faction,rating] of Object.entries(ratings)){
  const amount=rating-factionStanding(faction);p.rep[faction]=rating;
  if(amount)p.reputationEvents.unshift({faction,amount,reason:'Pale Reach relief commendation'});
 }
 p.reputationEvents.length=Math.min(20,p.reputationEvents.length);
}
function repairFormation(e,role,lead,dt,order){
 if(role==='guard'||!lead){e.vel=[0,0,0];return}
 e.cruise=false;
 if(e===lead){
  const berth=paleStationPoint(-10125,0,48685),radius=order?500:0,remaining=dist(e.pos,berth)-radius;
  if(order&&(order.arrived||remaining<0)){order.arrived=true;e.vel=[0,0,0];return}
  if(dt<=0)return;
  const speed=clamp(remaining*.45,4,80);
  steerPatrol(e,berth,order?Math.min(speed,(remaining+.001)/dt):speed,dt);
  if(order&&dist(e.pos,berth)<radius){order.arrived=true;e.vel=[0,0,0]}
  return;
 }
 // Only the two surviving, named cruiser pilots receive new formation seats.
 // Already-issued watches without this order retain their original assignments.
 const slot=order?order.members.indexOf(role):e.returnCruiser?e.returnCruiser-1:3+e.passSlot;
 if(slot>=0){followWingSlot(e,dt,striderSlots[slot],lead);return}
 const decay=Math.exp(-3*dt);
 e.pos=V.add(e.pos,V.mul(e.vel,(1-decay)/3));e.vel=V.mul(e.vel,decay);
}
function releaseRepairShips(d){
 const port=defenseStation();p.paleRepairs={hull:d.hull,ships:[],repairOrder:d.repairOrder,torpedoes:d.torpedoes};flight.paleRepairsLoaded=true;
 for(const e of world)if(!e.dead&&e.torpedoSerial){e.mission=false;e.paleRepairTorpedo=true}
 for(const e of world.filter(o=>!o.dead&&(o.returnRole||o.defenseRole==='guard'))){
  e.paleRepairRole=e.returnRole||e.defenseRole;e.mission=false;delete e.returnRole;delete e.defenseRole;
  if(e.paleRepairRole==='kade')e.routeDestination=port.id;
 }
 rememberRepairShips();
}
function rememberRepairShips(){
 const scene=p?.paleRepairs;if(!scene||p.system!=='California'||!flight.paleRepairsLoaded)return;
 rememberDefenseTorpedoes(scene);
 scene.ships=world.filter(e=>e.paleRepairRole&&!e.dead).map(e=>{
  const {paleRepairRole,name,model,r,scale,capital,returnCruiser,passSlot,fleetScreen,faction,vesselClass,maxHealth,shield,gunIndex}=e;
  return {paleRepairRole,...(e.burnEpoch!==undefined?{burn:savedPaleGuardBurn(e)}:{}),name,model,r,scale,capital,returnCruiser,passSlot,fleetScreen,faction,vesselClass,maxHealth,shield,gunIndex,...escortShipPose(e),berth:escortPortVisit(e)};
 });
 const port=defenseStation();
 scene.dock=!p.port&&(flight.portRequest?.port===port.id||flight.auto===port.id&&flight.autoMode==='dock'||flight.sequence?.port===port&&flight.sequence.kind==='dock');
}
function restoreRepairShips(){
 const scene=p.paleRepairs;if(!scene||p.system!=='California'||flight.paleRepairsLoaded)return;
 const port=defenseStation();port.reachDamage=clamp(1-scene.hull/1200,0,1);
 for(const {berth,...pose} of scene.ships){
  const e=add('traffic',pose.name,pose.pos.slice(),{...pose,pos:pose.pos.slice(),vel:pose.vel.slice()});
  if(e.paleRepairRole==='kade')e.routeDestination=port.id;
  if(e.paleRepairRole==='guard')ignitePaleGuard(e,pose.burn,5);
  if(berth)e.npcPort={...berth,port:port.id,ticket:++portQueueTicket};
 }
 restoreDefenseTorpedoes(scene,true);flight.paleRepairsLoaded=true;
}
function moveRepairTraffic(e,dt){
 const port=defenseStation();
 if(e.paleRepairRole==='kade'){
  if(e.docked)return;
  if(e.npcPort){updateNpcPort(e,dt);return}
  const outer=berthBodyRadius(port)+125,gap=dist(e.pos,port.pos);
  if(gap>outer+1){
   const approach=V.add(port.pos,V.mul(V.sub(e.pos,port.pos),outer/gap));
   steerPatrol(e,approach,116,dt);return;
  }
  queueNpcBerth(e,port,true);return;
 }
 const leader=world.find(o=>o.paleRepairRole==='cruiser0'&&!o.dead);
 repairFormation(e,e.paleRepairRole,leader,dt,p.paleRepairs?.repairOrder);
}

// Freeze the watch at handover. Repair traffic can leave the scene while
// Rook is on a job, and the next chapter retires the live anchorage.
function recordPaleWatch(m,balance,deduction){
 const missing=[...m.sunwardFlight.lost,...m.defense.lost];
 const hulls={};
 for(const role of ['cruiser0','cruiser1','cruiser2','guard','screen0','screen1','screen2','kade']){
  const ship=p.paleRepairs.ships.find(e=>e.paleRepairRole===role);
  if(missing.includes(role))hulls[role]=0;
  else if(ship?.maxHealth&&ship.health>0)hulls[role]=clamp(Math.round(100*ship.health/ship.maxHealth),1,100);
 }
 p.paleWatch={hulls,balance,deduction};
}
function atPaleWatch(){
 return p.chapter===3&&p.system==='California'&&p.port==='Willard Research Station'&&!!p.paleWatch;
}
function greyfinFreightReceipt(){
 if(!p.paleWatch||!p.greyfinRecord)return '';
 const record=p.greyfinRecord;
 const text=record==='lastScan'?'Alder collected the signed reading for Iona’s sister. The clerk crossed out “cargo short” and wrote “Larch lost on passage”.':
  record==='scan'?'The clerk stapled my scan over the entry for optical chips. Iona has the correction under her license.':
  record==='alder'?'Alder asked for one line from her statement in the yard notice. “She could tell by the sound when a crate was one short.”':
  record==='iona'?'On the watch sheet someone has crossed out “deckhand” and copied the words from my report. Captain Iona, master of the Larch.':'';
 return text?'<p><b>Greyfin · Freight addendum</b> '+text+
  (p.greyfinTrace?.signed?' Strider’s signed clock strip is pinned to the back.':'')+'</p>':'';
}
function paleWatchRows(){
 const {hulls,balance,deduction}=p.paleWatch;
 const names={cruiser0:'Greyfin',cruiser1:'Downriver',cruiser2:'Mercer',guard:'Undaunted',
  screen0:striderPilots[0],screen1:striderPilots[1],screen2:striderPilots[2],kade:'Nami Kade'};
 const rows=Object.entries(names).filter(([role])=>Number.isFinite(hulls[role])).map(([role,name])=>{
  const hull=hulls[role];
  return '<div><span>'+name+'</span>'+(hull?'<b>'+num(hull)+'%</b>':'<strong>Search open</strong>')+'</div>';
 });
 return '<div class="pale-roll">'+rows.join('')+'</div>'+greyfinFreightReceipt()+paleInfirmaryNote()+'<p>Balance paid · '+num(balance)+' cr'+
  (deduction?' &nbsp; / &nbsp; Rescue fund · '+num(deduction)+' cr':'')+'</p>';
}
function paleWatchNote(){
 const named=p.paleWatch.copy==='control';
 if(named)return p.striderReply==='duty'?
  'Control stamped my license number under Strider’s order. He said his name would stay on it. I put mine there too.':
  'Control put my name and the civilian frequency on the same line. Strider knew the number. Now the watch office does too.';
 if(!p.passageArrival)return 'The freight office sent the register out under a cargo number. My name stayed off the file.';
 if(p.passageArrival==='leader')return 'Alder put the carbon in a fresh envelope. The one in her pocket already had Iona’s sister’s address on it.';
 return p.passageStatement==='listen'?
  'Iona signed the carbon “Captain”. I could hear Alder calling her that on the bridge recording. This time she wrote it herself.':
  'Iona slid the carbon under her license. There’s a hole where her thumb went through the first receipt. She held this one by the edges.';
}
function paleWatchDesk(){
 const copy=p.paleWatch.copy,captain=!p.passageArrival?'the freight clerk':p.passageArrival==='leader'?'Alder':'Iona';
 return '<article class="section pale-watch"><span class="eyebrow">Pale Reach / Rescue office</span><h2>End of watch</h2>'+
  '<p>Hull at handover. An unanswered call stays on the board until a cutter brings back a name.</p>'+paleWatchRows()+
  (copy?'<aside class="timing-strip">'+paleWatchNote()+'</aside>':
   '<p>The clerk lifts a sheet of carbon paper. There’s one spare copy of the register. Control can certify it against my license, or '+captain+' can take it out with the freight and leave my name off the file.</p>'+
   '<div class="actions">'+button('Sign for a certified copy','palecopy:control')+button('Send the carbon with '+captain,'palecopy:yard')+'</div>')+
  '<div class="actions">'+button('Repair & resupply','service','smallBtn')+button('Concourse','dock:concourse','smallBtn')+'</div></article>';
}
function keepPaleCopy(key){
 if(!atPaleWatch()||lastPortTab!=='paleWatch'||p.paleWatch.copy||!['control','yard'].includes(key))return;
 p.paleWatch.copy=key;
 log('Pale Reach · '+(key==='control'?'I signed the watch register.':'The yard has the carbon copy.'));
 save();stationPage('paleWatch');
}
function paleInfirmaryNote(){
 if(!p.paleWatch?.rescue)return '';
 if(p.paleWatch.transfer)return '<p>Suit 16 · The local medics took the survivor off my hands. I never learned the name under the tape.</p>';
 const ferry=p.paleWatch.ferry,letter=archivedOltLetter();
 const family=oltLines['Mina Olt'].phone;
 return '<p>Infirmary · Jori Olt, recovered from '+esc(p.paleWatch.rescue)+' in suit 16. His sister Agnes took the first watch.</p>'+
  '<p>Agnes · “'+esc(family)+'”</p>'+(prefs.voice?button('Listen to Agnes’s call','olt:phone','smallBtn'):'')+
  (ferry?'<p>'+esc(ferry.ship)+' · '+esc(ferry.line)+'</p>':'')+
  (letter?'<details><summary>Jori Olt · Three taps, then wait</summary><p>'+esc(letter.join(' '))+'</p>'+
   (prefs.voice?button('Listen to Jori’s message','olt:mail','smallBtn'):'')+'</details>':'');
}
function paleWatchLog(){
 if(!p.paleWatch?.copy)return (greyfinFreightReceipt()?'<details class="section"><summary>Pale Reach · Freight</summary>'+greyfinFreightReceipt()+'</details>':'')+
  (p.paleWatch?.rescue?'<details class="section"><summary>Pale Reach · Suit 16</summary>'+paleInfirmaryNote()+'</details>':'');
 return '<details class="section"><summary>Pale Reach · Relief register</summary><p>'+paleWatchNote()+'</p>'+paleWatchRows()+'</details>';
}
function paleWatchEvidence(){
 const copy=p.paleWatch?.copy;
 if(!copy)return '';
 const note=copy==='control'?'I lay my certified copy beside the casualty roll. Control stamped Greyfin back into service five years after Records buried her.':
  'The freight copy is already out of the station. Even if Records changes every name on this sheet, the yard can put Greyfin at Pale Reach.';
 return '<aside class="timing-strip">'+note+'</aside>';
}
