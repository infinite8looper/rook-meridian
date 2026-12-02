'use strict';

const juniperRadio={
 answer:['Lane control','Gamma Six, I see four drives. Patrol leader is clear of the berth. Slate and Birch, launch on his signal. The west approach is yours.'],
 range:['Ward','Those dark lights belong to the closed range. My first posting was on that fence. Three winters watching transports go in with the windows painted over.'],
 family:['Elias Rook','When they take Ashby through that door, who tells his family where he is?'],
 copy:['Ward','Put the bay number on his copy of the docket. I know a clerk on the night watch who still forwards the mail.']
};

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
  s.phase='identify';s.time=0;s.heard=0;
  const pending=(s.channel||[]).slice(),playing=radio?.juniper===pending[0]?pending.shift():null;
  s.channel=playing?[playing]:[];queueJuniperCalls(s,'identify','custody','berth',...pending,'range','family','copy','leave');
 }
 markReturnTarget(index===0?homeboundWing():receivingShip());save();return true;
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
 const [speaker,line]=juniperRadio[key]||homewardTake(key);
 say(line,speaker,2);radio.juniper=key;
 if(key==='launch'&&s.scrambleAt==null)s.scrambleAt=s.time+1;
 save();
}
