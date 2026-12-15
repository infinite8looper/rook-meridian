'use strict';

// The mine controller runs before IVP's velocity damping. Ejection and sideways
// drift stay in the velocity vector when a mine starts following a surface.
const minePhysicsStep=1/66;
function beginRetailMineStep(mine,spec,point){
 const dt=minePhysicsStep;
 const vel=mine.vel||[0,0,0],drag=spec.drag/(spec.mass??.1)*dt;
 let pushed=vel;
 if(point){
  const axis=V.unit(V.sub(point,mine.pos)),along=V.dot(vel,axis);
  if(along<spec.speed){
   const gain=Math.min(spec.speed-along,spec.speed,spec.accel<0?Infinity:spec.accel*dt);
   pushed=V.add(vel,V.mul(axis,(along+gain)*drag+gain));
  }
 }
 mine.vel=V.mul(pushed,drag<.9?1-drag:Math.exp(-drag));
 mine.motionLeft=dt;
}
function advanceMinePosition(mine,dt){
 mine.pos=V.add(mine.pos,V.mul(mine.vel,dt));
 mine.motionLeft=Math.max(0,mine.motionLeft-dt);
}
function coastRetailMine(mine,spec,elapsed){
 for(let left=elapsed;left>1e-10;){
  if(!(mine.motionLeft>1e-10))beginRetailMineStep(mine,spec,null);
  const dt=Math.min(left,mine.motionLeft);advanceMinePosition(mine,dt);left-=dt;
 }
}

function closestMineTriangle(p,face){
 const [a,b,c]=face,normal=V.cross(V.sub(b,a),V.sub(c,a)),normalSq=V.dot(normal,normal);
 let inside=normalSq>1e-18,closest=null,best=Infinity;
 for(let i=0;i<3;i++){
  const start=face[i],edge=V.sub(face[(i+1)%3],start),q=V.sub(p,start);
  if(V.dot(V.cross(edge,q),normal)<0)inside=false;
  const t=clamp(V.dot(q,edge)/(V.dot(edge,edge)||1),0,1),pt=V.add(start,V.mul(edge,t)),gap=V.sub(pt,p),squared=V.dot(gap,gap);
  if(squared<best){closest=pt;best=squared}
 }
 return inside?V.sub(p,V.mul(normal,V.dot(V.sub(p,a),normal)/normalSq)):closest;
}

function closestMineMesh(mesh,pos,axes,scale,origin,limit){
 const local=axes.map(axis=>V.dot(V.sub(origin,pos),axis)/scale);
 let best=(limit/scale)**2,point=null;
 function bounds(node){
  let squared=0;
  for(let i=0;i<3;i++){
   const delta=Math.max(node.lo[i]-local[i],local[i]-node.hi[i],0);squared+=delta*delta;
  }
  return squared;
 }
 function visit(node){
  if(node.faces){
   for(const face of node.faces){
    if(bounds(face)>best)continue;
    const pt=closestMineTriangle(local,face),delta=V.sub(pt,local),sq=V.dot(delta,delta);
    if(sq<=best){best=sq;point=pt}
   }
  }else{
   let [near,far]=node.children,first=bounds(near),second=bounds(far);
   if(second<first){[near,far]=[far,near];[first,second]=[second,first]}
   if(first<=best)visit(near);
   if(second<=best)visit(far);
  }
 }
 const tree=contactTree(mesh);
 if(bounds(tree)<=best)visit(tree);
 return point?mountToWorld(point,pos,axes,scale):null;
}

// Build the real target surfaces once for all physics steps in this flight
// frame. Translation is sampled from the same motion used by ordinary shots.
function retailMineBodies(mine,spec,dt,pilotFrom){
 const bodies=[],travel=(V.len(mine.vel||[0,0,0])+spec.speed)*dt,range=spec.seek+travel;
 function collect(e){
  if(e.dead||e.docked||e===mine)return;
  const pilot=e===flight,planet=e.kind==='planet',port=!pilot&&hasFixedBerth(e);
  // Rook renders jump holes as fields. Retail jump holes have phantom_physics
  // and the intruder filter skips other phantoms. Loot, rocks and ordnance
  // likewise cannot supply a seeking point.
  if(!pilot&&!port&&!isFlightVessel(e)&&!e.oreAid&&!e.surveySite&&!e.surveyRecorder&&!isBorderHardware(e)&&
     !hasStrikeGeometry(e)&&!['station','gate','lane','wreck','beacon','enemy','traffic','escort'].includes(e.kind))return;
  const start=(pilot?pilotFrom:vesselStepOrigins?.get(e))||e.pos,move=V.sub(e.pos,start);
  const bound=pilot?pilotModelRadius()+6:port?berthOuterRadius(e):hasStrikeGeometry(e)?strikeRadius(e):vesselReach(e);
  if(dist(mine.pos,e.pos)>range+bound+V.len(move))return;
  const parts=[];
  const mesh=(mesh,pos,basis,scale)=>{parts.push({mesh,pos,basis,scale})};
  if(planet){
   const berth=berthFrame(e);
   if(e.planetRing)planetRingParts(e,berth,(key,build,pos,basis,scale)=>mesh(build(),pos,basis,scale));
   else if(berth.mesh)mesh(berth.mesh(),berth.mouth,berth.basis,berth.scale);
  }else{
   visitGuidedFuseBody(e,mesh,(pos,radius)=>{parts.push({pos,radius})});
   if(!parts.length&&e.kind==='beacon'&&!e.mission)parts.push({pos:e.pos,radius:e.r});
  }
  if(parts.length)bodies.push({entity:e,move,parts});
 }
 collect(flight);
 for(const e of flightActors())collect(e);
 return bodies;
}

