import {depthField} from './cast-strands.mjs';
import {clothRay} from './tailor-twill.mjs';
import {grid} from './tailor-coat.mjs';
import {crossings} from './cast-crossings.mjs';
import {ease as s,bell as g} from './port-watch-shirt.mjs';

export function originalPiece({control,parent,...part}){return part}

// The standing rear painting and both standing profiles show a short dark strap
// behind each ear returning to the lower chin buckle. Keep the old
// sling, yoke and vest intact and give each added component a return.
export function refineAssembly(model){
 const shell=model.find(m=>m.kind==='quilt');
 function plate(label,kind,n,m,at,head=false,flip=false){
  function surface(name,w,h,f,invert){
   const control=head?'nape':'trim',layer=head?'wardrobe':'coat';
   const piece={...grid(name,kind,layer,w,h,f,invert),addition:true,control,parent:head?'ends':'coat'};
   for(const p of piece.vertices)for(let k=0;k<3;k++)p[k]=+p[k].toFixed(4);
   model.push(piece);
  }
  surface(label,n,m,(u,v)=>at(u,v,1),flip);
  surface(label+' back',n,m,(u,v)=>at(u,v,0),!flip);
  for(const e of [0,1]){
   surface(label+' edge '+e,m,1,(v,t)=>at(e,v,t),!!e===flip);
   surface(label+' turn '+e,n,1,(u,t)=>at(u,e,t),!!e!==flip);
  }
 }
 const skin=model[0];
 const radial=depthField({...skin,vertices:skin.vertices.map(([x,y,z])=>
  [85*Math.atan2(x,12-z),y,Math.hypot(x,z-12)])},([a,y])=>Math.abs(a)<213&&y>1512&&y<1580);
 const sling=(u,v,t)=>{
  const a=2.102*(1-2*u),y=1553+16.8*v-12.5*s((Math.abs(a)-.52)/1.41);
  let r=radial(85*a,y);
  for(const off of [-4,-2,2,4])r=Math.max(r,radial(85*a+off,y)-.125*off*off);
  r+=1.82+3.24*t+1.43*Math.sin(v*Math.PI);
  return [r*Math.sin(a),y,12-r*Math.cos(a)];
 };
 plate('Nape web','band',160,14,sling,true);
 // The ribbed dark neckline is behind the storm collar. Trace the
 // front neck on the single fitted surface to clear its moving contour.
 const face=depthField(skin);
 plate('Ribbed neck','inner',48,22,(u,v,t)=>{
  const x=(u-.5)*98,y=1432+v*(36.9+14.1*(x/49)**2);
  const tuck=10.8*s((1454-y)/13)*s((17-Math.abs(x))/6);
  return [x,y,face(x,y)+2.38+(4.22+tuck)*t+.84*Math.sin(Math.PI*v)];
 });
 // The portrait opening sits above the front zipper and tapers
 // into the shoulder line. Roll a second band up inside the 05 yoke.
 const trace=clothRay(skin);
 plate('Collar roll','collar',170,32,(u,v,t)=>{
  const a=.18+(2*Math.PI-.36)*u;
  const h=1480+49*s((.97-Math.cos(a))/1.73)-7.2*g((Math.cos(a)-.992)/.061);
  const y=h-29.2*(1-v),d=2.1+t*(8.29+1.2*Math.sin(v*Math.PI)+1.51*g((v-.89)/.096));
  return trace(0,y,-5,Math.sin(a),Math.cos(a),d);
 });
 for(const side of [1,-1]){
  const label=side>0?'Right ':'Left ';
  const edge=depthField({...shell,vertices:shell.vertices.map(([x,y,z])=>[z,y,x*side])},([z,y,a])=>a>82&&a<169);
  // Follow the side band through the frame and under each roller.
  // Add the missing folded-back bearing surface below the buckle.
  const fold=(u,v,t)=>{
   const z=37.3+50.1*u,y=1077.5+37.7*v;
   const turn=2*g((u-.131)/.109)+2*g((u-.897)/.133);
   return [side*(edge(z,y)+3.9+t*(6.25+turn)),y,z];
  };
  plate(label+'roller return','weave',28,15,fold,false,side>0);
  plate(label+'web end','weave',12,14,(u,v,t)=>{
   const z=72+25*u,y=1081+32*v;
   return [side*(edge(z,y)+2+t*(6.5+1.32*Math.sin(Math.PI*u))),y,z];
  },false,side>0);
  // Back the cinch with a thin raised panel. Its edges die away under
  // the harness at either end, with the open sleeve gap retained.
  plate(label+'waist backing','tape',50,17,(u,v,t)=>{
   const z=-83+194*u,y=1070+53*v-1.7*Math.sin(Math.PI*u);
   return [side*(edge(z,y)+.31+t*3.31),y,z];
  },false,side>0);
 }
}

