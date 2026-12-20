import {daughterFinish} from './daughter-pigment.mjs';
import {daughterDye} from './daughter-shirt-pigment.mjs';
import {lowerDye} from './daughter-lower-pigment.mjs';
import {daughterHandDye} from './daughter-hands-pigment.mjs';
import {frontGap,coatCuff} from './daughter-coat.mjs';
import {knitNeck,knitCuff,bell,ramp,ribbing} from './daughter-knit.mjs';

// Removal of a required garment replaces its finish only. There is no
// torso, leg or foot surface underneath in this public study.
export function daughterDisplay(model){
 const parts=[];
 for(const piece of model){
  const mesh=piece.fabric?{...piece,layer:piece.fabric}:piece;
  const slices=mesh.soleFaces?[{...mesh,triangles:mesh.triangles.slice(mesh.soleFaces)},
   {...mesh,kind:'sole',triangles:mesh.triangles.slice(0,mesh.soleFaces)}]:[mesh];
  if(['coat','knit','denim','hood','lapel'].includes(mesh.kind)){
   slices.push({...mesh,inside:true,triangles:mesh.triangles.map(([a,b,c])=>[a,c,b])});
  }
  for(const m of slices){
   const lo=[Infinity,Infinity,Infinity],hi=lo.map(()=>-Infinity);
   for(const p of m.vertices)for(let k=0;k<3;k++){
    lo[k]=Math.min(lo[k],p[k]);hi[k]=Math.max(hi[k],p[k]);
   }
   const box=Array.from({length:8},(_,n)=>lo.map((x,i)=>n&(1<<i)?hi[i]:x));
   parts.push({m,box,blue:{...m,kind:'technical'}});
  }
 }
 return (enabled,show,w,h,drag=false)=>{
  const out=[];
  for(const [j,{m,box,blue}] of parts.entries()){
   if(m.parent&&!enabled(m.parent))continue;
   const hide=m.control&&!enabled(m.control);
   if(hide&&!m.required)continue;
   if(drag&&m.fibre&&m.control!=='brows'&&j%5)continue;
   if(m.control!=='mass'&&!m.required&&m.kind!=='coat'&&j){
    const v=box.map(show);
    if(v.every(p=>p[0]<0)||v.every(p=>p[0]>w)||v.every(p=>p[1]<0)||v.every(p=>p[1]>h))continue;
   }
   out.push(hide?blue:m);
  }
  return out;
 };
}

// Losslessly restore the nonzero cells of the neutral contact grid.
export function restoreField(data){
 const [nx,ny,nz]=[70,114,76];
 const bins=data.map(rows=>{
  const b=new Float32Array(nx*ny*nz);
  for(let i=0;i<rows.length;i+=2)b[rows[i]]=rows[i+1];
  return b;
 });
 return {at(x,y,z){
  const a=(Math.abs(x)-125)*.5,b=(y-648)*.5,c=z*.5;
  if(a<0||b<0||c<0||a>=nx-1||b>=ny-1||c>=nz-1)return 0;
  const i=Math.floor(a),j=Math.floor(b),k=Math.floor(c),n=i+nx*(j+ny*k);
  const field=bins[x>0?0:1],u=a-i,v=b-j,w=c-k;
  const row=p=>field[p]*(1-u)+field[p+1]*u;
  const plane=p=>row(p)*(1-v)+row(p+nx)*v;
  return plane(n)*(1-w)+plane(n+nx*ny)*w;
 }};
}

export function standingFinish(meshes,rgb,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 const {materials,fields}=meshes[0];
 const loaded=textured&&sheets.face;
 const dyes=sheets.clothing??={
  hand:daughterHandDye(materials.hand,meshes[0],restoreField(fields[0])),
  knitField:restoreField(fields[1]),upper:daughterDye(materials.upper),lower:lowerDye(materials.lower)
 };
 const portrait=new Float32Array(depth.length),throatLight=new Float32Array(depth.length);
 const curls=meshes.some(m=>m.control==='mass');
 const jacket=meshes.some(m=>m.kind==='coat');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const p=i*4,m=meshes[ids[i]],x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  const light=rgb[p]/160;
  if(m.kind==='technical'||(!loaded&&m.group)){
   const edge=m.control==='knit'?ribbing(x,y,z).edge:m.control==='jeans'?y-167:y-20;
   const tint=m.control==='boots'?.65:m.control==='jeans'?.84:1;
   const k=(.22+.78*light)*tint*(m.inside?.63:1)*(.91+.09*Math.cos(.045*y)-.17*bell(edge/2));
   rgb[p]=55*k;rgb[p+1]=154*k;rgb[p+2]=220*k;rgb[p+3]=255;
  }else if(!m.group){
   portrait[i]=depth[i];
   if(m.kind==='skin'&&y<1492)throatLight[i]=rgb[p]/130;
  }else if(m.inside){
   if(m.group==='upper'){
    dyes.upper(m,x,y,z,light,rgb,p);
    const gain=.64+.14*bell((y-1388)/12)+.08*Math.sin(x*.15+y*.21+z*.04);
    for(let j=0;j<3;j++)rgb[p+j]*=gain;
   }else rgb.set([24,34,57],p);
  }
  else if(m.group==='hand'){
   dyes.hand(m,x,y,z,light,rgb,p,jacket);
   const d=y-(jacket?coatCuff:knitCuff)(x,z);
   const k=jacket?1-.13*bell((d+5)/9):
    (1-Math.min(.66,1.09*dyes.knitField.at(x,y,z)))*(1-.34*bell(d/10));
   for(let c=0;c<3;c++)rgb[p+c]*=k;
  }else if(m.group==='lower')dyes.lower(m,x,y,z,light,rgb,p);
  else{
   dyes.upper(m,x,y,z,light,rgb,p);
   if(jacket&&m.kind==='knit'&&z>0){
    const shade=.66+.34*ramp((frontGap(y,Math.sign(x))-Math.abs(x)+11)/31);
    for(let c=0;c<3;c++)rgb[p+c]*=shade;
   }
  }
 }
 if(!loaded)return;
 daughterFinish(meshes,rgb,ids,xyz,portrait,w,h,sheets,views,true,S,C);
 for(let i=0;i<depth.length;i++)if(throatLight[i]){
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],a=Math.abs(x);
  const d=y-knitNeck(x,z),under=bell((y-1440+.003*x*x)/18);
  const rear=ramp((32-z)/66),neck=ramp((1492-y)/58)*ramp((99-z)/24);
  const edge=bell((d-1)/11),tendon=bell((a-26-.39*(y-1391))/12)*ramp((z+18)/42);
  const centre=bell((x+6)/36)*bell((z-65)/37);
  const bounce=.06*bell((d-11)/18)*ramp((z-23)/48);
  const hair=curls?.32*rear*ramp((y-1380)/44):0;
  const k=1+neck*(.47*(throatLight[i]-.77)+.12*centre+.073*tendon
    +bounce-.21*edge-.11*under-hair-.09*rear);
  for(let c=0;c<3;c++)rgb[4*i+c]=rgb[4*i+c]*k+neck*(c===0?5:c===2?4:1);
 }
}
