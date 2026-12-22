'use strict';

// The fitted tractor draws one fuzzy strand to the near side of the loot,
// followed by five short arcs over its shell when the tip makes contact.
function tractorNoise(seed,clock){
 const frame=Math.floor(clock),u=smoothStep(clock-frame);
 const sample=i=>holeHash(seed+Math.imul(i,7919));
 return sample(frame)*(1-u)+sample(frame+1)*u;
}
function tractorJitter(seed,clock,radius){
 const z=2*tractorNoise(seed,clock)-1,a=2*Math.PI*tractorNoise(seed+1,clock);
 const planar=Math.sqrt(Math.max(0,1-z*z)),r=radius*Math.cbrt(tractorNoise(seed+2,clock));
 return [Math.cos(a)*planar*r,z*r,Math.sin(a)*planar*r];
}
// Acquire a tie point on the side nearest the emitter. Keep that choice
// through the one-second return as the case turns. Cast against the actual
// clasp, band and plate geometry in case something blocks the tie point.
function cratePickup(from,loot,time){
 if(!ordinarySalvage(loot)||!loot.scale||!loot.good&&!loot.repairSupply)return null;
 const size=loot.scale,finish=looseCaseFinish(loot),basis=looseCaseBasis(finish,time);
 const start=looseCaseBasis(finish,time-(1-(loot.tractor?.haul??1)));
 const direction=V.unit(V.sub(from,loot.pos));
 const [x,y,z]=start.map(b=>V.dot(direction,b));
 // Prefer the long side unless looking squarely down on a lid or end.
 const target=Math.abs(z)>.42?[Math.sign(x)*.15,Math.sign(y)*.35,Math.sign(z)*.62]:
  Math.abs(x)>Math.abs(y)?[Math.sign(x)*.87,.025,0]:[0,Math.sign(y)*.5,.16];
 const aim=mountToWorld(target,loot.pos,basis,size);
 const axis=V.unit(V.sub(aim,from));
 const mesh=Landmarks.looseCase(finish,looseCaseEnamel(loot),false);
 const hit=orientedMeshContact(mesh,loot.pos,basis,size,from,axis,dist(from,aim)+.05*size);
 if(!hit||hit.distance<.001)return null;
 const contact=V.add(from,V.mul(axis,hit.distance));
 return {contact,mesh,basis,size,axis,normal:hit.normal,reach:hit.distance};
}
function visitCrateArcs(pickup,loot,time,seed,draw){
 const {mesh,basis,contact,size,normal}=pickup;
 const tangents=basis.filter(a=>Math.abs(V.dot(a,normal))<.85);
 const up=V.unit(V.cross(tangents[0],normal)),right=V.cross(normal,up);
 // Project successive branch samples back onto the panel. A small
 // stand-off keeps the discharge clear of the painted metal at grazing angles.
 const down=V.mul(normal,-1),clock=time*15;
 for(let arm=0;arm<5;arm++){
  const n=seed+177*arm,angle=arm*Math.PI*.4+.57*tractorNoise(n,clock*.26);
  const path=V.add(V.mul(right,Math.cos(angle)),V.mul(up,Math.sin(angle)));
  const bend=V.cross(normal,path);
  const span=(.18+.4*tractorNoise(n+1,clock*.6))*size;
  let previous=contact;
  for(let j=1;j<=8;j++){
   const drift=.046*size*(tractorNoise(n+3*j,clock)-.5);
   const base=V.add(contact,V.add(V.mul(path,span*j/8),V.mul(bend,drift)));
   const start=V.add(base,V.mul(normal,.13*size));
   const hit=orientedMeshContact(mesh,loot.pos,basis,size,start,down,.16*size);
   if(!hit)break;
   const point=V.add(start,V.mul(down,hit.distance-.006*size));
   draw(previous,point,true,j);previous=point;
  }
 }
}
function visitTractorStrand(from,tip,loot,time,draw,detail=true){
 const offset=V.sub(loot.pos,from),distance=V.len(offset),travel=dist(tip,from);
 if(distance<.001||travel<.001)return;
 const axis=V.mul(offset,1/distance),radius=Math.max(0,loot.r||0)*.2;
 const pickup=travel>=distance-(loot.scale||0)*1.5?cratePickup(from,loot,time):null;
 const reach=pickup?.reach??Math.max(0,distance-radius),caught=travel>reach;
 const clock=time*30,seed=hash(loot.name||'cargo')+(loot.caseFinish??loot.burialSlot??0)*701;
 let end=caught?V.add(from,V.mul(axis,reach)):tip.slice();
 // At the very start or finish the moving tip stays within the remaining span.
 const dither=.5*Math.min(1,reach,travel);
 if(pickup)end=caught?pickup.contact:V.add(from,V.mul(pickup.axis,travel));
 else end=V.add(end,[dither*tractorNoise(seed+3,clock),dither*tractorNoise(seed+4,clock),0]);
 const span=dist(from,end),steps=Math.floor(span/5)+1;
 // A continuous disturbance travels down the field. Independent metre-wide
 // offsets every five metres made the first few spans whip across the helm.
 // Sample by distance from the socket so paying out more line never stretches it.
 const phase=time*4+(seed%29),wave=i=>tractorJitter(seed+i*13,phase,1);
 let cell=-1,left,rightSample;
 let previous=from;
 for(let i=1;i<=steps;i++){
  const reach=span*i/steps,u=reach/24,k=Math.floor(u);
  if(k!==cell){left=rightSample||wave(k);rightSample=wave(k+1);cell=k}
  const radius=Math.min(.74,reach*reach*.00065,(span-reach)*.09);
  const jitter=V.mul(V.mix(left,rightSample,smoothStep(u-k)),radius);
  const point=i===steps?end:V.add(V.mix(from,end,i/steps),jitter);
  draw(previous,point,false);
  previous=point;
 }
 if(!caught||radius<.001)return;
 if(pickup){
  if(detail)visitCrateArcs(pickup,loot,time,seed,draw);
  return pickup;
 }
 const center=V.sub(loot.pos,V.mul(axis,.3)),start=V.sub(end,center),r=V.len(start);
 if(r<.001)return;
 const normal=V.mul(start,1/r);
 const right=V.unit(V.cross(Math.abs(axis[1])>.99?[1,0,0]:[0,1,0],axis)),up=V.cross(axis,right);
 const spread=(travel-reach)/radius*.8*Math.PI;
 for(let spark=0;spark<5;spark++){
  const sparkle=seed+17011+spark*271;
  const theta=2*Math.PI*tractorNoise(sparkle,clock);
  const radial=V.add(V.mul(right,Math.cos(theta)),V.mul(up,Math.sin(theta)));
  const direction=V.add(V.mul(axis,-Math.cos(spread)),V.mul(radial,Math.sin(spread)));
  const cosine=clamp(V.dot(normal,direction),-1,1),angle=Math.acos(cosine);
  const tangent=V.unit(V.sub(direction,V.mul(normal,cosine)));
  if(V.len(tangent)<.01)continue;
  const count=Math.floor(angle/Math.acos(clamp(1-1/(2*r*r),-1,1)))+1;
  previous=end;
  for(let j=1;j<=count;j++){
   const t=angle*j/count,arc=V.add(V.mul(normal,r*Math.cos(t)),V.mul(tangent,r*Math.sin(t)));
   let point=V.add(center,arc);
   if(j<count)point=V.add(point,tractorJitter(sparkle+j*7,clock,.2));
   draw(previous,point,true);previous=point;
  }
 }
}
function queueTractorStrand(renderer,from,tip,color,owner,loot){
 const inChamber=loot.lairCell&&inLairCore();
 const hullRadius=owner===flight?pilotModelRadius():(owner.r||0);
 const detail=dist(renderer.cam.eye,loot.pos)<150;
 const contact=visitTractorStrand(from,tip,loot,worldClock,(a,b,spark,step)=>{
  const length=dist(a,b);if(length<.001)return;
  // The original fuzzy-line quad has half-width 1.25 * segment length / 4.
  // The shorter arc diamonds extend by 1.2 and use the whole half-length.
  const width=step?Math.max(.017*loot.scale,length*.41):length*(spark?.6:.3125);
  const tint=step?(step<3?'#d9e7ff':step<6?'#988df2':'#6855a3'):color;
  const ray=renderer.clipBeam({from:a,to:b,color:tint,width,filament:true,spark});
  if(!ray)return;
  const pos=V.mix(ray.from,ray.to,.5);
  // Bound the apparent width where the socket comes close to the eye.
  // Apply the same limit before either renderer builds the luminous quad.
  const depth=V.dot(V.sub(pos,renderer.cam.eye),renderer.cam.basis[2]);
  ray.width=Math.min(ray.width,Math.max(.21,depth)*renderer.lens[1]*.044);
  if(renderer.gl){renderer.rays.push(ray);return}
  const proj=renderer.project(pos);
  const body=inChamber?coreFieldOrigin:dist(pos,owner.pos)<=hullRadius?owner:dist(pos,loot.pos)<=loot.r?loot:null;
  renderer.faces.push({...ray,card:true,pos,proj,owner:body});
 },detail);
 if(contact&&detail&&renderer.glow){
  const {normal,contact:point,size}=contact;
  renderer.glow(V.add(point,V.mul(normal,.014*size)),'#bab0ff',size*(.28+.05*Math.sin(worldClock*47)));
 }
}

