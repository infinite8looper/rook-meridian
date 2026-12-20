import {doctorFinish04} from './doctor-pigment.mjs';
import {step,bell} from './doctor-hands.mjs';
import {doctorShirtMaps} from './doctor-shirt-pigment.mjs';
import {lowerFinish,lowerMaps,lined} from './doctor-lower-pigment.mjs';
import {shadeHand,shadeNeck,handMaps} from './doctor-hands-pigment.mjs';

// Derive display groups from the one continuous 08 surface. Use the
// actual arm tags. The thumb overlaps the thigh's range of X positions.
export function doctorDisplay(model){
 const [body,...others]=model;
 const skin={...body,triangles:[]},hand={...body,kind:'hand08',triangles:[]};
 for(const t of body.triangles){
  const arm=t.every(i=>body.areas[i].endsWith('arm')&&body.vertices[i][1]<940);
  (arm?hand:skin).triangles.push(t);
 }
 const blank={...skin,vertices:[],triangles:[]};
 const shirt=others.filter(m=>m.group==='upper');
 const inside=shirt.filter(m=>m.layer==='shell'||m.name==='Stand collar').map(m=>({
  ...m,inside:true,triangles:m.triangles.filter(t=>m.vertices[t[0]][1]>1410).map(([a,b,c])=>[a,c,b])
 }));
 const pieces=[hand,...others.filter(m=>!m.group),...lined(shirt),...inside,
  ...lined(others.filter(m=>m.group==='lower'))];
 const prepared=pieces.map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=lo.map(x=>-x);
  for(const p of m.vertices)for(let i=0;i<3;i++){
   lo[i]=Math.min(lo[i],p[i]);hi[i]=Math.max(hi[i],p[i]);
  }
  const corners=Array.from({length:8},(_,n)=>lo.map((x,j)=>n&(1<<j)?hi[j]:x));
  return {m,corners};
 });
 return (enabled,show,w,h,drag=false)=>{
  // Index zero is reserved for the fitted body, even when hidden.
  const meshes=[enabled('base')?skin:blank];
  for(const [i,{m,corners}] of prepared.entries()){
   if(!enabled(m.control||m.layer)||m.parent&&!enabled(m.parent))continue;
   if(drag&&(m.fibre&&m.control!=='brows'&&m.control!=='ends'&&i%6||
     ['thread','seam','lightThread'].includes(m.kind)))continue;
   // Retain complete scalp occluders for the nape contact field.
   if(m.control!=='mass'){
    const p=corners.map(show);
    if(p.every(a=>a[0]<0)||p.every(a=>a[0]>w)||p.every(a=>a[1]<0)||p.every(a=>a[1]>h))continue;
   }
   meshes.push(m);
  }
  return meshes;
 };
}

export function bodyRegion(m,x,y){
 if(m.kind==='hand08')return y<=865?'hand':'covered';
 if(m.kind==='skin')return y>=1430&&(y>=1500||Math.abs(x)<94)?'head':'covered';
 return m.group||'portrait';
}

export function standingFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C,scale=1){
 if(!textured||!sheets.face||!sheets.body||!sheets.rear)return;
 const dyes=sheets.doctorUniform??={maps:lowerMaps(sheets),jacketMaps:doctorShirtMaps(sheets),skin:handMaps(sheets)};
 const lower=meshes.findIndex(m=>m.group==='lower');
 const cloth=depth.slice(),head=depth.slice(),raw=new Uint8Array(depth.length);
 const hasCuff=meshes.some(m=>m.layer==='shell');
 const rgb=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const zone=bodyRegion(m,x,y);
  if(!m.group)cloth[i]=0;
  if(zone==='head')raw[i]=pixels[4*i];
  if(zone==='portrait'||zone==='head')continue;
  head[i]=0;
  if(zone!=='hand')continue;
  const j=i*4,fore=z-(x>0?43:25);
  shadeHand(dyes.skin,meshes[0],x,y,z,pixels[j]/132,true,rgb,tmp);
  // Remove the baked cuff attenuation when inspecting a bare wrist.
  const factor=hasCuff?1:1/(1-.25*step((y-834-.086*fore)/23));
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c]*factor;
 }
 doctorFinish04(meshes,pixels,ids,xyz,head,w,h,sheets,views,true,S,C);
 lowerFinish(dyes,lower<0?meshes.length:lower,scale)(meshes,pixels,ids,xyz,cloth,w,h);
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i;
  if(m.inside)for(let c=0;c<3;c++)pixels[j+c]*=.44;
  if(ids[i]||!head[i])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(y>=1546)continue;
  for(let c=0;c<3;c++)rgb[c]=pixels[j+c];
  // The profile runs obliquely from behind the ear into the throat.
  // Spread the material transition through that volume to avoid a
  // straight line across the side of the neck under the ear.
  const side=step((Math.abs(x)-22)/23);
  const slope=side*(.28*(z-4)+4*bell((z+13)/16));
  shadeNeck(dyes.skin,x,y+slope,z,raw[i]/132,rgb,tmp);
  const blend=1-side*step((y+slope-1493)/40);
  for(let c=0;c<3;c++)rgb[c]=pixels[j+c]+blend*(rgb[c]-pixels[j+c]);
  for(let c=0;c<3;c++)pixels[j+c]=rgb[c];
 }
 dressLight(meshes,pixels,ids,xyz,depth,w,h,scale);
}

