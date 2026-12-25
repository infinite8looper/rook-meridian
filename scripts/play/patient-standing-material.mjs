import {readFileSync} from 'node:fs';
import {patternRow} from './cast-pattern.mjs';
import {cuff,opening,hem} from './patient-coat.mjs';
import {patientSwatches,dyeCoat} from './patient-coat-pigment.mjs';
import {lining} from './patient-shirt-review.mjs';
import {lowerLining} from './patient-lower.mjs';
import {patientFinish,patientHelpers} from './patient-material.mjs';

// Keep each frozen pigment module in a private lexical scope so its
// helper names do not override the other layers in the offline viewer.
function bundle(name){
 return readFileSync(new URL('./patient-'+name+'-pigment.mjs',import.meta.url),'utf8')
  .replace(/^import .*;$/gm,'').replace(/^export /gm,'');
}
const materials=`function patientMaterials(){
 const {abs,sign,max,min,cos,sin}=Math;
 const clamp=x=>min(1,max(0,x));
 ${patternRow}
 ${hem}
 ${opening}
 ${cuff}
 ${patientSwatches}
 ${dyeCoat}
 const cloth=(()=>{
  ${bundle('lower')}
  return dyeLower;
 })();
 const skin=(()=>{
  ${bundle('hand')}
  return {registerHands,finishPatientHands,finishPatientThroat};
 })();
 return {...skin,cloth,cuff};
}`;

// Keep exactly one indexed skin in the export. Split its draw groups
// here to colour the hands independently of the blue covered surface.
export function patientDisplay([body,...parts]){
 const palm=new Set(body.handFaces),arm=[],torso=[];
 body.triangles.forEach((t,i)=>(palm.has(i)?arm:torso).push(t));
 const coat=parts.filter(m=>m.layer==='coat'||m.layer==='shirt');
 const lower=parts.filter(m=>m.layer==='boots'||m.layer==='trousers');
 const surfaces=[{...body,triangles:torso},{...body,triangles:arm,kind:'hand'},
  ...parts,...lining(coat),...lowerLining(lower)];
 const groups=surfaces.map(m=>{
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of m.vertices)for(let j=0;j<3;j++){
   lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);
  }
  return [m,Array.from({length:8},(_,i)=>lo.map((x,k)=>i&(1<<k)?hi[k]:x))];
 });
 return (enabled,show,w,h,drag=false)=>{
  const draw=[];
  for(const [i,[m,corners]] of groups.entries()){
   if(!enabled(m.control||m.layer))continue;
   if(drag&&m.fibre&&i%6)continue;
   const bounds=corners.map(show);
   if(bounds.every(p=>p[0]<0)||bounds.every(p=>p[0]>w)||bounds.every(p=>p[1]<0)||bounds.every(p=>p[1]>h))continue;
   draw.push(m);
  }
  return draw;
 };
}

// A nearer surface on both sides of the reference pixel is evidence
// for a recess. Reject depth steps to distant objects and bias against
// darkening a flat tilted surface. Sampling distances are physical.
export function patientContact(i,w,h,depth,ppm){
 const x=i%w,y=Math.floor(i/w),D=1/depth[i];
 let sum=0;
 for(const mm of [2.4,5.5,10]){
  const step=Math.max(1,Math.round(ppm*mm));
  if(x<step||x>=w-step||y<step||y>=h-step)continue;
  const relief=d=>{
   if(!d)return 0;
   const delta=D-1/d;
   if(delta<=0||delta>35)return 0;
   return Math.min(1,Math.max(0,(delta/mm-.18)*1.8))*(1-delta/38);
  };
  for(const offset of [step,w*step,(w+1)*step,(w-1)*step]){
   const a=relief(depth[i-offset]),b=relief(depth[i+offset]);
   sum+=Math.min(a,b)+.18*Math.max(a,b);
  }
 }
 return Math.min(1,sum/3.9);
}

