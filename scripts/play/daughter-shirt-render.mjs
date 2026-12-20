import {grid} from './tailor-coat.mjs';
import {depthField} from './cast-strands.mjs';
import {engineering} from './cast-stance-review.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {frontGap} from './daughter-coat.mjs';
import {armDivider,ramp} from './daughter-knit.mjs';
import {daughterDye} from './daughter-shirt-pigment.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {shirtEdges} from './cast-garment-sheet.mjs';
import {png} from './cast-png.mjs';

// Preserve original triangle order and positions inside the crop. A
// second winding on open cloth lets the lining show from the reverse.
export function renderParts({form,parts,maps}){
 const blue=form.slice(0,3);
 const strands={kind:'hair',vertices:[],triangles:[]};
 for(const m of form.slice(3)){
  const index=new Map();
  for(const t of m.triangles)if(t.some(i=>m.vertices[i][1]<1510)){
   strands.triangles.push(t.map(i=>{
    if(!index.has(i))index.set(i,strands.vertices.push(m.vertices[i])-1);
    return index.get(i);
   }));
  }
 }
 blue.push(strands);
 const both=ms=>[...ms,...ms.map(m=>({...m,kind:'inside',triangles:m.triangles.map(([a,b,c])=>[b,a,c])}))];
 const knit=both([parts[0]]),coat=both(parts.slice(1));
 const palette={hair:'#275d93',body:'#77bce9'};
 for(const m of [...knit,...coat])palette[m.kind]='#a0a0a0';
 // A measurement-only curtain across the painted opening. Project
 // from both front edges to identify valid sight lines to the knit
 // or the future trouser waist, including in oblique views.
 const front=depthField(parts[1]);
 const opening=grid('Open front','inside','diagnostic',1,275,(u,t)=>{
  const y=834+528*t,s=u?1:-1,x=s*(frontGap(y,s)+1.8);
  const z=front(x,y);
  if(!Number.isFinite(z)||z<=0)throw Error('Missing raincoat facing');
  return [x,y,z];
 });
 return {palette,blue,knit,coat,opening:both([opening]),dye:daughterDye(maps)};
}
export function turnCamera(front,yaw){
 const a=yaw*Math.PI/180;
 return {...front,width:386,height:516,center:193,level:1058,scale:.584,sin:Math.sin(a),cos:Math.cos(a)};
}
export function renderShirt({palette,blue,knit,coat,opening,dye},v,contours){
 const turn=!contours,scale=turn?1:v.height===724?2:1;
 const top=turn?0:116*v.height/724,w=v.width*scale,h=turn?v.height:676;
 const samples=turn?1:2,k=samples*scale,W=samples*w,H=samples*h;
 const show=p=>{
  const [u,t]=project(v,p);
  return [k*u,k*(t-top),p[0]*v.sin+p[2]*v.cos];
 };
 let depth,bodyIds,bodyPoints;
 const buffer=shadeConstruction(blue,show,palette,W,H,v.sin,v.cos,(ms,rgb,ids,xyz,z)=>{
  depth=z;bodyIds=ids;bodyPoints=xyz;
  engineering(ms,rgb,ids,xyz,z,W,H);
 });
 let gap;
 shadeConstruction(opening,show,palette,W,H,v.sin,v.cos,(_,rgb,ids,xyz,d)=>{gap=d});
 const summary={bodyThroughKnit:0,bodyThroughCoat:0,knitOutsideOpening:0,openWaist:0,openKnit:0};
 let labels,points;
 function dress(layers,sweater){
  const raw=shadeConstruction(layers,show,palette,W,H,v.sin,v.cos,(ms,rgb,ids,xyz,z)=>{
   const mask=new Uint8Array(z.length);
   for(let p=0;p<z.length;p++){
    if(!z[p]||depth[p]>z[p]){
     rgb[4*p+3]=0;
     if(!depth[p])continue;
     const i=3*p;
     if(!sweater&&labels[p]){
      const y=points[i+1];
      if(y>866&&y<1347)summary[gap[p]>depth[p]?'openKnit':'knitOutsideOpening']++;
      // The open coat shades the underlying sweater near the tapes.
      // This affects only the dressed rendering.
      if(points[i+2]>0){
       const x=points[i],d=frontGap(y,Math.sign(x))-Math.abs(x);
       const shade=.66+.34*ramp((d+11)/31);
       for(let j=0;j<3;j++)buffer[4*p+j]*=shade;
      }
      continue;
     }
     if(bodyIds[p]>1)continue;
     const y=bodyPoints[i+1];
     if(y<810||y>1350)continue;
     const arm=y<1000&&Math.abs(bodyPoints[i])>armDivider(y,bodyPoints[i+2]);
     if(y>(arm?(sweater?863:826):(sweater?930:844))){
      if(!arm&&!sweater&&gap[p]>depth[p]&&y<930)summary.openWaist++;
      else summary[sweater?'bodyThroughKnit':'bodyThroughCoat']++;
     }
     continue;
    }
    const m=ms[ids[p]],i=4*p;
    const light=rgb[i]/160;
    if(m.kind==='inside'){
     const rgb0=sweater?[144,104,29]:[25,36,61];
     for(let c=0;c<3;c++)rgb[i+c]=rgb0[c]*(.42+.55*light);
    }else{
     dye(m,xyz[3*p],xyz[3*p+1],xyz[3*p+2],light,rgb,i);
    }
    mask[p]=1;
    depth[p]=z[p];
    for(let j=0;j<4;j++)buffer[i+j]=rgb[i+j];
   }
   if(sweater){labels=mask;points=xyz}
  });
  return raw;
 }
 dress(knit,true);
 const save=()=>png(resolveCoverage(buffer,w,h,samples),w,h);
 const inner=save();
 const outer=dress(coat,false);
 const full=save();
 if(!turn){
  const row=y=>Math.round(project(v,[0,y,0])[1]);
  const native=resolveCoverage(outer,v.width,h/scale,k);
  summary.edges=shirtEdges(contours,native,v.width,top,row(1320),row(856),true);
 }
 return {inner,full,summary,top,scale,w,h};
}
