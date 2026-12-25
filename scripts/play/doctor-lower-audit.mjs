import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {doctorArt,prepareDoctor} from './doctor-measure.mjs';
import {doctorStance} from './doctor-stance.mjs';
import {doctorShirt} from './doctor-shirt-details.mjs';
import {doctorShirtMaps} from './doctor-shirt-pigment.mjs';
import {doctorShirtSheets} from './doctor-shirt-audit.mjs';
import {doctorLower} from './doctor-lower-details.mjs';
import {lowerMaps,turnView,lined} from './doctor-lower-pigment.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {clothRay} from './tailor-twill.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {crossings} from './cast-crossings.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {digest} from './reference-set.mjs';

const round=x=>+x.toFixed(3);
export function topology(mesh){
 const rings=panelEdges(mesh).map(r=>r.length),n=mesh.vertices.length;
 const adj=Array.from({length:n},()=>[]);
 for(const [a,b,c] of mesh.triangles){
  adj[a].push([b,c]);adj[b].push([c,a]);adj[c].push([a,b]);
 }
 const visited=new Set([0]);
 for(const i of visited)for(const [a,b] of adj[i]){visited.add(a);visited.add(b)}
 // Each vertex link must be one open chain or one cycle. Traversing
 // just the outer hem would miss a pinched fan inside a trouser leg.
 let pinches=0;
 for(const fan of adj){
  const next=new Map(fan),end=new Set(fan.map(e=>e[1]));
  let v=fan.find(e=>!end.has(e[0]))?.[0]??fan[0]?.[0],count=0;
  while(next.has(v)){const k=next.get(v);next.delete(v);v=k;count++}
  if(!count||count!==fan.length)pinches++;
 }
 const euler=n-(mesh.triangles.length+rings.reduce((s,a)=>s+a,0))/2;
 return {name:mesh.name,rings,euler,pinches,connected:n===visited.size};
}

function inspect({body,shirt,lower}){
 const meshes=[...lower,body,...shirt],vertices=[],triangles=[],owners=[];
 const starts=new Map();
 for(const [index,m] of meshes.entries()){
  starts.set(m.name,vertices.length);
  const map=m.vertices.map(p=>{owners.push(index);return vertices.push(p)-1});
  // The top rim of the outsole is also the first row of the leather.
  // Share those exact vertices before testing all nonincident faces.
  if(m.layer==='sole'){
   const start=starts.get(m.name.replace('sole','boot'));
   for(let j=0;j<128;j++){
    if(m.vertices.at(j-128).some((x,i)=>x!==vertices[start+j][i]))throw Error('Open boot welt');
    map[map.length-128+j]=start+j;
   }
  }
  for(const face of m.triangles)if(face.some(i=>m.vertices[i][1]<=946))triangles.push(face.map(i=>map[i]));
 }
 const owner=t=>owners[t.t[0]];
 const cuts={skin:0,hands:0,jacket:0,self:0,trim:0,ankle:0,sole:0};
 const trousers=m=>m.layer==='pants'||m.layer==='trouserTrim';
 crossings({vertices,triangles},()=>true,(a,b)=>Math.min(owner(a),owner(b))<lower.length,(a,b)=>{
  const i=Math.min(owner(a),owner(b)),j=Math.max(owner(a),owner(b));
  if(j===lower.length){
   const t=owner(a)===j?a:b;
   const hand=t.t.some(v=>body.areas[v-starts.get(body.name)].endsWith('arm'));
   cuts[hand?'hands':'skin']++;
  }else if(j>lower.length)cuts.jacket++;
  else if(i===j)cuts.self++;
  else if(trousers(lower[i])!==trousers(lower[j]))cuts.ankle++;
  else if(lower[i].layer==='sole'||lower[j].layer==='sole')cuts.sole++;
  else cuts.trim++;
 });
 const shapes=lower.map(topology);
 return {parts:lower.length,vertices:lower.reduce((s,m)=>s+m.vertices.length,0),
  triangles:lower.reduce((s,m)=>s+m.triangles.length,0),shells:shapes.slice(0,5),
  pinches:shapes.reduce((s,m)=>s+m.pinches,0),disconnected:shapes.filter(m=>!m.connected).map(m=>m.name),cuts};
}

function clearances({body,shirt,lower}){
 const jacket=clothRay(shirt[0]),pants=clothRay(lower[0]);
 const skin=clothRay({...body,triangles:body.triangles.filter(t=>!t.some(i=>body.areas[i].endsWith('arm')))});
 const minimum={};
 function sample(key,inner,outer,x,y,z){
  for(let i=0;i<72;i++){
   const a=2*Math.PI*i/72,u=Math.cos(a),v=Math.sin(a);
   const p=inner(x,y,z,u,v),q=outer(x,y,z,u,v);
   const delta=u*(q[0]-p[0])+v*(q[2]-p[2]);
   if(!(key in minimum)||delta<minimum[key])minimum[key]=delta;
  }
 }
 for(let y=925;y<=945;y+=4){
  sample('waistSkin',skin,pants,0,y,0);
  sample('waistJacket',pants,jacket,0,y,0);
 }
 for(const side of [1,-1]){
  const label=side>0?'Right':'Left';
  const boot=clothRay(lower.find(m=>m.name===label+' boot'));
  for(let y=172;y<193;y+=4)sample('ankleCloth',boot,pants,side*115,y,-35);
  for(let y=66;y<193;y+=6)sample('ankleSkin',skin,boot,side*115,y,-35);
  for(let y=26;y<65;y+=4)sample('heelSkin',skin,boot,side*119,y,-41);
  for(let y=441;y<565;y+=7)sample('kneeSkin',skin,pants,side*103,y,-5);
 }
 const foot=body.vertices.filter(p=>p[1]<200);
 const heels=foot.filter(p=>p[2]< -25),toes=foot.filter(p=>p[2]>40);
 const bottom=points=>Math.min(...points.map(p=>p[1]));
 minimum.heelAboveSole=bottom(heels)-13;
 minimum.toesAboveSole=bottom(toes)-13;
 minimum.ground=bottom(lower.filter(m=>m.layer==='sole').flatMap(m=>m.vertices));
 return Object.fromEntries(Object.entries(minimum).map(([key,v])=>[key,round(v)]));
}

