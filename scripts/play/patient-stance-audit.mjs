import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {auditBody} from './cast-stance-audit.mjs';
import {project} from './reference-tailor.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {rounded} from './patient-skin.mjs';
import {height,limits} from './patient-stance.mjs';

const round=x=>+x.toFixed(3);
const hash=m=>digest(JSON.stringify([m.vertices,m.triangles]));
const sides=['right','left'];
const crown=parts=>parts.reduce((h,m)=>Math.max(h,...m.vertices.map(p=>p[1])),0);

export function patientHead(fit,site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 const report=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-portrait-03.json',import.meta.url)));
 if(digest(page)!==report.page)throw Error('Expected the frozen patient 03 portrait');
 const {model}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const cut=hash(model[0]);
 for(const skin of [fit.skin,fit.baseline]){
  const head=rounded(trimPanel(skin,(_,y)=>y-1460));
  if(hash(head)!==cut)throw Error('Changed patient at the neck');
 }
 const hair=model.filter(m=>m.layer==='hair');
 if(crown(model)!==height||hair.filter(m=>m.fibre).length!==report.fibres)throw Error('Check the hair and crown');
 return {model,proof:{page:report.page,cut,cutMm:1460,bareCrownMm:crown(model.slice(0,1)),crownMm:height,
  nominalMm:fit.data.meta.height,differenceMm:round(height-fit.data.meta.height),
  fibres:report.fibres,hair:digest(JSON.stringify(hair)),eyes:digest(JSON.stringify(model.slice(1,3)))}};
}

// A continuous donor remains one closed component through the neck,
// fingers and feet. Check each directed side against its reverse.
function topology({vertices,triangles}){
 const n=vertices.length,edges=new Set(),adj=vertices.map(()=>[]);
 for(const t of triangles)for(let k=0;k<3;k++){
  const a=t[k],b=t[(k+1)%3];
  if(a===b||edges.has(a*n+b))throw Error('Repeated edge');
  edges.add(a*n+b);
  adj[a].push(b);
 }
 for(const id of edges)if(!edges.has((id%n)*n+Math.floor(id/n)))throw Error('Open skin');
 const seen=new Set([0]);
 for(const i of seen)for(const k of adj[i])seen.add(k);
 if(seen.size!==n)throw Error('Detached skin');
 return {connectedVertices:n,edges:edges.size/2,triangles:triangles.length,euler:n-edges.size/2+triangles.length};
}
function region(skin,tag,top){
 return skin.vertices.filter((p,i)=>skin.areas[i]===tag&&p[1]<top);
}
function box(pts){
 return pts[0].map((_,k)=>{
  const a=pts.map(p=>p[k]);
  return [round(Math.min(...a)),round(Math.max(...a))];
 });
}
// Native jacket cuff centre and lowest visible finger. The rear far
// hands are partly visible but have no labelled individual digits.
function rearCheck(v,skin,joints){
 const [side,cuff,paintedBottom]=v.name==='rear-1'?['right',[415,741],844]:['left',[111,743],844];
 const wrist=project(v,joints[side+'-wrist'].rest);
 const hand=region(skin,side[0]+'arm',830).map(p=>project(v,p));
 const projectedBottom=box(hand)[1][1];
 return {cuff,projectedWrist:wrist.map(round),paintedBottom,projectedBottom,
  bottomError:round(projectedBottom-paintedBottom)};
}

// Right and left boot bottoms. Blank entries mean that a second
// sole is partly hidden and its floor cannot be measured reliably.
export const floors=[[862,862],[862,857],[861,null],[860,861],[null,862],[859,863],[1381,1377],[1377,1382]];
export function auditStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Patient',revision:4,cut:1460,rearCheck});
 const {skin,joints}=fit;
 report.surface.topology=topology(skin);
 report.surface.geometry=hash(skin);
 report.restMm=Object.fromEntries(Object.entries(joints).filter(([k])=>!k.startsWith('face-'))
  .map(([k,j])=>[k,j.rest.map(round)]));
 report.feet={};
 for(const [index,side] of sides.entries()){
  const foot=region(skin,side[0]+'leg',125);
  const heel=foot.filter(p=>p[2]<-65),forefoot=foot.filter(p=>p[2]>35);
  report.feet[side]={boundsMm:box(foot),heelGapMm:box(heel)[1][0],forefootGapMm:box(forefoot)[1][0]};
  for(const [i,[id,v]] of Object.entries(fit.views).entries()){
   const row=report.views[id],painted=floors[i][index];
   const bounds=box(foot.map(p=>project(v,p))),bottom=bounds[1][1];
   row.extents=limits[i];
   const gap=points=>painted===null?null:round(painted-box(points.map(p=>project(v,p)))[1][1]);
   (row.feet??={})[side]={bounds,painted,gap:painted===null?null:round(painted-bottom),
    heelGap:gap(heel),forefootGap:gap(forefoot)};
  }
 }
 // The rear paintings reveal the near iris. Project the same pole
 // without rotating the head away from the torso or assuming visibility.
 for(const [i,painted] of [[361,125],[185,132]].entries()){
  const id='rear-'+(i+1),[x,y,z]=skin.eyes[i];
  const pole=project(fit.views[id],[x,y,z+16]).map(round);
  report.views[id].headCheck={painted,pole,offset:pole.map((p,j)=>round(p-painted[j]))};
 }
 return report;
}
