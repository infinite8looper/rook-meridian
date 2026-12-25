'use strict';

const homewardRadio={
  ident:['Ward','I’ve sent you the Meridian gate fix, Rook. I’ll fly off your port quarter. Slate has the field.'],
  current:['Elias Rook','At Haven we had to declare anything that could hold a charge. Nobody ever asked me to meter a crate of stone. Who knew these pieces were live?'],
  ban:['Ward','The Navy knew enough to double the watch. A clerk at Hearth is drafting an order to take every piece off the market. My sister’s shop still has three on the shelf.'],
  name:['Kade','Soren, I have the cargo receipt on my desk. You can tell me who signed it when we land. I can keep the freight crews out of that room.'],
  condition:['Ward','He asked for that before he let the ship go. Give him his own copy of the statement. He’s seen enough freight change hands without a receipt.'],
  challenge:['Lane control','Vigilant to the pair coming off the Red Mesa gate. I read three life signs on two hulls. Identify yourselves.'],
  cleared:['Lane control','Gamma Six, your custody beacon checks out. The Juniper lane is clear. Vigilant will hold this side of the gate.'],
  lane:['Ward','There’s the first Juniper ring. I’m putting it on your flight display. Keep the pod beside the pressure bulkhead until the medic takes it.']
};

const transferReports=['relieve','copy','aboard','ident'];
const relicConversation=['crate','cargo','expedition','father','current','ban'];
const custodyCheck=['check','pressure','witness','name','warning','condition'];
const vigilantReturn=['challenge','declare','cleared','lane'];

