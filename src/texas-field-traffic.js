'use strict';

const eastDallasField=texasDebrisFields.find(f=>f.zone==='Zone_Li04_East_Dallas_debris_field');
const eastDallasAssault={key:'li04/east-dallas/assault',name:'East Dallas warrant sweep',kind:'hunterAssault',
 field:{...eastDallasField,cos:1,sin:0},area:{label:eastDallasField.field},level:3,fleet:'hunter',
 fitting:texasGuildScout,wingFitting:texasGuildScout,playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14]],
 wander:eastDallasWander};
frontierPatrolSurveys.get('Texas').byKey.set(eastDallasAssault.key,eastDallasAssault);

function eastDallasObstacles(){
 return world.filter(q=>!q.dead&&['rock','planet','station','gate','lane','sun'].includes(q.kind));
}
function eastDallasClear(from,to,bodies){
 return bodies.every(q=>segmentGap(from,to,q.pos)>=(q.r||0)+(q.kind==='planet'||q.kind==='sun'?600:0));
}
// The wander guide draws sixteen horizontal ring points at y=500, then tests them
// without replacement. Failed rounds halve their radii after half a second.
function eastDallasWander(e,dt){
 const order=e.wanderOrder;
 if(order?.point&&dist(e.pos,order.point)>=order.range)return order.point;
 if(order?.delay>0){
  order.delay=Math.max(0,order.delay-dt);
  if(order.delay>0){e.vel=[0,0,0];e.cruise=false;return null}
 }
 const bodies=eastDallasObstacles();
 const close=bodies.filter(q=>dist(e.pos,q.pos)<(q.r||0)+75+(q.kind==='planet'||q.kind==='sun'?400:0));
 let point,range=500;
 if(close.length){
  const center=V.mul(close.reduce((sum,q)=>V.add(sum,q.pos),[0,0,0]),1/close.length);
  let away=V.unit(V.sub(e.pos,center));if(!V.len(away))away=V.basis(e.yaw||0)[2];
  point=V.add(e.pos,V.mul(away,200));range=100;
 }else{
  const min=order?.min??1500;
  const points=Array.from({length:16},(_,i)=>{
   const radius=min*(1+Math.random()),a=i*Math.PI/8;
   return [e.pos[0]+Math.cos(a)*radius,500,e.pos[2]+Math.sin(a)*radius];
  });
  for(let i=0;i<16&&!point;i++){
   let pick=Math.floor(Math.random()*16);while(!points[pick])pick=(pick+1)%16;
   const candidate=points[pick];points[pick]=null;
   if(insideMining(eastDallasAssault.field,candidate)&&eastDallasClear(e.pos,candidate,bodies))point=candidate;
  }
  if(!point&&min>100){e.wanderOrder={min:min/2,delay:.5};e.vel=[0,0,0];e.cruise=false;return null}
  if(!point){
   const center=eastDallasField.pos,gap=dist(e.pos,center);
   point=gap>1000?V.mix(e.pos,center,1000/gap):center.slice();range=250;
  }
 }
 e.wanderOrder={point,range};return point;
}
// The original placement table is a 16 by 16 sphere, with its polar axis along Z.
const eastDallasSpawnDirections=Array.from({length:256},(_,i)=>{
 const polar=(i%16)*Math.PI/16,azimuth=Math.floor(i/16)*Math.PI/8;
 return [Math.sin(polar)*Math.cos(azimuth),Math.sin(polar)*Math.sin(azimuth),Math.cos(polar)];
});
function eastDallasArrival(buzz){
 const vel=flight.vel||[0,0,0],speed=V.len(vel),direction=speed?V.mul(vel,1/speed):[0,0,0];
 let center=V.add(flight.pos,V.mul(vel,5)),look=V.add(flight.pos,V.mul(vel,7)),radius=2500+50*Math.random();
 const halfHeight=buzz?25:250,cylinder=buzz?50:2000;
 if(buzz){
  center=flight.pos;look=flight.pos;
  if(speed>5){
   look=V.sub(flight.pos,V.mul(direction,5000));
   const right=V.unit(V.cross([0,1,0],direction));
   if(V.len(right)){
    center=V.add(V.add(flight.pos,V.mul(direction,2500+speed*2.5)),V.mul(V.cross(direction,right),150));radius=45;
   }
  }
 }
 const candidates=eastDallasSpawnDirections.map(v=>V.add(center,V.mul(v,radius))).filter(pos=>
  Math.abs(pos[1]-look[1])<=halfHeight&&dist(pos,flight.pos)>=2500&&insideMining(eastDallasAssault.field,pos));
 const bodies=eastDallasObstacles();
 while(candidates.length){
  const pick=Math.round(Math.random()*(candidates.length-1)),pos=candidates.splice(pick,1)[0];
  if(world.some(q=>!q.dead&&dist(pos,q.pos)<(q.r||0)+40))continue;
  for(let attempt=0;attempt<2;attempt++){
   const theta=Math.random()*Math.PI*2,offset=cylinder*Math.sqrt(Math.random());
   const dest=[look[0]+offset*Math.sin(theta),pos[1],look[2]+offset*Math.cos(theta)];
   if(!eastDallasClear(pos,dest,bodies))continue;
   return {pos,dest,buzz};
  }
 }
 return null;
}
function spawnEastDallasAssault(state){
 const count=2+Math.floor(Math.random()*2);
 // Launching through a dock requires a singleton. A rolled dock method
 // therefore clears all dock methods, then draws again for this whole wing.
 let method=Math.floor(Math.random()*9);
 if(method<7)method=Math.floor(Math.random()*9);
 const buzz=method===8;
 const arrival=eastDallasArrival(buzz)||eastDallasArrival(!buzz);if(!arrival)return false;
 const {pos,dest}=arrival,axis=V.unit(V.sub(dest,pos)),yaw=Math.atan2(axis[0],axis[2]),basis=V.basis(yaw);
 const seats=Array.from({length:count},(_,n)=>mountToWorld(saffronWingOffset(n,eastDallasAssault),pos,basis,1));
 if(arrival.buzz)seats[0]=V.add(seats[0],[0,50,0]);
 if(seats.some(s=>world.some(q=>!q.dead&&dist(s,q.pos)<(q.r||0)+40)))return false;
 const group=state.next;
 for(const [n,seat] of seats.entries()){
  const e=createSaffronPatroller(eastDallasAssault,'hunter',state.next++,group,n,0,false,seat);
  Object.assign(e,{yaw,pitch:0,roll:0,cruise:!arrival.buzz,vel:V.mul(axis,arrival.buzz?75:565),
   wanderOrder:{point:dest.slice(),range:arrival.buzz?401:100}});
 }
 return true;
}
