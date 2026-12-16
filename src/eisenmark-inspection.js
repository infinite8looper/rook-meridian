'use strict';

const eisenmarkGatePatrols=[
 {pos:[90735,100,-16580],orientation:[0,1,0,-.3676]},
 {pos:[91652,100,-15458],orientation:[-.0213,.2092,0,1]}
];
function surveyOrientation(q){
 const length=Math.hypot(...q);
 return cameraBasis(q.map(n=>n/length));
}
function buildEisenmarkInspection(){
 // These nine were on station when Rook landed. A base visit retains their
 // physical registry, while a disk reload constructs the same watch again.
 world=world.filter(e=>!e.eisenmarkWatch||!e.pastExpeditionRole);
 buildEisenmarkWatch();
 const gate=laneRoutePort('gate:Frankfurt'),flagBasis=surveyOrientation([0,1,0,-.13]);
 for(const [i,name] of ['IDS Salt Wren','IDS Bell Founder'].entries())
  moorEisenmarkShip(i?'lowerFlag':'inspector',name,'battleship',V.add(gate.pos,[0,i?-700:700,0]),flagBasis);
 for(const [group,formation] of eisenmarkGatePatrols.entries()){
  const basis=surveyOrientation(formation.orientation),slots=[[0,0,0],[200,0,0],[-200,0,0],[0,200,0],[200,200,0],[-200,200,0]];
  for(const [i,slot] of slots.entries())moorEisenmarkShip('inspection'+group+'/'+i,
   'Gate division '+(group+1)+' · '+(i+1),'cruiser',mountToWorld(slot,formation.pos,basis,1),basis);
 }
}
function eisenmarkInspectionOrders(s){
 const r=s.eisenmarkInspection;
 if(s.phase==='start')return ['Meet Marta outside the receiving ring.','Monitor Tin Kettle on the freight frequency.'];
 if(transit?.lane)return ['Ride with Marta to relay 46.','Wait for Salt Wren to check the manifest.'];
 if(transit&&transit.e===kesselPortal())return ['Crossing to Forge Vale.','Tin Kettle has clearance.'];
 if(s.phase==='lane')return ['Couple to the outbound gate line with Marta.','Relay 40 · N → F3 · waterworks gate'];
 if(s.phase==='open')return ['Take the gate with Tin Kettle.','Both transponders cleared · N → F3'];
 return [r.hailed?'Hold for the manifest check.':'Fly to the waterworks gate with Tin Kettle.',r.hailed?'Salt Wren · freight inspection':'Approach from relay 46 · N → F2'];
}
function updateEisenmarkInspection(s){
 if(mode!=='flight')return;
 const r=s.eisenmarkInspection,gate=kesselPortal(),marta=expeditionShip('marta');
 if(!marta||!gate)return;
 if(!s.inspectionCheckpoint){save();s.inspectionCheckpoint=JSON.parse(JSON.stringify(p));save()}
 if(s.age>=1&&s.phase==='start')queueFlightOrders(r,'freight','bill','papersCourse');
 if(s.phase==='start'&&r.heard.includes('freight')){
  s.phase='lane';selectExpedition();save();
 }
 if(s.phase!=='start'&&dist(flight.pos,gate.pos)<=7000&&!r.hailed){
  r.hailed=true;queueFlightOrders(r,'halt');
  if(!transit?.lane){s.phase='inspect';selectExpedition()}
  save();
 }
 if(r.hailed&&r.heard.includes('halt')&&dist(marta.pos,gate.pos)<7000)queueFlightOrders(r,'bluff','papersClear','papersAside');
 playFlightOrders(r,kesselFlightTalk,eisenmarkCommsSeconds);
 if(r.heard.includes('papersClear')&&s.phase==='inspect'){s.phase='open';selectExpedition();save()}
}
const eisenmarkCommsSeconds={freight:10,bill:9,papersCourse:9,halt:7,bluff:11,papersClear:7,papersAside:6};