// Add soft contact around the open collar, palm creases and folded
// edges. Use opposing samples at two radii so a sloping flat surface
// does not cast a shadow on itself. Estimate the depth gap in fit units.
export function dressLight(meshes,pixels,ids,xyz,depth,w,h,scale){
 const offsets=[];
 for(const r of [3,9]){
  const d=Math.max(1,Math.round(scale*r)),k=Math.max(1,Math.round(.71*d));
  for(const t of [d,d*w,k*(w+1),k*(w-1)])offsets.push([t,r]);
 }
 const bun=meshes.some(m=>m.control==='mass');
 const collar=meshes.some(m=>m.name==='Stand collar');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x),j=4*i;
  const zone=bodyRegion(m,x,y);
  if(m.kind==='hair'){
   // The knot rolls towards the crown. Catch the raised locks close
   // to its upper edge and leave the tucked underside in shadow.
   const top=step((y-1582)/113);
   const roll=bell((y-1596-.008*x*x)/19)*step((-z-56)/28);
   const temple=bell((y-1606+.24*(z-9))/14)*step((a-45)/22)*bell((z-4)/55);
   const light=.93+.09*top+.23*roll+.14*temple;
   const edge=m.fibre?(.23+.77*step((m.tone-.79)/.5)):0;
   const glow=edge*(10*top+26*roll+23*temple);
   for(let c=0;c<3;c++)pixels[j+c]=pixels[j+c]*light+glow;
   continue;
  }
  if(zone==='head'&&y<1564){
   const underEar=step((a-23)/23)*bell((y-1530+.21*z)/24)*bell((z-2)/46);
   const pore=Math.sin(47.132*x+51.622*y+75.213*z)*46210;
   const salt=9*(pore-Math.floor(pore)-.5);
   const temple=step((a-22)/20)*bell((y-1529)/37);
   const chin=bell((y-1511+.001*x*x)/12)*step((z-18)/46);
   const shade=bun?step((-z-29)/32)*step((y-1480)/46)*step((1562-y)/29):0;
   const fold=collar?step((1499-.22*z-y)/19):0;
   const factor=1-.28*chin-.39*shade-.27*fold-.123*underEar;
   for(let c=0;c<3;c++)pixels[j+c]=pixels[j+c]*factor+salt*temple;
  }
  if(!m.group&&zone!=='hand')continue;
  const here=1/depth[i];
  const column=i%w;
  let total=0;
  for(let k=0;k<offsets.length;k++){
   const [d,r]=offsets[k];
   const edge=Math.min(d%w,w-d%w);
   if(column<edge||column>=w-edge)continue;
   const p=depth[i+d],q=depth[i-d];
   const f=p?here-1/p:0,b=q?here-1/q:0;
   if(f<0&&b<0)continue;
   const bias=Math.min(1,Math.max(0,(f+b-.21*r)/(1.34*r)));
   total+=bias*Math.min(1,52/Math.max(1,f,b));
  }
  const palm=zone==='hand'?step((229-a)/20):0;
  const relief=1-Math.min(.44,total*(zone==='hand'?.085:.054));
  const shade=zone==='hand'?1-.12*palm-.08*step((786-y)/45):1.04;
  for(let c=0;c<3;c++)pixels[j+c]*=relief*shade;
 }
}
