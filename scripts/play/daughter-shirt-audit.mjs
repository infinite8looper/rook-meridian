import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {prepareDaughterStance} from './daughter-stance.mjs';
import {sections} from './daughter-stance-review.mjs';
import {daughterKnit} from './daughter-knit.mjs';
import {daughterCoat} from './daughter-coat.mjs';
import {daughterShirtMaps} from './daughter-shirt-pigment.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3);
const mm=x=>round(x*1342/1743);
export function daughterReport(n){
 return JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/daughter-'+n+'.json',import.meta.url)));
}
function inspect(skin,parts){
 const vertices=[],triangles=[],source=[];
 const boundaries=[];
 for(const [k,m] of [skin,...parts].entries()){
  const start=vertices.length;
  for(const p of m.vertices){vertices.push(p);source.push(k)}
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
  if(!k)continue;
  const edges=panelEdges(m);
  const loops=edges.map(r=>r.length);
  boundaries.push({part:m.name??m.kind,vertices:m.vertices.length,triangles:m.triangles.length,loops,
   euler:m.vertices.length-(m.triangles.length+loops.reduce((a,b)=>a+b,0))/2});
 }
 const cuts={body:0,knitSelf:0,knitToCoat:0,raincoat:0};
 const which=t=>source[t.t[0]];
 const {count}=crossings({vertices,triangles},t=>t.hi[1]>=780&&t.lo[1]<=1418,
  (a,b)=>which(a)||which(b),(a,b)=>{
   const x=which(a),y=which(b);
   if(!x||!y)cuts.body++;
   else if(x===1&&y===1)cuts.knitSelf++;
   else if(x===1||y===1)cuts.knitToCoat++;
   else cuts.raincoat++;
  });
 const hands={};
 for(const s of [1,-1]){
  const points=skin.vertices.filter(([x,y],i)=>s*x>0&&y<834&&skin.areas[i].endsWith('arm'));
  function nearest(m){
   let best=Infinity;
   for(const [x,y,z] of m.vertices){
    if(s*x<=0||y>880)continue;
    for(const [a,b,c] of points)best=Math.min(best,(x-a)**2+(y-b)**2+(z-c)**2);
   }
   return mm(Math.sqrt(best));
  }
  hands[s===1?'right':'left']={samples:points.length,knitMm:nearest(parts[0]),coatMm:nearest(parts[1])};
 }
 return {boundaries,cuts,trianglesTested:count,handVertexDistances:hands};
}
function snaps(parts,v){
 const observed=[[235,374],[237,323],[239,278],[240.5,245.5],[242.5,209],[194,317],[205,171],
  [276,373],[273,323],[270,275],[267,245],[267,209],[317,317],[309,171]];
 const marks=parts.filter(m=>m.kind==='stud').map((m,j)=>{
  const fitted=project(v,m.vertices.at(-1)),[x,y]=observed[j];
  return {name:m.name,observed:[x,y],projected:fitted.map(round),errorPx:round(Math.hypot(fitted[0]-x,fitted[1]-y))};
 });
 return {marks,meanPx:round(marks.reduce((n,m)=>n+m.errorPx,0)/marks.length)};
}
export function auditDaughterShirt(donor,portrait,standing){
 const study=daughterReport('stance-04');
 if(digest(readFileSync(join(standing,'index.html')))!==study.page)throw Error('Expected the frozen 04 comparison');
 const fit=prepareDaughterStance(donor,portrait);
 const {skin,views,data}=fit;
 const geometry=digest(JSON.stringify([skin.vertices,skin.triangles]));
 if(geometry!==study.mesh.geometry)throw Error('Underlying 04 silhouette changed');
 const parts=[daughterKnit(skin),...daughterCoat(skin)];
 const maps=daughterShirtMaps();
 const hair=fit.portrait.details.filter(m=>m.kind==='hair');
 const low=ms=>Math.min(...ms.map(m=>Math.min(...m.vertices.map(p=>p[1]))));
 const highest=Math.max(...parts.map(m=>Math.max(...m.vertices.map(p=>p[1]))));
 const gap=low(hair)-highest;
 const report={actor:study.actor,revision:5,stance:study.page,geometry,source:data.meta.hashes,
  mesh:digest(JSON.stringify(parts)),structure:inspect(skin,parts),snaps:snaps(parts,views['body-1']),
  hairAboveCoatMm:mm(gap),pigment:Object.fromEntries(Object.entries(maps).map(([name,m])=>
   [name,{samples:m.count,sheetRect:m.rect,rgb:m.base.map(round)}])),views:{},turns:[]};
 if(gap<=0||Object.values(report.structure.cuts).some(Boolean))throw Error('Check garment clearance');
 // Only the very bottom of her curls enters these cropped frames.
 const form=[...sections(skin),...hair.filter(m=>m.vertices.some(p=>p[1]<1510))];
 return {report,form,parts,maps,views,data};
}
