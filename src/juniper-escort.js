'use strict';

const juniperRadio={
 answer:['Lane control','Gamma Six, I see four drives. Patrol leader is clear of the berth. Slate and Birch, launch on his signal. The west approach is yours.'],
 range:['Ward','Those dark lights belong to the closed range. My first posting was on that fence. Three winters watching transports go in with the windows painted over.'],
 family:['Elias Rook','When they take Ashby through that door, who tells his family where he is?'],
 copy:['Ward','Put the bay number on his copy of the docket. I know a clerk on the night watch who still forwards the mail.']
};

const slateHandoffTalk={
 credit:['Ward','Stay inside three klicks of the carrier until you land. Kade put an escort bonus on your docket. Buy me breakfast when I get back.'],
 dispatch:['Lane control','Gamma Six, Foundry convoy on channel nine. Their lead tug lost steering. Can you take the tail until they reach the yard?'],
 guard:['Kade','Two of those guards took statements from his last crew. The other two are here to keep him alive long enough to give his.'],
 bonus:['Elias Rook','Eight hundred over the warrant. Did your accounts clerk count the pod twice?'],
 earned:['Kade','That part came from my escort budget. You held formation when there was money to be made by opening the hatch. Keep it.'],
 witness:['Elias Rook','Where does he go after sickbay? I told him he would get to talk.'],
 interview:['Kade','A magistrate comes aboard at six bells. Ashby knows which holds those stones travelled in. His testimony might get the crews home.'],
 posting:['Kade','They doubled the watch while we were out. My relief is on her way up from Hearth.'],
 orders:['Elias Rook','And where are they sending you, Nami?'],
 goodbye:['Kade','I get my envelope when I turn in this badge. If you hear my call sign again, answer it.']
};