function nearestMineSurface(bodies,mine,range,fraction,time){
 let nearest=null,best=range;
 for(const {entity,move,parts} of bodies){
  if(mineOwnerSafe(mine,entity,time))continue;
  const offset=V.mul(move,1-fraction),pos=V.add(mine.pos,offset);
  for(const part of parts){
   let point;
   if(part.mesh)point=closestMineMesh(part.mesh,part.pos,part.basis,part.scale,pos,best);
   else{
    const offset=V.sub(pos,part.pos),length=V.len(offset);
    point=length<=part.radius?pos:V.add(part.pos,V.mul(offset,part.radius/length));
   }
   if(!point)continue;
   const distance=dist(pos,point);
   if(distance<best||!nearest&&distance===best){
    nearest={point:V.sub(point,offset),distance};best=distance;
   }
  }
 }
 return nearest;
}

// Catch a fast crossing between two samples. Require entry into the open
// trigger volume; a path that only touches its boundary passes through.
function mineContactFraction(bodies,mine,start,end,radius,fromFraction,toFraction,time){
 let best=null;
 for(const {entity,move,parts} of bodies){
  if(mineOwnerSafe(mine,entity,time))continue;
  const a=V.add(start,V.mul(move,1-fromFraction)),b=V.add(end,V.mul(move,1-toFraction)),delta=V.sub(b,a),length=V.len(delta);
  if(length<1e-8)continue;
  for(const part of parts){
   let fraction;
   if(part.mesh){
    const hit=sweepHullSphere(part.mesh,part.pos,V.sub(part.pos,delta),part.basis,part.scale,a,radius);
    if(!hit)continue;
    fraction=hit.distance/length;
   }else{
    const t=clamp(V.dot(V.sub(part.pos,a),delta)/(length*length),0,1);
    if(dist(V.mix(a,b,t),part.pos)>=part.radius+radius)continue;
    fraction=guidedSphereFraction(a,b,part.pos,radius+part.radius);
   }
   if(fraction!==null&&fraction<1&&(best===null||fraction<best))best=fraction;
  }
 }
 return best;
}

function guideRetailMine(mine,spec,active,pilotFrom=null,frame=active){
 if(!(active>0))return;
 const bodies=retailMineBodies(mine,spec,frame,pilotFrom),startTime=simTime-frame;
 if(!bodies.length){coastRetailMine(mine,spec,active);return}
 for(let elapsed=0;elapsed<active-1e-10;){
  const time=startTime+elapsed,fromFraction=elapsed/frame,safeLeft=mine.safeUntil-time;
  const nearest=nearestMineSurface(bodies,mine,spec.seek,fromFraction,time);
  if(nearest&&nearest.distance<spec.trigger){detonateMine(mine,{playerFrom:pilotFrom,fraction:fromFraction,time});return}
  if(!(mine.motionLeft>1e-10))beginRetailMineStep(mine,spec,nearest?.point);
  const dt=Math.min(mine.motionLeft,active-elapsed,safeLeft>1e-10?safeLeft:Infinity),toFraction=(elapsed+dt)/frame;
  const start=mine.pos;advanceMinePosition(mine,dt);
  const fraction=mineContactFraction(bodies,mine,start,mine.pos,spec.trigger,fromFraction,toFraction,time);
  if(fraction!==null){
   mine.pos=V.mix(start,mine.pos,fraction);
   detonateMine(mine,{playerFrom:pilotFrom,fraction:fromFraction+(toFraction-fromFraction)*fraction,time:time+dt*fraction});return;
  }
  elapsed+=dt;
 }
}
