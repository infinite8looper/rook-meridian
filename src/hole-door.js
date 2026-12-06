'use strict';

// DockQueues activates the solar for an admitted jump request inside 2.5 km.
// Multiple flights using the same terminal share its clock. The door holds
// for five seconds after the last occupant clears it.
function holdHoleTerminal(hole,position){
 if(hole?.kind!=='hole')return;
 const mount=mountToWorld([.146,-.438,-28.1581],hole.pos,V.basis(hole.yaw,hole.pitch,hole.roll),hole.scale/25);
 if(dist(position,mount)>=2500)return;
 const door=hole.holeDoor??={openedAt:worldClock,closeAt:0};
 door.closeAt=worldClock+5;
}
function pilotHoleTerminal(){
 if(transit?.hole){if(transit.holePhase==='in')return;holdHoleTerminal(transit.e,flight.pos);return}
 if(!flight.auto||flight.autoMode!=='dock'&&flight.autoMode!=='use')return;
 const target=getE(flight.auto);
 // Scripted crossings grant clearance at the mission handler. Do not open a
 // sealed campaign mouth while the wing is still waiting on its orders.
 if(target?.kind!=='hole'||concordGateRestriction(target))return;
 if(p.mission?.source==='story'&&!expeditionCrossing(target)&&!outlawCrossing(target)&&!bellCrossing(target)&&!ashbyCrossing(target))return;
 holdHoleTerminal(target,flight.pos);
}
function holeActivationAge(hole,clock){
 const door=hole.holeDoor;
 // Closing freezes the controller. On a phantom hull there is no door
 // animation to finish and remove the running emitter. It lives with the solar.
 if(!door||Math.min(clock,door.closeAt)<=door.openedAt+1)return;
 return clock-door.openedAt-1;
}
function savedHoleDoorStates(){
 const active={};
 for(const e of world){
  if(e.kind!=='hole'||!e.holeDoor)continue;
  active[locationKey(e)]=[worldClock-e.holeDoor.openedAt,Math.max(0,e.holeDoor.closeAt-worldClock)];
 }
 if(Object.keys(active).length)return {holeDoors:active};
 return {};
}
function restoreHoleDoorStates(){
 const records=p.loc?.holeDoors;if(!records)return;
 for(const e of world){
  if(e.kind!=='hole')continue;
  const pair=records[locationKey(e)];
  if(!Array.isArray(pair))continue;
  const [age,remaining]=pair;
  if(Number.isFinite(age)&&age>=0&&Number.isFinite(remaining)&&remaining>=0&&remaining<=5.000001){
   e.holeDoor={openedAt:worldClock-age,closeAt:worldClock+Math.min(remaining,5)};
  }
 }
}