function compact(meshes,high){
 return meshes.map(m=>({...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<=high))})).filter(m=>m.triangles.length);
}
function sweep({body,shirt,lower}){
 const parts=compact([...shirt,...lower],1020);
 const arm=t=>t.some(i=>body.areas[i].endsWith('arm'));
 const models=[{...body,triangles:body.triangles.filter(t=>!arm(t)&&body.vertices[t[0]][1]<1080)},
  {...body,triangles:body.triangles.filter(arm)},...lined(parts)];
 const reverse=parts.map(m=>({...m,triangles:m.triangles.map(([a,b,c])=>[a,c,b])}));
 const colors=Object.fromEntries(models.map(m=>[m.kind,'#999999']));
 const result=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const {width:w,height:h,sin:s,cos:c}=turnView(yaw);
  const show=([x,y,z])=>[280+z*s-x*c,1018-y,x*s+z*c];
  let visible=0,missing=0,underside=0;
  const outside=shadeConstruction(models,show,colors,w,h,s,c,(_,rgb,ids,xyz,depth)=>{
   for(let i=0;i<ids.length;i++)if(depth[i]){
    if(!ids[i]&&xyz[3*i+1]<942)visible++;
    if(ids[i]>=parts.length+2)underside++;
   }
  });
  const inside=shadeConstruction(reverse,show,colors,w,h,s,c);
  for(let i=3;i<outside.length;i+=4)if(!outside[i]&&inside[i])missing++;
  result.push({yaw,visible,missing,underside});
 }
 return result;
}

// Include the spaces between legs and both shoes. Traced shadows
// occasionally split a toe. Keep the original observations intact.
function measure(meshes,v,contours){
 const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,'#999999']));
 const pixels=shadeConstruction(meshes,show,colors,v.width,v.height,v.sin,v.cos);
 let sum=0,rows=0,max=0,worst,sole=-1,reference=-1;
 const bands={};
 for(let y=0;y<v.height;y++){
  const level=v.level+(v.height/2-y-.5)/v.scale;
  if(level>916||level< -18)continue;
  const key=level>703?'hips':level>407?'knees':level>166?'calves':'boots';
  const stats=bands[key]??={match:0,union:0};
  const runs=intervals(contours,y+.5);
  let left=v.width,right=-1;
  for(let x=0;x<v.width;x++){
   const seen=pixels[(y*v.width+x)*4+3]>0;
   const art=runs.some(([a,b])=>x+.5>=a&&x+.5<=b);
   if(seen){left=Math.min(x,left);right=x+1;sole=y}
   if(art)reference=y;
   if(seen||art)stats.union++;
   if(seen&&art)stats.match++;
  }
  if(!runs.length||right<0)continue;
  const a=Math.abs(left-runs[0][0]),b=Math.abs(right-runs.at(-1)[1]);
  sum+=a+b;rows++;
  if(Math.max(a,b)>max){max=Math.max(a,b);worst=y}
 }
 const overlap=Object.fromEntries(Object.entries(bands).map(([name,b])=>[name,round(b.match/b.union)]));
 return {rows,mean:round(sum/(2*rows)),max:round(max),worst,soleDelta:sole-reference,overlap};
}

export function doctorLowerAudit(donor){
 const data=prepareDoctor(donor),weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const {body,views}=doctorStance(data,weights),shirt=doctorShirt(body),lower=doctorLower(body);
 const sheets=doctorShirtSheets(),maps=lowerMaps(sheets);
 const model={body,shirt,lower,maps,jacketMaps:doctorShirtMaps(sheets)};
 const prior=JSON.parse(readFileSync(join(doctorArt,'../doctor-shirt-06.json')));
 const standing=digest(JSON.stringify({body,views})),jacket=digest(JSON.stringify(shirt));
 if(prior.stance!==standing||prior.shirt!==jacket)throw Error('Doctor 05 or 06 changed');
 const meshes=compact([body,...lined([...shirt,...lower])],1040);
 const report={study:'doctor-lower-07',sheets:data.meta.hashes,standing,jacket,lower:digest(JSON.stringify(lower)),
  structure:inspect(model),clearance:clearances(model),turn:sweep(model),
  pigment:Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{samples:m.count,mean:m.base.map(round)}])),
  views:Object.fromEntries(Object.entries(views).map(([id,v])=>[id,measure(meshes,v,data.detections[id].contours)]))};
 return {report,model,views,sheets};
}
