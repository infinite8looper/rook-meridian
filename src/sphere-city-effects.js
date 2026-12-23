'use strict';

// Keep each surveyed beam on its generator lamp. Two lines pass through
// the skyline, so mount those lenses farther out along the same line.
const cityGeneratorLamp=[.3018,3.11684,12.4331];
const cityBeamSockets=[
 [3242.90,.66,-720.20],[997.36,.66,2725.10],[-2377.68,.66,1703.11],
 [-3333.60,.66,-637.01],[8.60,.66,-2386.13]
].map((socket,i)=>{
 const reach=[0,0,0,705,1560][i];
 const lamp=V.sub(V.add(innerCrystals[i],cityGeneratorLamp),innerCity);
 return V.add(socket,V.mul(V.unit(V.sub(lamp,socket)),reach));
});
const cityCreationEmitter=V.add(innerCity,[-.025,-570.583,28.862]);
const cityWormhole=V.add(cityCreationEmitter,[0,10535,0]);

// Foreground fighter cues in seconds from the opening of M13_Hypergate_Scene.
// The stable wormhole starts at 37.631. Meridian carries surviving combat actors
// into the shot, so the starting position belongs to each actual ship.
const cityFighterStarts=[38.562,42.992,44.061,44.867,46.090,46.625,47.687,48.250,49.187,50.437,51.430,54.027];
function beginCityTransfer(s,epoch=s.age){
 const r=s.innerFlight;
 r.transferShips=expeditionHostiles().filter(q=>q.innerRaid!=null).map((e,i)=>{
  // If a larger battle has more survivors than the twelve authored flights,
  // continue at the final pair's spacing rather than restarting the clock.
  const extra=i-cityFighterStarts.length+1;
  const cue=extra>0?cityFighterStarts.at(-1)+extra*(cityFighterStarts.at(-1)-cityFighterStarts.at(-2)):cityFighterStarts[i];
  return {role:e.expeditionRole,start:epoch+cue-37.631,origin:e.pos.slice(),yaw:e.yaw,pitch:e.pitch||0,roll:e.roll||0};
 });
}
function advanceCityTransfer(s){
 const r=s.innerFlight;
 // Old mid-stream saves stored only each ship's last physical pose.
 if(!r.transferShips)beginCityTransfer(s);
 let finished=true;
 for(const [index,track] of r.transferShips.entries()){
  const e=expeditionShip(track.role);if(!e)continue;
  const t=clamp((s.age-track.start)/8,0,1);
  const delta=V.sub(cityWormhole,track.origin),axis=V.unit(delta);
  // Start with the existing attitude as the ship loses authority. Its drive
  // and hull turn towards the opening while the gravitational pull increases.
  const turn=smoothStep(Math.min(1,t*1.6)),travel=t*t;
  e.pos=V.mix(track.origin,cityWormhole,travel);e.vel=V.mul(delta,t/4);
  e.yaw=track.yaw+normAngle(Math.atan2(axis[0],axis[2])-track.yaw)*turn;
  e.pitch=track.pitch+(Math.asin(clamp(axis[1],-1,1))-track.pitch)*turn;
  e.roll=track.roll+(index%2?-1:1)*1.3*turn;
  if(t<1){finished=false;continue}
  effect3D('jump',e.pos,38);e.dead=true;s.lost.push(track.role);delete s.ships[track.role];
 }
 return finished;
}
function rememberCityBeamLoss(s,index){
 const r=s.innerFlight;
 (r.beamOffAt??={})[index]=r.clock;
 if(r.wormholeAt==null&&innerSupplyLosses(s)===2)r.wormholeAt=r.clock;
}
// The fallback weapon ray takes its width in screen pixels. Convert the
// surveyed metre width at the depth of this portion of the beam.
function cityEffectBeam(r,a,b,color,width){
 if(!r.gl&&r.lens){
  const depth=V.dot(V.sub(V.mix(a,b,.5),r.cam.eye),r.cam.basis[2]);
  if(depth>0)width=Math.min(2,width*r.canvas.height/(5*r.lens[1]*depth));
 }
 r.beam(a,b,color,width);
}
function drawCityTransferTrails(r,s){
 const state=s.innerFlight;
 for(const track of state.transferShips||[]){
  const ship=expeditionShip(track.role);if(!ship)continue;
  const elapsed=s.age-track.start;
  if(elapsed<=0||elapsed>=8)continue;
  const previous=Math.max(0,elapsed-.20)/8;
  cityEffectBeam(r,V.mix(track.origin,cityWormhole,previous*previous),ship.pos,'#ad9ad7',6);
  r.glow(ship.pos,'#c7b2f2',12+elapsed*2);
 }
}
function drawCityPowerBeams(r,s){
 const clock=s.innerFlight.clock;
 for(const [i,offset] of cityBeamSockets.entries()){
  const start=V.add(innerCity,offset),generator=expeditionShip('crystal'+i);
  if(generator){
   const end=V.add(generator.pos,cityGeneratorLamp);
   cityEffectBeam(r,start,end,'#b283f6',7);
   r.glow(start,'#b696ff',44);r.glow(end,'#dfc4ff',61);
   r.glow(V.mix(start,end,(clock*.38+i*.21)%1),'#d3b6ff',22);
  }else{
   const off=s.innerFlight.beamOffAt?.[i];
   if(off==null)continue;
   const t=(clock-off)/.75;if(t<0||t>=1)continue;
   const end=V.add(innerCrystals[i],cityGeneratorLamp),strength=1-t;
   cityEffectBeam(r,start,V.mix(start,end,.16*strength),'#ceacff',6*strength);
   r.glow(start,'#e7d7ff',80*strength);
  }
 }
}
function drawCityWormhole(r,s){
 const state=s.innerFlight,start=state.wormholeAt??state.opened;
 if(start==null)return;
 const age=Math.max(0,state.clock-start);
 drawCityAperture(r,age,5,9.9);
 drawCityLiftedDebris(r,age-9.9);
}
function drawCityAperture(r,age,openAt,stableAt){
 if(age<0)return;
 const eye=r.cam.eye;
 cityEffectBeam(r,cityCreationEmitter,cityWormhole,'#98ebce',10+3*Math.sin(age*3));
 r.glow(cityCreationEmitter,'#d2ffdb',160);
 if(age<openAt)return;
 const opening=clamp((age-openAt)/(stableAt-openAt),0,1),radius=200+850*smoothStep(opening);
 const basis=lookAt(cityWormhole,eye).basis;
 r.field({pos:cityWormhole,basis,radius:radius*.72,kind:'hypergate',phase:age*.85,charge:opening});
 r.glow(cityWormhole,'#95f8d9',radius*1.3);
 for(let i=0;i<16;i++){
  const angle=i*2.39996+age*.12,arc=radius*(.60+.24*Math.sin(3*angle+age*.46));
  const offset=V.add(V.mul(basis[0],arc*Math.cos(angle)),V.mul(basis[1],.88*arc*Math.sin(angle)));
  r.glow(V.add(cityWormhole,offset),i%3?'#7bdfd2':'#c2fbe7',radius*(.31+.13*Math.sin(i+age*.55)));
 }
 for(let i=0;i<2;i++){
  const reach=V.mul(basis[i],radius*(i?.50:1.15));
  cityEffectBeam(r,V.sub(cityWormhole,reach),V.add(cityWormhole,reach),'#83ccc6',3+3*opening);
  const core=V.mul(reach,.25);
  cityEffectBeam(r,V.sub(cityWormhole,core),V.add(cityWormhole,core),'#dcfff4',8+5*opening);
 }
 if(age<stableAt)return;
 r.glow(cityWormhole,'#e7fff3',radius*.51);
}
function drawCityLiftedDebris(r,age){
 if(age<0)return;
 for(let i=0;i<20;i++){
  const elapsed=age-i*.12;if(elapsed<0)continue;
  const travel=elapsed*(.14+.015*(i%5))%1;
  const theta=i*2.39996+travel*.75,spread=(80+195*(i%4))*travel;
  const pos=V.add(cityCreationEmitter,[Math.cos(theta)*spread,2350*travel,Math.sin(theta)*spread]);
  const length=19+11*(i%3);
  cityEffectBeam(r,pos,V.add(pos,[Math.cos(theta)*length*.3,length,Math.sin(theta)*length*.3]),'#bde1bb',1.8);
 }
}
function cityStreamCamera(t){
 const target=V.mix(innerCity,cityWormhole,.46),angle=.51+t*.012;
 return lookAt(V.add(target,[13500*Math.sin(angle),3100,-13500*Math.cos(angle)]),target,.99);
}
