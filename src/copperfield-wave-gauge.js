'use strict';
// A moored wave recorder in Copperfield's industrial channel. Model dimensions
// are metres in the same surveyed water plane used by the crossing aircraft.
const copperfieldGaugeAnchor=[(643-520)*8/(209-148),4120/(209-148)];
function copperfieldWakeElevation(w,x,y){
 const wake=w.wake;
 if(!wake?.elevation||!wake.active)return 0;
 const col=(x*w.sx-w.x)*wake.width/w.width-.5,row=(y*w.sy-w.y)*wake.height/w.height-.5;
 const ix=Math.floor(col),iy=Math.floor(row);
 if(ix<0||iy<0||ix+1>=wake.width||iy+1>=wake.height)return 0;
 const f=col-ix,g=row-iy,i=iy*wake.width+ix,a=wake.elevation;
 const near=a[i]+f*(a[i+1]-a[i]),far=a[i+wake.width]+f*(a[i+wake.width+1]-a[i+wake.width]);
 return near+g*(far-near);
}
function copperfieldGaugePose(w,time){
 const route=harborAirRoutes['art/horizon-industrial.webp'],[x,z]=copperfieldGaugeAnchor;
 const eye=harborParallax(w.lift,z);
 if(z-eye[2]<5||eye[1]>(z-eye[2])*.45)return null;
 const support=(dx,dz)=>{
  const [u,v]=harborAirPhoto(route,V.sub([x+dx,0,z+dz],eye)),wave=[];
  portWaterWave(u,v,time,w.survey,w.pw*.5,w.phase,wave);
  return .026*wave[1]+copperfieldWakeElevation(w,u,v);
 };
 // Four waterline supports integrate over the diameter of the float. The
 // mooring fixes its horizontal station while the pontoon follows the crest.
 const r=.70,port=support(-r,0),starboard=support(r,0),near=support(0,-r),far=support(0,r);
 const height=(port+starboard+near+far)*.25;
 const right=V.unit([1,(starboard-port)/(2*r),0]),up=V.unit([-(starboard-port)/(2*r),1,-(far-near)/(2*r)]);
 return {route,center:V.sub([x,height,z],eye),axes:[right,up,V.cross(right,up)]};
}
function buildCopperfieldGauge(){
 const points=[],faces=[],salt=seeded('Copperfield tide recorder'),sun=V.unit([.80,.38,.46]);
 const brass=[156,126,73],paint=[165,123,59],rust=[94,67,47],iron=[78,76,65],rubber=[55,55,51],glass=[202,155,82];
 function vertex(p){points.push(p);return points.length-1}
 function face(ids,color){
  const [a,b,c]=ids.map(i=>points[i]),normal=V.unit(V.cross(V.sub(b,a),V.sub(c,a)));
  const light=.67+.38*Math.max(0,V.dot(normal,sun))+.12*salt();
  faces.push({ids,ink:'rgb('+color.map(v=>Math.round(v*light)).join(',')+')'});
 }
 function join(a,b,color){
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;face([a[i],b[i],b[j],a[j]],color)}
 }
 function ring(radius,y){
  return Array.from({length:20},(_,i)=>{const a=2*Math.PI*i/20;return vertex([radius*Math.cos(a),y,radius*Math.sin(a)])});
 }
 function strut(from,to,radius,color){
  const axis=V.unit(V.sub(to,from)),u=V.unit(V.cross(axis,Math.abs(axis[1])>.85?[0,0,1]:[0,1,0])),v=V.cross(u,axis);
  const end=p=>Array.from({length:5},(_,i)=>{
   const angle=i*2*Math.PI/5;
   return vertex(V.add(p,V.add(V.mul(u,radius*Math.cos(angle)),V.mul(v,radius*Math.sin(angle)))));
  });
  join(end(from),end(to),color);
 }
 let previous=ring(.60,0);
 for(const [r,y,color] of [[.75,.10,rust],[.79,.14,rubber],[.79,.23,rubber],[.74,.26,iron],[.64,.46,paint],
  [.63,.49,brass],[.47,.56,paint],[.24,.56,iron],[.19,.66,rust],[.15,.67,iron],
  [.15,1.20,iron],[.16,1.24,brass],[.16,1.43,[191,185,163]],[.15,1.46,iron],
  [.15,1.59,paint],[.25,1.63,iron],[.22,1.68,brass],[.15,1.70,iron],[.15,1.83,glass],[.20,1.87,iron],[.06,1.95,iron]]){
  const next=ring(r,y);join(previous,next,color);previous=next;
 }
 for(const side of [-1,1]){
  strut([side*.48,.50,-.16],[side*.10,1.40,-.04],.035,iron);
  strut([side*.46,.52,.18],[side*.10,1.40,.04],.035,rust);
  strut([side*.13,.38,-.58],[side*.13,.92,-.27],.024,brass);
 }
 for(let i=0;i<4;i++){const y=.44+i*.13,z=-.55+i*.077;strut([-.13,y,z],[.13,y,z],.023,iron)}
 // The offset telemetry whip and the guards around the amber lens remain
 // visible against the channel when the bright shoulder disappears in glare.
 strut([.35,.51,.12],[.33,1.68,.12],.035,rust);strut([.33,1.68,.12],[.30,2.12,.12],.014,iron);
 for(let k=0;k<4;k++){
  const x=.17*Math.cos(k*Math.PI/2),z=.17*Math.sin(k*Math.PI/2);
  strut([x,1.66,z],[x,1.88,z],.016,iron);
 }
 return {points,faces};
}
let copperfieldGaugeMesh;
function gaugeSurface(pose,x,z){
 const up=pose.axes[1],c=pose.center;
 return c[1]-(up[0]*(x-c[0])+up[2]*(z-c[2]))/up[1];
}
function drawGaugeFaces(g,pose,water,time){
 const mesh=copperfieldGaugeMesh??=buildCopperfieldGauge(),view=[];
 for(const p of mesh.points){
  const world=mountToWorld(p,pose.center,pose.axes,1),[x,y,z]=world;
  if(!water){view.push([...harborAirPhoto(pose.route,world),z]);continue}
  const surface=gaugeSurface(pose,x,z),depth=Math.max(0,y-surface),[u,v]=harborAirPhoto(pose.route,[x,surface-depth,z]);
  const wave=[];portWaterWave(u,v,time,water.survey,water.pw*.5,water.phase,wave);
  sampleHarborWake(water,u*water.sx-water.x,v*water.sy-water.y,wave);
  const spread=Math.min(1,depth*.8);view.push([u+wave[0]*spread,v+.55*wave[1]*spread,z]);
 }
 const visible=[];
 for(const face of mesh.faces){
  const [a,b,c]=face.ids.map(i=>view[i]);
  const signed=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  if(water?signed>=0:signed<=0)continue;
  visible.push({face,z:(a[2]+b[2]+c[2])/3});
 }
 visible.sort((a,b)=>b.z-a.z);
 for(const {face} of visible){
  g.fillStyle=face.ink;g.beginPath();
  face.ids.forEach((i,n)=>{const p=view[i];if(n)g.lineTo(p[0],p[1]);else g.moveTo(p[0],p[1])});
  g.closePath();g.fill();
 }
}
function paintCopperfieldGauge(g,pose){drawGaugeFaces(g,pose,null,0)}
function paintCopperfieldGaugeWater(g,water,pose,time){
 const silhouette=[[-.72,0,0],[-.77,.18,0],[-.60,.48,0],[-.15,1.40,0],[-.14,1.86,0],[0,1.93,0],[.14,1.86,0],[.15,1.40,0],[.60,.48,0],[.77,.18,0],[.72,0,0]];
 const vertices=silhouette.map(p=>{
  const world=mountToWorld(p,pose.center,pose.axes,1),[x,,z]=world;
  return [...harborAirPhoto(pose.route,world),harborAirPhoto(pose.route,[x,gaugeSurface(pose,x,z),z])[1]];
 });
 paintHarborCastShadow(g,water,vertices);
 g.save();g.globalAlpha=.32;drawGaugeFaces(g,pose,water,time);g.restore();
}
