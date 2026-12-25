import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {prepareDaughterStance} from './daughter-stance.mjs';
import {daughterReport} from './daughter-shirt-audit.mjs';
import {daughterKnit} from './daughter-knit.mjs';
import {daughterCoat} from './daughter-coat.mjs';
import {daughterShirtMaps} from './daughter-shirt-pigment.mjs';
import {daughterJeans} from './daughter-jeans.mjs';
import {jeanDetails} from './daughter-jean-details.mjs';
import {daughterBoots} from './daughter-boots.mjs';
import {lowerMaps} from './daughter-lower-pigment.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {crossings} from './cast-crossings.mjs';
import {clothRay} from './tailor-twill.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3),mm=x=>round(x*1342/1743);
function topology(m){
 const loops=panelEdges(m).map(t=>t.length);
 const v=m.vertices.length,f=m.triangles.length;
 const adj=m.vertices.map(()=>[]);
 for(const [a,b,c] of m.triangles){
  adj[a].push([b,c]);adj[b].push([c,a]);adj[c].push([a,b]);
 }
 const seen=new Set([0]);
 for(const i of seen)for(const [a,b] of adj[i]){seen.add(a);seen.add(b)}
 for(const face of adj){
  const next=new Map(face),incoming=new Set(face.map(row=>row[1]));
  let i=face.find(([a])=>!incoming.has(a))?.[0]??face[0]?.[0];
  let visited=0;
  while(next.has(i)){
   const j=next.get(i);next.delete(i);i=j;visited++;
  }
  if(!visited||visited!==face.length)throw Error(m.name+' has an invalid vertex fan');
 }
 if(seen.size!==v)throw Error(m.name+' is disconnected');
 return {part:m.name,vertices:v,faces:f,loops,euler:v-(f+loops.reduce((a,b)=>a+b,0))/2};
}

function inspect(skin,upper,lower){
 const shapes=lower.map(topology),vertices=[],triangles=[],index=[];
 const meshes=[skin,...upper,...lower],start=1+upper.length;
 for(const [j,m] of meshes.entries()){
  const offset=vertices.length;
  for(const p of m.vertices){vertices.push(p);index.push(j)}
  for(const t of m.triangles)if(t.some(i=>m.vertices[i][1]<=946))triangles.push(t.map(i=>i+offset));
 }
 const owner=t=>index[t.t[0]];
 const cuts={form:0,hands:0,upper:0,self:0,jeans:0,boots:0,ankle:0};
 crossings({vertices,triangles},()=>true,(p,q)=>Math.max(owner(p),owner(q))>=start,(p,q)=>{
  const a=Math.min(owner(p),owner(q)),b=Math.max(owner(p),owner(q));
  if(!a){
   const body=owner(p)===0?p:q;
   cuts[body.t.some(i=>skin.areas[i].endsWith('arm'))?'hands':'form']++;
  }else if(a<start)cuts.upper++;
  else if(a===b)cuts.self++;
  else if(meshes[a].layer!==meshes[b].layer)cuts.ankle++;
  else cuts[meshes[a].layer==='jeans'?'jeans':'boots']++;
 });
 const counts={};
 for(const m of lower)counts[m.kind]=(counts[m.kind]??0)+1;
 return {counts,pieces:shapes.length,vertices:shapes.reduce((n,m)=>n+m.vertices,0),
  faces:shapes.reduce((n,m)=>n+m.faces,0),shells:shapes.slice(0,3),cuts};
}