function homeboundState(){return p?.mission?.transport?.homebound}
function startHomebound(){
 const s=custodyState();
 s.homebound={time:0,spoken:[],contacts:[]};
}
function homeboundWing(){return world.find(e=>e.caseWing&&!e.dead)}
function homeboundTarget(){
 const h=homeboundState();
 if(!h)return null;
 if(step()?.custodyCrossing)return h.marked||h.docking?laneRoutePort('gate:New York'):homeboundWing();
 if(step()?.kind==='custody'&&custodyState().phase==='inbound'&&!h.laneMarked)return homeboundWing();
 return null;
}
function markReturnTarget(e){
 if(!e)return;
 const previous=objectiveId;objectiveId=e.id;
 if(!target()||focusId===previous||target()?.caseWing)focusId=e.id;
}
function homewardTake(key){return homewardRadio[key]||ashbyPodRadio[key]||custodyRadio[key]}
// Once Kade moves the berth to Slate Reach, her order to land at Hearth is void.
function homewardCallDue(h,key){return !h?.spoken.includes(key)&&!(key==='warning'&&h?.spoken.includes('divert'))}
function playHomewardCall(h,key){
 const [speaker,line]=homewardTake(key);
 say(line,speaker,2);
 if(radio?.line===line){h.onAir=key;radio.homeward=key}
}
// The pilot can arrive at Juniper mid-sentence. The inbound scheduler stops
// there, but the channel can keep playing while the patrol assembles.
function finishHomewardCall(){
 const h=homeboundState(),key=radio?.homeward;
 if(!key||radio.time>0||h?.onAir!==key)return;
 h.spoken.push(key);delete h.onAir;
 if(key==='aboard'){
  h.marked=true;
  if(step()?.custodyCrossing)markReturnTarget(laneRoutePort('gate:New York'));
 }
 if(key==='lane'){h.laneMarked=true;markReturnTarget(custodyLane(0,custodyState().leg)||custodyFort())}
 // Keep the flight snapshot intact. Only the listening history advances.
 const prior=p.mission.juniperCheckpoint?.mission?.transport?.homebound;
 if(prior?.onAir===key){prior.spoken.push(key);delete prior.onAir}
 save();
}
function updateHomewardRadio(dt){
 const h=homeboundState();h.time+=dt;
 const returning=step()?.custodyCrossing,ward=homeboundWing();
 if(returning){
  const gate=laneRoutePort('gate:New York'),range=dist(flight.pos,gate.pos);
  if(!h.checkIn&&range<=15000){
   h.checkIn=true;if(ward)ward.health=Math.max(ward.health,ward.maxHealth*.75);
   notify('Meridian approach · Kade is calling on the custody channel');save();
  }
  if(!h.docking&&range<=2000){h.docking=true;markReturnTarget(gate);notify('Meridian gate · request docking');save()}
 }else if(!h.metWatch&&p.system==='New York'){
  h.metWatch=true;save();
 }
 if(h.onAir){
  if(radio?.homeward===h.onAir&&radio.time>0)return;
  // A higher-priority emergency can take the channel. Resume its unfinished line.
  if(radio?.time>0&&radio.priority>=2)return;
  if(radio?.homeward!==h.onAir){playHomewardCall(h,h.onAir);return}
  finishHomewardCall();
 }
 if(h.time<2||radio?.priority>=2&&radio.time>0)return;
 const next=sequence=>sequence.find(key=>homewardCallDue(h,key));
 const key=next(transferReports)||(!returning&&h.metWatch&&next(vigilantReturn))||
  (surveyedCustody()&&h.laneMarked&&next(['divert','why']))||
  (h.checkIn&&next(custodyCheck))||next(relicConversation)||(!returning&&h.laneMarked&&next(['divert','why']));
 if(key){playHomewardCall(h,key);save()}
}
function homeboundOrders(){
 const h=homeboundState();
 if(step()?.custodyCrossing){
  if(h.docking)return ['Dock with the Meridian jump gate.','Objective (N) → Dock (F3) · The pod is cleared to cross'];
  if(h.marked)return ['Carry Ashby to the Meridian gate.',h.checkIn?'Kade has the beacon · Continue to the gate':'Objective (N) → Go To (F2) · Ward is on your port quarter'];
  const ward=homeboundWing();
  const following=ward&&flight.auto===ward.id&&flight.autoMode==='formation';
  const hint=!ward?'Wait for the Meridian gate fix.':following?'Flying with Ward · Await the Meridian gate fix.':'Objective (N) → Formation (F4) · Follow Ward out of the field.';
  return ['Carry the live prisoner home.',hint];
 }
 if(!h.laneMarked)return ['Identify the flight to the Vigilant.','Keep Ward in sight while the watch checks the custody beacon.'];
 return null;
}
function moveHomeboundWing(e,dt){
 const h=homeboundState();
 if(!h||!step()?.custodyCrossing||e.npcLane||transit?.lane)return false;
 // If Rook selects Formation on Ward, let Ward lead the marked route.
 if(flight.autoMode==='formation'&&flight.auto===e.id){
  const gate=laneRoutePort('gate:New York'),aim=V.sub(gate.pos,V.mul(V.unit(V.sub(gate.pos,e.pos)),Math.min(240,dist(gate.pos,e.pos))));
  steerPatrol(e,aim,h.marked?300:60,dt);
 }else followWingSlot(e,dt,[-100,50,-200]);
 return true;
}
function rememberHomebound(){
 const h=homeboundState();if(!h||p.port||!step()?.custodyCrossing||p.system!=='Colorado')return;
 const role=e=>e?.caseWing?'ward':e?.kind==='gate'&&e.destination==='New York'?'gate':e?.returnContact;
 h.helm={vel:flight.vel.slice(),speed:flight.speed,energy:flight.energy,throttle:flight.throttle,charge:flight.charge,cruise:flight.cruise,
  leader:role(getE(flight.auto)),selected:role(target()),mode:flight.autoMode};
 h.contacts=[];
 for(const e of world)if(e.returnContact&&!e.dead&&!e.docked){
  const {name,kind,pos,vel,yaw,pitch,roll,model,scale,r,health,maxHealth,shield,faction,fire,pass,passSlot,gunSlots,turretSlots,fitClass,cargo,scanned,scanReport,retaliating,aggressed,returnContact}=e;
  h.contacts.push({name,kind,pos:pos.slice(),vel:vel.slice(),yaw,pitch,roll,model,scale,r,health,maxHealth,shield,faction,fire,pass,passSlot,gunSlots,turretSlots,fitClass,cargo,scanned,scanReport,retaliating,aggressed,returnContact});
 }
}
function restoreHomeContacts(){
 const h=homeboundState();if(!h||!step()?.custodyCrossing||world.some(e=>e.returnContact))return;
 for(const e of h.contacts)add(e.kind,e.name,e.pos,{...e,routeDestination:e.kind==='traffic'?watchPort().id:null});
}
function resumeHomebound(){
 const h=homeboundState();if(!h||!(step()?.custodyCrossing||step()?.kind==='custody'&&custodyState().phase==='inbound'))return;
 if(step()?.custodyCrossing&&h.helm){
  const motion=h.helm,contact=role=>role==='gate'?laneRoutePort('gate:New York'):role==='ward'?homeboundWing():role&&world.find(e=>e.returnContact===role&&!e.dead);
  const leader=contact(motion.leader),selected=contact(motion.selected);
  if(leader&&!transit){flight.auto=leader.id;flight.autoMode=motion.mode}
  if(selected)focusId=selected.id;
  for(const key of ['speed','throttle','charge','cruise','energy'])flight[key]=motion[key];
  flight.vel=motion.vel.slice();
 }
 if(h.onAir)playHomewardCall(h,h.onAir);
}