function relieveSlateEscort(){
 const ward=homeboundWing();
 if(ward){
  ward.mission=false;delete ward.caseWing;ward.faction='Liberty Police, Inc.';
  ward.routeDestination=world.find(e=>e.name==='Pittsburgh').id;
  if(p.mission.slateDispatch){
   if(flight.autoMode==='formation'&&flight.auto===ward.id)manualFlight();
   ward.routeLane=escortLaneExit(1).id;ward.slateConvoy=true;
  }
 }
 p.mission.wardRelieved=true;
}
// Entity IDs change on load. Keep the departing officer's lane and berth by name.
function rememberSlateDeparture(){
 const m=p.mission;
 if(!m?.slateDispatch||!m.wardRelieved||p.port)return;
 const w=world.find(e=>e.slateConvoy),port=getE(w?.routeDestination);
 if(!w)return;
 if(w.dead||w.docked||port?.name!=='Pittsburgh'){delete m.slateWing;delete w.slateConvoy;return}
 const {pos,vel,yaw,pitch,roll,health,shield}=w,lane=w.npcLane;
 m.slateWing={pose:{pos,vel,yaw,pitch,roll,health,shield,...npcDriveSnapshot(w)},
  next:escortLaneKey(getE(w.routeLane)),used:(w.routeLaneUsed||[]).map(id=>escortLaneKey(getE(id))),
  lane:lane&&{...lane,entry:escortLaneKey(getE(lane.entry)),exit:escortLaneKey(getE(lane.exit))},
  berth:w.npcPort&&{...w.npcPort,port:port.name}};
}
function restoreSlateDeparture(){
 const s=p.mission?.slateWing,port=world.find(e=>e.name==='Pittsburgh');
 if(!s||!port||p.port||world.some(e=>e.slateConvoy))return;
 const w=add('traffic','Ellis Ward · Gamma Six',s.pose.pos.slice(),{...s.pose,slateConvoy:true,model:6,r:7,
  scale:3,maxHealth:120,vesselClass:'Search patrol',faction:'Liberty Police, Inc.',routeDestination:port.id,
  routeLane:escortRing(s.next)?.id,routeLaneUsed:s.used.map(escortRing).filter(Boolean).map(e=>e.id)});
 if(s.lane){
  const entry=escortRing(s.lane.entry),exit=escortRing(s.lane.exit);
  if(entry&&exit)w.npcLane={...s.lane,entry:entry.id,exit:exit.id};
 }
 if(s.berth)w.npcPort={...s.berth,port:port.id,ticket:++portQueueTicket};
}
function surveyedCustody(){
 return step()?.kind==='custody'&&p.mission.ashbyRevision>=9&&!!homeboundState()&&p.system==='New York';
}
function slateSurveyPoint(x,y,z){
 return V.add(meridianPoint(x+33270,z+33039),[0,y,0]);
}
function custodyCorridor(s){
 return s.phase==='inbound'?0:s.phase==='outbound'?1:null;
}
function escortLaneExit(index){
 return getE(custodyLane(index,0).mate);
}
function escortLaneGoal(s,index){
 if(s.leg)return index===0?escortLaneExit(0):receivingShip();
 return gridRing(s.rejoin)||custodyLane(index,0);
}
function flyCustodyLane(ward,dt){
 if(!surveyedCustody())return false;
 const s=custodyState(),index=custodyCorridor(s);
 if(ward.npcLane){
  const lane=ward.npcLane,end=getE(lane.exit);
  updateNpcLane(ward,dt);
  if(!ward.npcLane&&index!==null&&end===escortLaneExit(index)&&dist(ward.pos,end.pos)<240)s.wardExit=index;
  return true;
 }
 if(index===null||index===0&&!homeboundState()?.laneMarked)return false;
 const leading=flight.autoMode==='formation'&&flight.auto===ward.id;
 if(s.wardExit===index){
  if(s.leg){followWingSlot(ward,dt,[-100,50,-200]);return true}
  steerPatrol(ward,V.add(escortLaneExit(index).pos,[0,60,120]),110,dt);return true;
 }
 const entry=gridRing(s.rejoin)||custodyLane(index,0),exit=escortLaneExit(index);
 if(!leading&&!s.boarded&&!s.leg&&transit?.e?.laneRoute!==entry.laneRoute){
  followWingSlot(ward,dt,[-100,50,-200]);return true;
 }
 const before=V.sub(entry.pos,V.mul(V.unit(V.sub(exit.pos,entry.pos)),42));
 steerPatrol(ward,before,330,dt);
 if(dist(ward.pos,entry.pos)<64&&(!leading||s.boarded||s.leg||canCoupleFormation(ward,entry)))startNpcLane(ward,entry);
 return true;
}
function trackCustodyLane(s,index){
 if(s.leg||!transit&&!s.boarded)return;
 const entry=custodyLane(index,0),exit=escortLaneExit(index),rings=entry.gridRings.map(getE);
 if(transit?.lane&&transit.e.laneRoute===entry.laneRoute&&V.dot(transit.axis,V.sub(exit.pos,entry.pos))>0){
  s.boarded=true;delete s.rejoin;
  const ahead=rings.find(r=>V.dot(V.sub(r.pos,flight.pos),transit.axis)>25)||exit;
  markReturnTarget(ahead);
 }else if(s.boarded&&!transit&&!s.rejoin){
  const near=rings.slice(0,-1).reduce((a,b)=>dist(flight.pos,a.pos)<dist(flight.pos,b.pos)?a:b);
  s.rejoin=gridKey(near);markReturnTarget(near);save();
 }
}
function completeCustodyLane(entry,s,index){
 if(s.leg||entry.laneRoute!==prisonerLanes[index]||dist(flight.pos,escortLaneExit(index).pos)>280)return false;
 delete s.rejoin;delete s.boarded;s.leg=1;flight.localCourse=null;
 if(index===1){
  s.phase='identify';s.time=0;s.heard=0;slateDeck.preload();
  const pending=(s.channel||[]).slice(),playing=radio?.juniper===pending[0]?pending.shift():null;
  s.channel=playing?[playing]:[];queueJuniperCalls(s,'identify','custody','berth','credit','dispatch','leave',...pending);
 }
 markReturnTarget(index===0?homeboundWing():receivingShip());
 if(index===1&&!p.mission.slateCheckpoint){
  saveAshbyWing();
  const loc={pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll};
  p.mission.slateCheckpoint=JSON.parse(JSON.stringify({...p,port:null,loc}));
 }
 save();return true;
}
function slateDiversionPage(){
 mode='menu';page='slateDiversion';flight.auto=null;releaseInputs();
 if(p.mission.slateDiverted==='juniper'){
  shell('Mission failed','Ward lost at Juniper Reach','<article class="leftcard"><h2>The retrieval wing overran Ward.</h2><p>Two ships break away to pursue Ward. Follow the marked attacker and watch Ward’s hull. Wait for the junction to clear before taking the naval lane.</p><p>Retry from first contact with your supplies and the prisoner aboard.</p>'+
   button('Retry Juniper defense','retryslatedock','act primary')+'</article>');return;
 }
 shell('Mission failed','Prisoner transfer interrupted','<article class="leftcard"><h2>The receiving ship has recalled your clearance.</h2><p>Keep the prisoner within 3 km of Slate Reach Command and dock at bay three.</p>'+
  button('Retry carrier approach','retryslatedock','act primary')+'</article>');
}
function retrySlateApproach(){
 const key=p.mission?.slateDiverted==='juniper'?'juniperCheckpoint':'slateCheckpoint';
 const record=p.mission?.[key];if(!record)return;
 p=Registry.pilot(JSON.parse(JSON.stringify(record)));p.mission[key]=record;
 radio=null;AudioDeck.stopVoice();transit=null;warp=null;stack.length=0;routeEnd=p.route;
 spawnLocal(true);enterFlight();resumeAshbyRide();save();
 notify(key==='juniperCheckpoint'?'Juniper checkpoint restored · defend Ward':'Slate checkpoint restored · await clearance');
}
function rememberJuniperFight(){
 const m=p.mission;if(m.juniperCheckpoint)return;
 save();
 const loc={...p.loc,pos:flight.pos.slice(),yaw:flight.yaw,pitch:flight.pitch,roll:flight.roll,controlBank:flight.controlBank,energy:flight.energy};
 const record=JSON.parse(JSON.stringify({...p,loc,port:null})),exit=escortLaneExit(0);
 // An older airborne save may first acquire its recorder on the far side
 // of the sector. Give that pilot a reachable restart beside the junction.
 if(dist(record.loc.pos,exit.pos)>5000){
  record.loc.pos=V.add(exit.pos,[0,180,0]);
  const s=record.mission.transport;
  delete s.ride;delete s.wardLane;s.following=false;
  for(const ship of Object.values(s.ships)){delete ship.pos;delete ship.vel}
  if(record.mission.ashbyWing){
   record.mission.ashbyWing.pos=V.add(record.loc.pos,[75,35,8]);record.mission.ashbyWing.vel=[0,0,0];
  }
 }
 m.juniperCheckpoint=record;
}
function lostJuniperEscort(){
 if(dist(flight.pos,escortLaneExit(1).pos)>=1000)return false;
 const ward=homeboundWing();if(ward){ward.dead=true;effect3D('detonation',ward.pos,35)}
 return failJuniperEscort();
}
function failJuniperEscort(){
 p.mission.slateDiverted='juniper';transit=null;flight.cruise=false;slateDiversionPage();save();return true;
}
// The two flights split at the junction. Keep the same pursuer marked
// through its turn, even if the other one briefly crosses Rook's nose.
function juniperCoverTarget(attackers){
 const ward=homeboundWing();
 if(!ward)return null;
 const threats=attackers.filter(e=>e.passSlot%2);
 return threats.find(e=>e.id===objectiveId)||nearest(threats,ward.pos);
}
function juniperCoverReading(){
 if(p.mission?.transport?.phase!=='ambush'||!surveyedCustody())return;
 const ward=homeboundWing(),mark=obj();
 if(!ward)return;
 const pursuer=mark?.custodyRole&&!mark.custodyAlly&&mark.passSlot%2?mark:null;
 return {hull:Math.ceil(100*ward.health/ward.maxHealth),pursuer};
}
function updateSlateHandoff(){
 const m=p.mission,s=m.transport;if(!s)return;
 if(s.channel?.length)playJuniperChannel(s);
 if(m.slateCheckpoint&&s.reports?.includes('credit')&&dist(flight.pos,receivingShip().pos)>3000){
  m.slateDiverted=true;slateDiversionPage();save();
 }
}
function juniperRetrievalSlot(i){
 const center=slateSurveyPoint(5412,152,-49640),exit=escortLaneExit(0);
 const b=lookAt(center,exit.pos).basis;
 return mountToWorld([[0,0,0],[-75,12,-85],[75,12,-85],[0,-20,-165]][i],center,b,1);
}
function placeJuniperPatrol(slot){
 const port=custodyFort(),b=berthFrame(port);
 const pos=mountToWorld([(slot%2?1:-1)*(10+slot*4),slot*3,12+slot*25],b.exit,b.basis,1);
 const ship=custodyCombatant('wing'+slot,['Juniper Lead','Slate One','Slate Two','Birch One','Birch Two'][slot],slot%2?5:6,pos,slot,true);
 if(ship){ship.vesselClass='Juniper patrol';ship.faction='Liberty Police, Inc.'}
}
function moveRetrievalShip(e,dt){
 if(!surveyedCustody()||!e.custodyRole||e.custodyAlly)return false;
 const s=custodyState();
 if(s.phase==='contact'){e.vel=[0,0,0];return true}
 const quarry=e.passSlot%2===0?flight:(homeboundWing()||flight);
 if(dist(e.pos,quarry.pos)<850)return false;
 steerPatrol(e,quarry.pos,320,dt);return true;
}

function queueJuniperCalls(s,...keys){
 const pending=s.channel??=[],heard=s.reports??=[];
 for(const key of keys)if(!heard.includes(key)&&!pending.includes(key))pending.push(key);
}
function playJuniperChannel(s){
 const keys=s.channel;if(!keys?.length)return;
 const key=keys[0];
 if(radio?.juniper===key){
  if(radio.time>0)return;
  keys.shift();s.reports.push(key);save();return;
 }
 if(radio?.priority>=2&&radio.time>0)return;
 const [speaker,line]=slateHandoffTalk[key]||juniperRadio[key]||homewardTake(key);
 say(line,speaker,2);radio.juniper=key;
 if(key==='leave'&&p.mission.slateDispatch&&!p.mission.wardRelieved)relieveSlateEscort();
 if(key==='launch'&&s.scrambleAt==null)s.scrambleAt=s.time+1;
 save();
}
