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
function visitTractorStrand(from,tip,loot,time,draw){
 const offset=V.sub(loot.pos,from),distance=V.len(offset),travel=dist(tip,from);
 if(distance<.001||travel<.001)return;
 const axis=V.mul(offset,1/distance),radius=Math.max(0,loot.r||0)*.2;
 const reach=Math.max(0,distance-radius),caught=travel>reach;
 const clock=time*30,seed=hash(loot.name||'cargo')+(loot.caseFinish??loot.burialSlot??0)*701;
 let end=caught?V.add(from,V.mul(axis,reach)):tip.slice();
 // At the very start or finish the moving tip stays within the remaining span.
 const dither=.5*Math.min(1,reach,travel);
 end=V.add(end,[dither*tractorNoise(seed+3,clock),dither*tractorNoise(seed+4,clock),0]);
 const span=dist(from,end),steps=Math.floor(span/5)+1;
 let previous=from;
 for(let i=1;i<=steps;i++){
  const point=i===steps?end:V.add(V.mix(from,end,i/steps),tractorJitter(seed+i*13,clock,Math.min(1,span*.2)));
  draw(previous,point,false);
  previous=point;
 }
 if(!caught||radius<.001)return;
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
 visitTractorStrand(from,tip,loot,worldClock,(a,b,spark)=>{
  const length=dist(a,b);if(length<.001)return;
  // The original fuzzy-line quad has half-width 1.25 * segment length / 4.
  // The shorter arc diamonds extend by 1.2 and use the whole half-length.
  const ray=renderer.clipBeam({from:a,to:b,color,width:length*(spark ? .6 : .3125),filament:true,spark});
  if(!ray)return;
  if(renderer.gl){renderer.rays.push(ray);return}
  const pos=V.mix(ray.from,ray.to,.5),proj=renderer.project(pos);
  const body=inChamber?coreFieldOrigin:dist(pos,owner.pos)<=hullRadius?owner:dist(pos,loot.pos)<=loot.r?loot:null;
  renderer.faces.push({...ray,card:true,pos,proj,owner:body});
 });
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
