import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {doctorArt,prepareDoctor} from './doctor-measure.mjs';
import {doctorStance} from './doctor-stance.mjs';
import {doctorShirt} from './doctor-shirt-details.mjs';
import {doctorShirtMaps,doctorShirtFinish} from './doctor-shirt-pigment.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {project} from './reference-tailor.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {digest,pngInfo} from './reference-set.mjs';

const round=x=>+x.toFixed(3);
export function doctorShirtSheets(){
 return Object.fromEntries(['body','rear'].map(key=>{
  const path=join(doctorArt,key+'.png'),{width:w,height:h}=pngInfo(readFileSync(path));
  const pixels=execFileSync('ffmpeg',['-v','error','-i',path,'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:w*h*4+4096});
  return [key,{w,h,pixels}];
 }));
}

function inspect(body,shirt){
 const triangles=[],vertices=[],index=[];
 for(const [j,m] of [body,...shirt].entries()){
  const start=vertices.length;
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
  for(const p of m.vertices){vertices.push(p);index.push(j)}
 }
 const cuts={skin:0,shellSelf:0,trimToShell:0,trim:0,hardware:0};
 const source=t=>index[t.t[0]];
 crossings({vertices,triangles},a=>a.lo[1]<=1500&&a.hi[1]>=840,(a,b)=>source(a)||source(b),(a,b)=>{
  const i=source(a),j=source(b);
  if(!i||!j)cuts.skin++;
  else if(i===1&&j===1)cuts.shellSelf++;
  else if(i===1||j===1)cuts.trimToShell++;
  else if(shirt[i-1].layer==='hardware'||shirt[j-1].layer==='hardware')cuts.hardware++;
  else cuts.trim++;
 });
 const shell=shirt[0];
 const openings=panelEdges(shell).map(ring=>{
  const ys=ring.map(p=>p[1]);
  return {count:ring.length,low:round(Math.min(...ys)),high:round(Math.max(...ys))};
 });
 const euler=shell.vertices.length-(shell.triangles.length+openings.reduce((n,r)=>n+r.count,0))/2;
 return {parts:shirt.length,studs:shirt.filter(m=>m.layer==='hardware').length,
  vertices:vertices.length-body.vertices.length,triangles:triangles.length-body.triangles.length,
  shellTriangles:shell.triangles.length,openings,euler,cuts};
}

// Draw at one sample per work unit with a separate ID for arm triangles.
// Only the region between the highest hem or cuff and the lowest point
// of the collar must be fully covered from every horizontal direction.
function sweep(body,shell){
 const arm=t=>body.areas[t[0]].endsWith('arm');
 const meshes=[{...body,triangles:body.triangles.filter(t=>!arm(t))},
  {...body,triangles:body.triangles.filter(arm)},shell];
 const views=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,s=Math.sin(a),c=Math.cos(a);
  const show=([x,y,z])=>[280+z*s-x*c,1510-y,x*s+z*c];
  let visible=0,cloth=0;
  shadeConstruction(meshes,show,{skin:'#3895d0',cloth:'#b0b0b0'},560,690,s,c,(_,rgb,ids,xyz,depth)=>{
   for(let i=0;i<depth.length;i++){
    if(!depth[i])continue;
    if(ids[i]===2){cloth++;continue}
    const y=xyz[i*3+1];
    if(y<1470&&y>(ids[i]===1?858:925))visible++;
   }
  });
  views.push({yaw,cloth,visible});
 }
 return views;
}

export function uniformRender({body,shirt,maps},v,[left,top,width,height],zoom,mode='finished',capture){
 const samples=2,w=width*zoom,h=height*zoom,k=zoom*samples;
 const model=[body,...shirt.filter(m=>mode==='shell'?m.layer==='shell':mode!=='noStuds'||m.layer!=='hardware')];
 const show=p=>{
  const [x,y]=project(v,p);
  return [(x-left)*k,(y-top)*k,p[0]*v.sin+p[2]*v.cos];
 };
 const palette=Object.fromEntries(model.map(m=>[m.kind,'#b0b0b0']));
 const high=shadeConstruction(model,show,palette,w*samples,h*samples,v.sin,v.cos,
  doctorShirtFinish(maps,v.scale*k,mode==='plain',capture));
 return {pixels:resolveCoverage(high,w,h,samples),w,h};
}

// Compare the two outside silhouette tangents on each native row.
// End above the highest visible hand, below the start of the collar.
// Unknown hidden cloth edges between arm and torso do not enter the mean.
function measure({body,shirt},v,contours){
 const model=[body,...shirt];
 const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
 const palette=Object.fromEntries(model.map(m=>[m.kind,'#b0b0b0']));
 let sum=0,rows=0,max=0,worstRow,centerHem;
 shadeConstruction(model,show,palette,v.width,v.height,v.sin,v.cos,(_,rgb,ids,xyz,depth,w,h)=>{
  for(let y=0;y<h;y++){
   let l=Infinity,r=-Infinity;
   for(let x=0;x<w;x++){
    const p=y*w+x;
    if(!depth[p]||!ids[p])continue;
    l=Math.min(l,x);r=Math.max(r,x+1);
    if(Math.abs(x-v.center)<4&&Math.abs(xyz[3*p])<175)centerHem=y;
   }
   const level=v.level+(h/2-y-.5)/v.scale;
   if(level>1410||level<932)continue;
   const ranges=intervals(contours,y+.5);
   if(!ranges.length||r<l)throw Error('Missing doctor silhouette in '+v.name);
   const a=Math.abs(l-ranges[0][0]),b=Math.abs(r-ranges.at(-1)[1]);
   sum+=a+b;
   rows++;
   if(Math.max(a,b)>max){max=Math.max(a,b);worstRow=y}
  }
 });
 return {rows,mean:round(sum/(2*rows)),max:round(max),worstRow,centerHem:Math.abs(v.cos)<.01?null:centerHem};
}

// Absolute positions on doctor-01/body.png. Locate each small highlight
// within an eleven-pixel square around the painted dome. Cuff studs use
// their respective profiles. These same marks informed the fastener fit.
function fasteners(shirt,views){
 const observed={
  'Main stud 1':[168,180],'Main stud 2':[170.55,214.12],'Main stud 3':[171.08,253.18],
  'Main stud 4':[171.36,297.57],'Main stud 5':[171.19,340.5],'Main stud 6':[170.63,385.43],
  'Main stud 7':[170.83,405.23],'Right flap stud':[126.5,228.5],'Left flap stud':[217.12,227.55],
  'Right cuff stud 0.18':[742.85,445.5],'Right cuff stud 0.55':[740.75,434.62],
  'Left cuff stud 0.18':[1334.11,444.17],'Left cuff stud 0.55':[1336.5,435.12]
 };
 const marks=shirt.filter(m=>m.layer==='hardware').map(m=>{
  const sheet=m.name.includes('cuff')?(m.name.startsWith('Right')?'body-3':'body-5'):'body-1';
  const v=views[sheet],mark=observed[m.name];
  const point=project(v,m.vertices.at(-1)).map((x,i)=>round(x+v.cell[i]));
  return {name:m.name,sheet,mark,point,error:round(Math.hypot(point[0]-mark[0],point[1]-mark[1]))};
 });
 return {mean:round(marks.reduce((n,m)=>n+m.error,0)/marks.length),marks};
}

export function doctorShirtAudit(donor){
 const data=prepareDoctor(donor);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const {body,views}=doctorStance(data,weights),shirt=doctorShirt(body);
 const maps=doctorShirtMaps(doctorShirtSheets());
 const model={body,shirt,maps};
 const report={study:'doctor-shirt-06',sheets:data.meta.hashes,
  stance:digest(JSON.stringify({body,views})),shirt:digest(JSON.stringify(shirt)),
  structure:inspect(body,shirt),fasteners:fasteners(shirt,views),coverage:sweep(body,shirt[0]),
  pigment:Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{samples:m.count,mean:m.base.map(round)}])),
  views:Object.fromEntries(Object.entries(views).map(([id,v])=>[id,measure(model,v,data.detections[id].contours)]))};
 return {model,views,report};
}