export function arrangementCheck(model){
 const body=model[0],additions=model.filter(m=>m.addition);
 const selected=[body,...additions,...model.filter(m=>!m.addition&&m.layer==='coat'&&m.kind!=='lining')];
 const vertices=[],triangles=[],owners=[];
 for(const [i,m] of selected.entries()){
  const offset=vertices.length;
  for(const v of m.vertices){owners.push(i);vertices.push(v)}
  for(const t of m.triangles)if(t.some(j=>{
   const y=m.vertices[j][1];return y>1050&&y<1140||y>1390&&y<1583;
  }))triangles.push(t.map(j=>offset+j));
 }
 const owner=t=>owners[t.t[0]],cuts={body:0,cloth:0,skin:0};
 const {count}=crossings({vertices,triangles},()=>true,(p,q)=>!owner(p)||!owner(q)||owner(p)===owner(q),(p,q)=>{
  const a=owner(p),b=owner(q);
  cuts[!a&&!b?'skin':a===b?'cloth':'body']++;
 });
 return {count,cuts};
}

export function dressedDetail(meshes,pixels,ids,xyz,depth){
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],p=i*4,x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=Math.abs(x);
  let gain=1,lift=0;
  if(m.layer==='hands'&&m.kind==='nail'&&m.name.endsWith('thumb'))gain=.92-.13*s((pixels[p]-157)/53);
  if(m.kind==='web'||m.kind==='hemp'){
   const cross=m.name==='Crown web'?Math.atan2(z-16,y-1602)*117:y;
   lift+=5.8*Math.sin(2.83*cross)+4.1*Math.sin(3.19*(x+z)+.23*y);
   gain=.947;
  }
  if(m.kind==='shell'||m.kind==='band'){
   const scoring=Math.sin(.096*y+.15*x+.073*z+1.6*Math.cos(.038*x+.031*z));
   lift+=13*g(scoring/.123)*s(Math.sin(.16*y+.089*z+.05*x));
  }
  if(m.name?.startsWith('Nape web')){
   gain=.74;
   lift=4.32*Math.sin(2.8*y)+3.21*Math.sin(220*Math.atan2(x,z-12));
  }
  if(m.layer==='coat'){
   if(m.kind==='pocket'||m.kind==='flap'){
    const edge=33-Math.abs(a-90);
    gain=m.kind==='pocket'?.97:.986;
    lift=9.7*g((edge-5)/2.1)+6*g((y-1318)/1.74)-14*g((y-1312)/4.5);
   }
   if(m.name==='Radio pull')gain=1.025;
   else if(m.name.startsWith('Case '))gain=.75;
   if(m.name.includes('roller return'))gain=.74;
   if(m.name.includes('web end'))gain=.94;
   if(m.name.includes('waist backing'))gain=.62;
   if(m.kind==='buckle')lift=3.22+7.14*g((z-42)/1.64);
   if(m.kind==='collar'){
    const f=y-1455-49*s((74-z)/90);
    lift+=9*g((f+2.3)/1.32)-8*g((f+5)/1.69)+6*Math.sin(.49*f)*s((a-16)/32);
    gain=.89;
   }
   if(m.name.includes('Collar roll')){
    const cs=(z+5)/Math.hypot(x,z+5);
    const seam=y-(1480+49*s((.97-cs)/1.73)-7.2*g((cs-.992)/.061))+4.8;
    gain=1.08;
    lift=8.7*g(seam/1.18)*Math.cos(120*Math.atan2(x,z+5))-11*g((seam+2.32)/1.73);
   }
   if(m.name.includes('Ribbed neck')){
    gain=.74;
    lift+=7.3*g((y-1466-14.1*(x/49)**2)/.81);
   }
   if(m.kind==='quilt'){
    gain=1-.24*s((a-123)/26)*s((228-a)/32)*g((y-1150)/158);
    gain-=.24*g((a-84)/36)*s((z-89)/33)*g((y-1300)/88)*s(-x/72);
   }
  }
  for(let c=0;c<3;c++)pixels[p+c]=pixels[p+c]*gain+lift;
 }
}