// Directional spacing in the measured child scale. Keep the waist
// overlap separate from the open jacket edge and the loose leg panels.
export function lowerSpace(skin,upper,lower){
 const body=clothRay({...skin,triangles:skin.triangles.filter(t=>!skin.areas[t[0]].endsWith('arm'))});
 const pants=clothRay(lower[0]),knit=clothRay(upper[0]);
 const gaps={};
 function radial(label,inner,outer,x,y,z){
  for(let i=0;i<48;i++){
   const a=i*Math.PI/24,u=Math.cos(a),v=Math.sin(a);
   const p=inner(x,y,z,u,v),q=outer(x,y,z,u,v);
   const d=(q[0]-p[0])*u+(q[2]-p[2])*v;
   gaps[label]=Math.min(gaps[label]??Infinity,mm(d));
  }
 }
 for(let y=925;y<=935;y+=2){
  radial('waistForm',body,pants,0,y,6);
  radial('waistKnit',pants,knit,0,y,6);
 }
 for(const [i,s] of [1,-1].entries()){
  const boot=clothRay(lower[i+1]);
  for(let y=48;y<194;y+=7)radial(y<93?'heel':'ankle',body,boot,s*133,y,-20);
  for(let y=144;y<=195;y+=5)radial('bootCuff',boot,pants,s*133,y,-20);
  for(let y=352;y<581;y+=9)radial('knee',body,pants,s*109,y,0);
  const hand=skin.vertices.filter(([x,y],j)=>s*x>0&&skin.areas[j].endsWith('arm')&&y<833);
  const points=lower[0].vertices.filter(([x,y])=>s*x>121&&y>633&&y<864);
  let min=Infinity;
  for(const [a,b,c] of points)for(const [x,y,z] of hand){
   if(Math.abs(b-y)>68)continue;
   min=Math.min(min,(x-a)**2+(y-b)**2+(z-c)**2);
  }
  gaps[s>0?'rightHand':'leftHand']=mm(Math.sqrt(min));
 }
 const minY=points=>Math.min(...points.map(p=>p[1]));
 gaps.footAboveWelt=mm(minY(skin.vertices)-23);
 gaps.ground=mm(Math.min(minY(lower[1].vertices),minY(lower[2].vertices)));
 return gaps;
}
export function lowerAudit(donor,portrait,standing,shirtSite){
 const old=daughterReport('shirt-05'),{skin,data,views}=prepareDaughterStance(donor,portrait);
 const upper=[daughterKnit(skin),...daughterCoat(skin)];
 if(digest(readFileSync(join(standing,'index.html')))!==old.stance||
    digest(readFileSync(join(shirtSite,'index.html')))!==old.page||
    digest(JSON.stringify([skin.vertices,skin.triangles]))!==old.geometry||
    digest(JSON.stringify(upper))!==old.mesh)throw Error('Expected unchanged 04 and 05 inputs');
 const jeans=daughterJeans(skin),lower=[jeans,...daughterBoots(),...jeanDetails(jeans)];
 const maps=lowerMaps(),shirt=daughterShirtMaps();
 const report={actor:old.actor,revision:6,source:data.meta.hashes,stance:old.stance,shirt:old.page,
  shape:old.geometry,upper:old.mesh,lower:digest(JSON.stringify(lower)),
  structure:inspect(skin,upper,lower),spacingMm:lowerSpace(skin,upper,lower),
  swatches:Object.fromEntries(Object.entries(maps).map(([name,m])=>[name,{rect:m.rect,samples:m.count,rgb:m.base.map(round)}])),
  views:{},turns:[]};
 if(Object.values(report.structure.cuts).some(Boolean)||Object.values(report.spacingMm).some(x=>x<0))throw Error('Check lower garment clearance');
 return {skin,upper,lower,maps,shirt,data,views,report};
}

export function garmentEdges(v,contours,{pixels,w,h},top){
 const zoom=w/v.width;
 function measure(hi,lo){
  const row=y=>Math.round(project(v,[0,y,0])[1]);
  const first=row(hi),last=row(lo),deltas=[];
  let sum=0,width=0;
  for(let r=first;r<=last;r++){
   const ranges=intervals(contours,r+.5);
   const y=Math.floor((r-top+.5)*zoom);
   if(!ranges.length||y<0||y>=h)throw Error('Missing '+v.name+' edge at '+r);
   let l=0,f=w;
   while(l<w&&pixels[4*(y*w+l)+3]<128)l++;
   while(f>0&&pixels[4*(y*w+f-1)+3]<128)f--;
   if(l>=f)throw Error('Missing lower contour');
   const a=l/zoom-ranges[0][0],b=f/zoom-ranges.at(-1)[1];
   deltas.push(Math.abs(a),Math.abs(b));
   sum+=a+b;width+=Math.abs(a-b);
  }
  return {rows:[first,last],samples:deltas.length,meanPx:round(deltas.reduce((n,x)=>n+x,0)/deltas.length),
   maxPx:round(Math.max(...deltas)),centreShiftPx:round(sum/deltas.length),widthErrorPx:round(2*width/deltas.length)};
 }
 return {jeans:measure(636,166),boots:measure(115,23)};
}