// The source uses a diagonal luminous streak within a diamond, fading to black
// before its corners. Rebuild that optical footprint procedurally.
function tractorQuad(ray,eye,right){
 const mid=V.mix(ray.from,ray.to,.5),along=V.mul(V.sub(ray.to,ray.from),ray.spark ? .6 : .625);
 const normal=V.cross(along,V.sub(eye,mid));
 const side=V.mul(V.len(normal)>.00001?V.unit(normal):right,ray.width);
 return [V.sub(mid,along),V.add(mid,side),V.add(mid,along),V.sub(mid,side)];
}
const tractorContours=[[.23,.055],[.18,.12],[.135,.22],[.095,.27],[.053,.33]];
function drawCanvasFilament(renderer,ray){
 const c=renderer.ctx,{width:w,height:h}=renderer.canvas;
 const [a,b,z,d]=tractorQuad(ray,renderer.cam.eye,renderer.cam.basis[0]);
 const [right,up,forward]=renderer.cam.basis,lens=renderer.lens;
 const local=v=>{const d=V.sub(v,renderer.cam.eye);return [V.dot(d,right),V.dot(d,up),V.dot(d,forward)]};
 const start=local(a),end=local(z),mid=V.mix(start,end,.5);
 const half=V.sub(end,mid),side=V.mul(V.sub(local(b),local(d)),.5);
 const left=V.sub(mid,V.mul(half,.76)),rightEdge=V.add(mid,V.mul(half,.76));
 const startTip=V.sub(mid,V.mul(half,.96)),endTip=V.add(mid,V.mul(half,.96));
 const point=v=>[w*(.5+.5*v[0]/(lens[0]*v[2])),h*(.5-.5*v[1]/(lens[1]*v[2]))];
 c.save();c.globalCompositeOperation='lighter';c.fillStyle=ray.color;
 // Nested contours approximate the same Gaussian cross section as the GPU.
 for(const [radius,opacity] of tractorContours){
  const cross=V.mul(side,radius);
  let poly=[startTip,V.add(left,cross),V.add(rightEdge,cross),endTip,V.sub(rightEdge,cross),V.sub(left,cross)];
  if(poly.some(v=>v[2]<.21)){
   const clipped=[];let previous=poly.at(-1);
   for(const v of poly){
    if((previous[2]<.21)!==(v[2]<.21))clipped.push(V.mix(previous,v,(.21-previous[2])/(v[2]-previous[2])));
    if(v[2]>=.21)clipped.push(v);previous=v;
   }
   if(clipped.length<3)continue;poly=clipped;
  }
  c.globalAlpha=opacity;c.beginPath();c.moveTo(...point(poly[0]));
  for(let i=1;i<poly.length;i++)c.lineTo(...point(poly[i]));
  c.closePath();c.fill();
 }
 c.restore();
}
