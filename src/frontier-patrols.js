'use strict';

// The same four-ship assault patrol guards each side of the two uncharted
// crossings. The two outer systems give it a much larger operating volume.
const frontierPatrolAreas={
 'Omicron Alpha':{center:[27325,0,-7711],radius:2200,chart:'dawnBurialChart'},
 'Omicron Gamma':{center:[24406,0,-43335],radius:6000,chart:'crownBurialChart'},
 'Unknown Alpha':{center:[-66,0,69],radius:50000,chart:'deepDawnChart'},
 'Unknown Gamma':{center:[463,0,485],radius:50000,chart:'twinWorldSurvey'}
};
const choirStrikeIndex=U.guns.findIndex(g=>g.registry==='Nomad Laser D19');
function frontierArea(){
 const area=frontierPatrolAreas[p.system];
 return area&&p[area.chart]&&(p.slot==='free'||p.chapter>=13)&&!p.mission?area:null;
}
function buildChoirInterceptor(slot,pos){
 const gunIndex=choirStrikeIndex;
 // The interceptor is the D19 ship with the ninth armor multiplier and no shield.
 const hull=Math.round(4000*4.1084*.04*(prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1));
 return add('enemy','Choir interceptor '+(slot+1),pos,{frontierSlot:slot,model:38,scale:3,r:9,
  faction:'Nomads',aggressed:true,health:hull,maxHealth:hull,shield:0,maxShield:0,
  gunIndex,gunSlots:3,gunLoadout:[gunIndex,gunIndex,gunIndex],turretLoadout:[],fitClass:10,
  cmStock:0,missileStock:0,disruptorStock:0,mineStock:0,cargo:{},t0:slot*1.7,fire:1+slot*.2});
}
function visitFrontier(restore,arrival){
 if(p.system==='Unknown Alpha'&&!p.deepDawnChart&&!p.mission&&(!restore||p.port||arrival))p.deepDawnChart=1;
 if(p.system==='Unknown Alpha'&&p.deepDawnChart){
  // Leave the added world's landing fix in place. Its southern hemisphere
  // clears the surveyed fold by 615 m and the nearby traffic by at least 530 m.
  const body=laneRoutePort('Survey 01');
  if(body?.landingRing&&body.r===42000)body.pos=V.add(body.landingRing,V.mul(V.basis(65*Math.PI/180,-Math.PI/3)[2],body.r+80));
  const inbound=laneRoutePort('hole:Omicron Alpha');
  if(inbound){inbound.pos=[1075,0,20832];inbound.chartedFold=true;inbound.yaw=0;
   const known=p.localDiscoveries?.[locationKey(inbound)];if(known)known.position=inbound.pos.slice()}
 }
 const saved=p.frontierPatrol;
 if(!restore||p.port||arrival||saved?.system!==p.system||!frontierArea()){delete p.frontierPatrol;return}
 for(const ship of saved.ships||[]){
  if(!ship.pos?.every(Number.isFinite))continue;
  Object.assign(buildChoirInterceptor(ship.frontierSlot,ship.pos.slice()),ship);
 }
 for(const round of saved.cargo||[]){
  const pod=equipmentCanister(round.index,round.pos);if(pod)pod.frontierPrize=true;
 }
}
function saveFrontierPatrol(){
 const state=p.frontierPatrol;if(!state||state.system!==p.system)return;
 if(p.port){delete p.frontierPatrol;return}
 state.ships=world.filter(e=>e.frontierSlot!=null&&!e.dead).map(e=>({
  frontierSlot:e.frontierSlot,pos:e.pos.slice(),vel:e.vel.slice(),yaw:e.yaw,pitch:e.pitch,roll:e.roll,
  damageId:e.damageId,damageContributors:e.damageContributors,fire:e.fire,health:e.health,maxHealth:e.maxHealth,fittingHealth:e.fittingHealth,weaponBank:e.weaponBank
 }));
 state.cargo=world.filter(e=>e.frontierPrize&&!e.dead).map(e=>({index:e.equipmentIndex,pos:e.pos.slice()}));
}
function updateFrontierPatrol(dt){
 const area=frontierArea();
 if(!area||dist(area.center,flight.pos)>area.radius)return false;
 // Crews can land at the twin worlds and leave the dock without a wing spawning
 // inside a planet or in the middle of the landing approach.
 if(world.some(e=>['planet','station'].includes(e.kind)&&dist(e.pos,flight.pos)<e.r+700))return true;
 const state=p.frontierPatrol??={system:p.system,wait:25};
 if(world.some(e=>e.frontierSlot!=null&&!e.dead)){state.wait=35;return true}
 state.wait-=dt;if(state.wait>0)return true;
 state.wait+=25;if(Math.random()>=.25)return true;
 const angle=Math.random()*Math.PI*2,forward=[Math.sin(angle),0,Math.cos(angle)],side=[forward[2],0,-forward[0]];
 const lead=V.add(flight.pos,V.mul(forward,1450));
 const slots=[[0,0,0],[-92,30,88],[92,30,88],[0,-48,155]];
 const positions=slots.map(([x,y,z])=>V.add(lead,V.add(V.mul(side,x),V.add([0,y,0],V.mul(forward,z)))));
 if(positions.some(pos=>world.some(o=>['planet','station','rock'].includes(o.kind)&&dist(pos,o.pos)<o.r+65)))return true;
 positions.forEach((pos,i)=>{const e=buildChoirInterceptor(i,pos);e.yaw=Math.atan2(-forward[0],-forward[2]);e.vel=V.mul(forward,-260)});
 return true;
}
function releaseFrontierWeapons(e,roll=Math.random){
 // Each D19 interceptor carries one of each recoverable gun. The retail
 // wealth ramp reaches a 10% roll for each at twice the minimum worth.
 const chance=.10*clamp((pilotWorth()-646965)/646965,0,1);
 let first=null;
 for(const [i,registry] of ['Nomad Energy Blaster','Nomad Energy Cannon'].entries()){
  if(roll()>=chance)continue;
  const index=U.guns.findIndex(g=>g.registry===registry);
  const pod=equipmentCanister(index,V.add(e.pos,[i?9:-9,4,0]));
  pod.frontierPrize=true;first??=pod;
 }
 return first;
}