export function finishPatientStanding(meshes,pixels,ids,xyz,depth,w,h,sheets,views,on,S,C,ppm,body,stats){
 if(!on||!sheets.face||!sheets.body||!sheets.rear)return;
 const mat=sheets.outfit??=patientMaterials();
 const haveCoat=meshes.some(m=>m.layer==='coat');
 const haveShirt=meshes.some(m=>m.layer==='shirt');
 const head=new Float32Array(depth.length),palm=new Float32Array(depth.length);
 const {abs,exp,min,max,cos,sin}=Math;
 const ramp=t=>min(1,max(0,t)),bell=(d,r)=>exp(-((d/r)**2));
 const plates=meshes.filter(m=>m.kind==='nail');
 // A close crop can exclude some nails. Select the beds from the
 // visible geometry on each draw instead of caching an earlier frame.
 sheets.handFrame=mat.registerHands(body,plates);
 const cloth=meshes.map(m=>['base','hair','nails'].includes(m.layer)?{kind:'skin'}:
  m.stand&&m.kind==='lining'?{...m,kind:'collar'}:m);
 mat.cloth(cloth,pixels,ids,xyz,depth,w,h,sheets,views);
 const light=new Uint8Array(depth.length);
 let hands=false,portrait=false;
 for(let i=0;i<depth.length;i++)if(depth[i]){
  const m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],p=i*4;
  if(m.kind==='hand'||m.kind==='nail'){
   if(y<mat.cuff(x,z)+(haveCoat?18:0)){
    palm[i]=depth[i];light[i]=pixels[p];hands=true;
    if(stats){
     stats.hand++;
     if(m.kind==='nail')stats.nails.add(m.bed.key);
    }
   }else{
    pixels[p]*=.52;pixels[p+1]*=.88;pixels[p+2]*=1.24;
    if(stats)stats.blue++;
   }
  }else if(m.layer==='base'||m.layer==='hair'){
   if(m.layer==='hair'||y>=1460||y>=1320&&abs(x)<102&&haveCoat&&haveShirt){
    head[i]=depth[i];portrait=true;
    if(stats&&m.kind==='body'&&y<1460)stats.throat++;
   }else if(stats)stats.blue++;
  }else if(m.kind==='lining'&&!m.stand&&y>1410&&abs(x)<165){
   // The back face of the worn coat is visible through the opening.
   // Let the nearby light reach the facing and pick up the grain.
   const lift=ramp((y-1410)/34)*(21+6*sin(.6*x+z*.13)+5*cos(.85*y-.52*z)+4*sin(5*x+4*y));
   for(let c=0;c<3;c++)pixels[p+c]+=lift*(1-c*.045);
  }else if(m.stand){
   const edge=bell((y-1400)*.38+(z-82),8);
   const k=m.kind==='lining'?.79:1;
   const lift=(m.kind==='lining'?20:12)+9*edge+2*cos(.91*x+.08*y);
   for(let c=0;c<3;c++)pixels[p+c]=k*pixels[p+c]+lift*(1-c*.105);
   if(stats)stats.band++;
  }
 }
 if(portrait){
  patientFinish(meshes,pixels,ids,xyz,head,w,h,sheets,views,true,S,C);
  mat.finishPatientThroat(meshes,pixels,ids,xyz,head,w,h,sheets,views);
 }
 if(hands)mat.finishPatientHands(meshes,pixels,ids,xyz,palm,w,h,sheets,views);
 for(let i=0;i<depth.length;i++){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],p=4*i;
  if(palm[i]){
   const m=meshes[ids[i]],nail=m.kind==='nail';
   const occlusion=patientContact(i,w,h,depth,ppm);
   const r=abs(x),under=ramp((221-r)*.038+(48-z)*.019+.35);
   const fold=bell(y-766,30)*under;
   const side=x>0?'right':'left';
   let a=Infinity,b=Infinity;
   for(const chain of sheets.handFrame[side].chains){
    let d=Infinity;
    for(let j=0;j<3;j++){
     const u=chain[j],v=chain[j+1];
     const dx=v[0]-u[0],dy=v[1]-u[1],dz=v[2]-u[2];
     const t=ramp(((x-u[0])*dx+(y-u[1])*dy+(z-u[2])*dz)/(dx*dx+dy*dy+dz*dz));
     d=min(d,(x-u[0]-t*dx)**2+(y-u[1]-t*dy)**2+(z-u[2]-t*dz)**2);
    }
    if(d<a){b=a;a=d}else b=min(b,d);
   }
   const between=ramp((276-b)/209)*ramp((781-y)/23);
   const cuffGap=mat.cuff(x,z)-y;
   const rim=haveCoat?bell(cuffGap-1,15):0;
   const pad=bell(y-777+.27*(z-48)+1.3*cos(z*.13),1.64)*under;
   const shade=(1-.49*occlusion)*(1-.38*rim)*(1-.325*between)*(1-.19*fold-.12*pad);
   const catchLight=ramp((light[i]-101)/65);
   const upper=bell(y-759,11)*ramp((r-197)/32)+.46*bell(y-790,28);
   const contrast=(light[i]-103)*.143;
   const highlight=(nail?8:10+13*upper)*catchLight**2;
   for(let c=0;c<3;c++)pixels[p+c]=(pixels[p+c]+contrast+highlight*(1-c*.05))*shade;
  }else if(head[i]&&y<1480&&meshes[ids[i]].kind==='body'&&haveCoat){
   const shade=1-.3*ramp((1480-y)/22)*patientContact(i,w,h,depth,ppm);
   for(let c=0;c<3;c++)pixels[p+c]*=shade;
  }
 }
}
export const standingHelpers=[...patientHelpers,patientFinish,lining,lowerLining,materials,patientDisplay,patientContact];
