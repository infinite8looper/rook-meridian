'use strict';

// DockQueues activates the solar for an admitted jump request inside 2.5 km.
// Multiple flights using the same terminal share its clock. The door holds
// for five seconds after the last occupant clears it.
function holeDockMount(hole){
 return mountToWorld([.146,-.438,-28.1581],hole.pos,V.basis(hole.yaw,hole.pitch,hole.roll),hole.scale/25);
}
const holeDockSphereRadius=150,holeDockArrivalRange=.6*holeDockSphereRadius;
const holeDockThrustCos=Math.cos(20*Math.PI/180);
// HpMount measured on the 31 stock hulls. X is the offset from the ship
// centreline in widths. Y and Z place the datum in the rebuilt hull's bounds.
const holeDockDatums=[
 [0,-0.04180,0.56130], // Starflier
 [0,-0.05841,0.56116], // Startracker
 [-0.00038,-0.16200,0.47708], // Hawk
 [-0.00038,-0.09014,0.47708], // Falcon
 [-0.00038,-0.06823,0.54304], // Eagle
 [0.00029,-0.23298,0.52964], // Patriot
 [0,-0.45329,0.45580], // Defender
 [0,-0.03716,0.48626], // Rhino
 [-0.00047,-0.08951,0.64623], // Cavalier
 [0,-0.04889,0.54586], // Crusader
 [0,-0.04823,0.48490], // Clydesdale
 [-0.00026,-0.03938,0.54841], // Drake
 [0,-0.04762,0.55868], // Dragon
 [0,-0.03648,0.47347], // Drone
 [0,-0.09993,0.45593], // Banshee
 [-0.00078,-0.04674,0.44956], // Valkyrie
 [0,-0.12169,0.53432], // Humpback
 [0,-0.05647,0.69207], // Piranha
 [0,-0.05647,0.46871], // Barracuda
 [0,-0.04578,0.49083], // Hammerhead
 [0.00159,-0.62078,0.40856], // Dagger
 [0.00159,-0.14093,0.37520], // Stiletto
 [0.00151,-0.14093,0.37520], // Sabre
 [-0.00066,-0.13608,0.48797], // Dromedary
 [0.00035,-0.23686,0.71050], // Legionnaire
 [0.00014,-0.03319,0.71050], // Centurion
 [0.00026,-0.02845,0.70443], // Titan
 [-0.00163,-0.03338,0.57941], // Bloodhound
 [0.00126,-0.03051,0.42718], // Wolfhound
 [-0.00056,-0.01819,0.47095], // Mule
 [0,-0.17967,0.45978], // Anubis
];
const holeDockLocalPoints=new WeakMap();
function pilotHoleDockPoint(pos){
 const model=ship().model,mesh=shipMesh(model);
 let local=holeDockLocalPoints.get(mesh);
 if(!local){
  const {lo,hi}=contactTree(mesh),[x,y,z]=holeDockDatums[model]||[0,0,.5];
  local=[x*(hi[0]-lo[0]),lo[1]+y*(hi[1]-lo[1]),lo[2]+z*(hi[2]-lo[2])];
  holeDockLocalPoints.set(mesh,local);
 }
 return mountToWorld(local,pos,flight.direction,pilotHullScale);
}
function insideHoleDock(hole,pos){
 return dist(pilotHoleDockPoint(pos),holeDockMount(hole))<holeDockSphereRadius;
}
function holdHoleTerminal(hole,position){
 if(surveyedBuiltGate(hole)){holdBuiltGate(hole,position);return}
 if(hole?.kind!=='hole'||dist(position,holeDockMount(hole))>=2500)return;
 const door=hole.holeDoor??={openedAt:worldClock,closeAt:0};
 door.closeAt=worldClock+5;
}
function pilotHoleTerminal(){
 const gate=transit?.e;
 if(surveyedBuiltGate(gate)){if(transit.passagePhase!=='in')holdBuiltGate(gate,flight.pos);return}
 if(transit?.hole){if(transit.passagePhase==='in')return;holdHoleTerminal(transit.e,flight.pos);return}
 if(!flight.auto||flight.autoMode!=='dock'&&flight.autoMode!=='use')return;
 const target=getE(flight.auto);
 // Scripted crossings grant clearance at the mission handler. Do not open a
 // sealed campaign mouth while the wing is still waiting on its orders.
 if(!target||concordGateRestriction(target))return;
 if(surveyedBuiltGate(target)){holdBuiltGate(target,flight.pos);return}
 if(target.kind!=='hole')return;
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
 const record=Object.keys(active).length?{holeDoors:active}:{};
 const goal=getE(flight.auto);
 const built=surveyedBuiltGate(goal);
 if(!transit&&(built||surveyedHolePassage(goal))&&(flight.autoMode==='dock'||flight.autoMode==='use')){
  const approach={key:locationKey(goal),mode:flight.autoMode,vel:flight.vel.slice(),
   throttle:flight.throttle,cruise:flight.cruise,charge:flight.charge};
  if(built){record.builtApproach=approach;if(flight.builtApproach?.gate===goal.builtGate.id)approach.route=flight.builtApproach}
  else record.holeApproach=approach;
 }
 return record;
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

function resumeHoleApproach(){
 const built=p.loc?.builtApproach,saved=built||p.loc?.holeApproach;
 if(!saved||transit||saved.mode!=='dock'&&saved.mode!=='use'||!Array.isArray(saved.vel)||
    saved.vel.length!==3||!saved.vel.every(Number.isFinite))return;
 const goal=world.find(e=>(built?surveyedBuiltGate(e):surveyedHolePassage(e))&&locationKey(e)===saved.key);
 if(!goal)return;
 const route=built?.route;
 if(route&&route.gate===goal.builtGate.id&&Array.isArray(route.points)&&route.points.length<=6&&
    Number.isInteger(route.at)&&route.at>=0&&route.at<route.points.length&&
    route.points.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)))flight.builtApproach=route;
 flight.auto=goal.id;flight.autoMode=saved.mode;flight.engineKill=false;focusId=goal.id;
 flight.vel=saved.vel.slice();flight.speed=V.len(flight.vel);
 flight.throttle=clamp(saved.throttle||0,0,1);flight.cruise=!!saved.cruise;flight.charge=saved.charge||0;
}
