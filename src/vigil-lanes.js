'use strict';

// Li04 uses the original flight coordinates on both sides of the carrier dispatch.
const texasLanes=[
 {from:'gate:New York',to:'Houston',yaw:-159,first:1,rings:[[13502,-88298],[16184,-81295],[18867,-74291],[21549,-67287],[24232,-60283],[26914,-53279],[29597,-46275],[32279,-39271],[34962,-32267],[37644,-25263],[40326,-18260]]},
 {from:'Houston',to:'gate:Bering',yaw:-135,first:12,rings:[[42932,-13999],[48276,-8738],[53620,-3476],[58965,1786],[64309,7048],[69654,12310],[74998,17572],[80342,22834]]},
 {from:'Houston',to:'gate:Hudson',yaw:170,first:20,rings:[[40306,-13134],[39013,-5746],[37720,1641],[36427,9029],[35134,16417],[33842,23804],[32549,31192],[31256,38580],[29963,45968],[28670,53355],[27377,60743],[26085,68131],[24792,75519],[23499,82906]]}
];
function placeTexasLanes(restore,arrival){
 if(p.system!=='Texas')return;
 if(!p.texasLaneSurvey){
  if(!texasCivilianFlight()||restore&&!arrival&&!p.port||!(p.slot==='free'||p.ferryCrossed||p.chapter>=13))return;
  p.texasLaneSurvey=1;
 }
 placeSurveyPorts([['gate:New York',12436,-91073,-160],['gate:Bering',82875,25331,45],['gate:Hudson',22864,86710,-10],
  ['hole:New York',-4198,-65117,180],['hole:California',-44213,-13052,-120],['hole:Hudson',-2939,71820,0],
  ['Houston',45697,-18496,0],['LPI Huntsville',42208,-21538,-40],['LPI Sugarland',40730,18549,0],
  ['Battleship Atchafalaya',39989,-15661,0],['Beaumont Base',-2157,-48423,0]]);
 const port=laneRoutePort('Houston');port.r=port.scale=4000;port.landingRing=[41931,0,-16544];port.texture='desert';
}
// The released ring puts its two traffic channels above and below the chart fix.
// LaneAction selects HpRightLane for next_ring and HpLeftLane for prev_ring.
const texasLaneSockets={next:[-.030884,251.99377,-.278965],previous:[1.460571,-254.50851,-.279148]};
function texasLaneBore(ring,axis){
 const basis=V.basis(ring.yaw);
 const socket=V.dot(axis,basis[2])<0?texasLaneSockets.next:texasLaneSockets.previous;
 return mountToWorld(socket,ring.pos,basis,1);
}
function texasLaneApproach(ring,from){
 const exit=coupledExit(ring,V.sub(ring.pos,from));
 return texasLaneBore(ring,V.sub(exit.pos,ring.pos));
}
// Flight dimensions are normalised to the 250 m scale used to draw each frame.
function buildTexasRelay({mesh,box,tube}){
 const m=mesh();
 for(const socket of Object.values(texasLaneSockets)){
  const y=socket[1]/250;
  const corners=[[-.60,-.795],[.60,-.795],[.80,-.59],[.80,.59],[.60,.795],[-.60,.795],[-.80,.59],[-.80,-.59]];
  const lip=corners.map(([x,h])=>[x*.84,y+h*.84,0]);
  for(let i=0;i<corners.length;i++){
   const [x,h]=corners[i],[u,v]=corners[(i+1)%8],a=[x,y+h,0],b=[u,y+v,0];
   tube(m,a,b,.035,.035,'#789199',6);
   tube(m,lip[i],lip[(i+1)%8],.023,.023,'#a1bdc1',6);
   tube(m,a,lip[i],.032,.048,'#414f5a',6);
  }
  for(const x of [-.60,.60])for(const dy of [-.594,.594]){
   box(m,[x,y+dy,0],[.12,.12,.24],'#536974');
   for(const side of [-1,1])box(m,[x,y+dy,side*.128],[.06,.06,.016],side*Math.sign(y)<0?'#8be39a':'#e8786b',.8);
  }
 }
 for(const x of [-.42,.42])box(m,[x,0,0],[.11,.55,.12],'#465963');
 return m;
}
function drawTexasRelay(e,r,t){
 if(dist(r.cam.eye,e.pos)>13000)return;
 const b=V.basis(e.yaw),field=gateFieldState(e,t);
 r.mesh('texas-double-relay',Landmarks.texasRelay,e.pos,e.scale,b);
 for(const socket of Object.values(texasLaneSockets)){
  const pos=mountToWorld(socket,e.pos,b,1);
  if(!field.offline)r.field?.({...field,pos,radius:143});
 }
}
function queueTexasWingLane(entry,exit){
 for(const role of ['kade','ward']){
  const wing=expeditionShip(role);if(!wing)continue;
  wing.pendingLane={...escortLaneMarker(entry),exitIndex:exit.gridIndex};
 }
}

function saveTexasLaneFlight(){
 if(p.system!=='Texas'||!p.texasLaneSurvey){delete p.texasRings;delete p.texasRide;return}
 const damaged=world.filter(e=>e.texasRing&&e.laneHull!=null&&e.laneHull<180);
 if(damaged.length)p.texasRings=damaged.map(e=>({key:gridKey(e),hull:e.laneHull,remaining:Math.max(0,(e.disabledUntil||0)-simTime)}));
 else delete p.texasRings;
 if(p.mission?.expeditionState?.vigilDeparture){delete p.texasRide;return}
 if(!transit?.lane||!transit.e.texasRing||transit.formation){delete p.texasRide;return}
 const {e,gate,...motion}=transit;
 p.texasRide={ring:gridKey(e),motion,velocity:flight.vel.slice()};
}
function restoreTexasRings(){
 if(p.system!=='Texas'||!p.texasLaneSurvey)return;
 for(const record of p.texasRings||[]){
  const ring=gridRing(record.key);if(!ring?.texasRing)continue;
  ring.laneHull=record.hull;ring.disabledUntil=record.remaining>0?simTime+record.remaining:0;
 }
}
function resumeTexasLaneFlight(){
 const saved=p.texasRide;
 if(!saved||p.system!=='Texas'||p.port)return;
 const e=gridRing(saved.ring);if(!e?.texasRing)return;
 transit={...saved.motion,e,gate:e.id};flight.vel=saved.velocity.slice();flight.speed=V.len(flight.vel);flight.boost=true;
}
