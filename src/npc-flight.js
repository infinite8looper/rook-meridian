'use strict';
function disruptNpcCruise(e){e.cruise=false;e.cruiseCharge=0;e.cruiseDisabled=5}
function updateNpcEscape(e,dt){
 if(!['enemy','traffic'].includes(e.kind)||e.dead||e.structure||e.capital)return false;
 e.cruiseDisabled=Math.max(0,(e.cruiseDisabled||0)-dt);
 // Scripted encounters retain their authored objective and escape rules.
 if(e.mission)return false;
 if(!e.fleeing&&e.health>0&&e.health<e.maxHealth*.3&&(isHostile(e)||e.retaliating)){
  e.fleeing=true;e.cruiseCharge=0;say('Breaking off. Emergency cruise sequence. ',e.name);
 }
 if(!e.fleeing)return false;
 let away=V.unit(V.sub(e.pos,flight.pos));if(V.len(away)<.01)away=[0,0,1];
 const obstacle=world.find(o=>!o.dead&&['station','planet','rock'].includes(o.kind)&&dist(e.pos,o.pos)<o.r+180&&V.dot(away,V.sub(o.pos,e.pos))>0);
 if(obstacle){away=V.unit(V.add(away,V.mul(V.unit(V.sub(e.pos,obstacle.pos)),3)));e.cruise=false;e.cruiseCharge=0}
 const desired=Math.atan2(away[0],away[2]);e.yaw=normAngle(e.yaw+clamp(normAngle(desired-e.yaw),-dt*1.7,dt*1.7));const pitch=Math.atan2(away[1],Math.hypot(away[0],away[2]));e.pitch=(e.pitch||0)+(pitch-(e.pitch||0))*(1-Math.exp(-dt*2));e.roll*=Math.exp(-dt*3);
 if(!obstacle&&!e.cruiseDisabled&&!e.cruise){e.cruiseCharge=(e.cruiseCharge||0)+dt;if(e.cruiseCharge>=1.75){e.cruise=true;e.cruiseCharge=0}}
 const pace=e.cruise?565:90;e.vel=V.mix(e.vel||[0,0,0],V.mul(V.basis(e.yaw,e.pitch)[2],pace),1-Math.exp(-dt*2.4));e.pos=V.add(e.pos,V.mul(e.vel,dt));
 if(dist(e.pos,flight.pos)>6000){e.dead=true;if(focusId===e.id)focusId=null;notify(e.name+' escaped sensor range')}
 return true;
}
