import {auditBody} from './cast-stance-audit.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {digest} from './reference-set.mjs';
import {crossings} from './cast-crossings.mjs';
import {project} from './reference-tailor.mjs';

const round=x=>+x.toFixed(3);
function rearCheck(view,skin,joints){
 const right=view.name==='rear-1',arm=right?'rarm':'larm',side=right?'right':'left';
 const cuff=right?[418,736]:[124,737],paintedBottom=838;
 const wrist=joints[side+'-wrist'];
 const projectedWrist=project(view,wrist.rest??wrist.xyz).map(round);
 let bottom=-Infinity;
 for(const [i,p] of skin.vertices.entries())if(skin.areas[i]===arm&&p[1]<860)bottom=Math.max(bottom,project(view,p)[1]);
 return {cuff,projectedWrist,paintedBottom,projectedBottom:round(bottom),bottomError:round(bottom-paintedBottom)};
}


// A closed component with a valid fan at every vertex. In particular,
// the original 68 shoulder edges become interior edges on both sides.
export function daughterConnectivity(mesh){
 const fans=mesh.vertices.map(()=>[]);
 const edges=panelEdges(mesh);
 for(const [a,b,c] of mesh.triangles){
  fans[a].push([b,c]);fans[b].push([c,a]);fans[c].push([a,b]);
 }
 const reached=new Set([0]);
 for(const i of reached)for(const [n] of fans[i])reached.add(n);
 let pinches=0;
 for(const ring of fans){
  const next=new Map(ring),first=ring[0]?.[0];
  let n=first;
  do{
   const m=next.get(n);
   next.delete(n);n=m;
  }while(next.has(n));
  if(!ring.length||n!==first||next.size)pinches++;
 }
 const vertices=mesh.vertices.length,triangles=mesh.triangles.length;
 return {vertices,triangles,euler:vertices-(triangles+edges.flat().length)/2,
  loops:edges.length,pinches,componentsComplete:vertices===reached.size};
}

const pupils={
 'body-1':[[237,80],[270,80]],'body-2':[[193,79],[220,79]],
 'body-3':[[236,77]],'body-4':[],'body-5':[null,[78,78]],
 'body-6':[[99,79],[129,77]],'rear-1':[[372,169]],'rear-2':[null,[181,167]]
};

function headAndBoots(fit,id){
 const v=fit.views[id],angles={};
 const eyes=pupils[id].flatMap((painted,i)=>{
  if(!painted)return [];
  const p=fit.data.joints['face-'+(i?473:468)].xyz;
  const projected=project(v,p).map(round);
  return [{side:i?'left':'right',painted,projected,dy:round(projected[1]-painted[1]),dx:round(projected[0]-painted[0])}];
 });
 for(const [key,view] of Object.entries({original:fit.original[id],current:v})){
  let crown=Infinity;
  const soles={rleg:-Infinity,lleg:-Infinity};
  for(const m of fit.portrait.details)if(m.kind==='hair'){
   for(const p of m.vertices)if(p[1]>1690)crown=Math.min(crown,project(view,p)[1]);
  }
  for(const [i,p] of fit.skin.vertices.entries())if(p[1]<105){
   const tag=fit.skin.areas[i];
   soles[tag]=Math.max(soles[tag],project(view,p)[1]);
  }
  const floor=view.level*view.scale+view.height/2;
  angles[key]={crown:round(crown),floor:round(floor),rightGap:round(floor-soles.rleg),leftGap:round(floor-soles.lleg)};
 }
 return {eyes,...angles};
}

// Cell coordinates read at the edges of the leather. A positive value
// here measures horizontal room in projection, not a 3D clearance.
function handAndHeel(fit,id){
 const spec={
  'body-3':['r',144,262, [201,236,442]],
  'body-5':['l',163,46, [82,116,444]],
  'rear-1':['r',303,456, [393,445,838]],
  'rear-2':['l',230,83, [98,147,838]]
 }[id];
 if(!spec)return;
 const [side,heel,toe,artHand]=spec,dir=Math.sign(toe-heel),view=fit.views[id];
 const values={};
 for(const [key,skin] of [['initial',fit.baseline],['current',fit.skin]]){
  let rear=Infinity,front=-Infinity,low=Infinity,high=-Infinity,bottom=-Infinity;
  for(const [i,p] of skin.vertices.entries()){
   if(skin.areas[i]===side+'leg'&&p[1]<99){
    const x=project(view,p)[0]*dir;
    rear=Math.min(rear,x);front=Math.max(front,x);
   }
   if(skin.areas[i]===side+'arm'&&p[1]<820){
    const [x,y]=project(view,p);
    low=Math.min(low,x);high=Math.max(high,x);bottom=Math.max(bottom,y);
   }
  }
  values[key]={heelGap:round(rear-dir*heel),toeGap:round(dir*toe-front),
   hand:[low,high,bottom].map(round)};
 }
 return {side,heel,toe,artHand,...values};
}

function frame(fit,report){
 const stature=fit.data.meta.height,mm=stature/1743;
 const hair=fit.portrait.details.filter(m=>m.kind==='hair');
 const crown=Math.max(...hair.map(m=>Math.max(...m.vertices.map(p=>p[1]))));
 const soles={};
 for(const [side,tag] of [['right','rleg'],['left','lleg']]){
  const bottom=Math.min(...fit.skin.vertices.filter((_,i)=>fit.skin.areas[i]===tag).map(p=>p[1]));
  soles[side]={fitting:round(bottom),mm:round(mm*bottom)};
 }
 for(const surface of Object.values(report.surface)){
  const gap=surface.handThighVertexGapMm;
  surface.handThighVertexGapFitting={...gap};
  for(const key of Object.keys(gap))gap[key]=round(gap[key]*mm);
 }
 report.frame={statureMm:stature,fittingHeight:1743,source:fit.data.meta.hashes,crown:round(crown),crownMm:round(mm*crown),
  eyeLine:fit.skin.eyes[0][1],eyeLineMm:round(mm*fit.skin.eyes[0][1]),soles,
  hairFibres:hair.filter(m=>m.fibre).length,hairGeometry:digest(JSON.stringify(hair.map(m=>[m.vertices,m.triangles])))};
 report.mesh=daughterConnectivity(fit.skin);
 report.mesh.geometry=digest(JSON.stringify([fit.skin.vertices,fit.skin.triangles]));
 // The common audit groups all low contacts together. Distinguish
 // hand issues from pre-existing crossings between the child's toes.
 const initial=report.surface.initial;
 const feet=crossings(fit.baseline,({lo})=>lo[1]<130);
 for(const side of ['right','left']){
  const n=feet.hits.filter(([x])=>(x>0)===(side==='right')).length;
  initial.bands[side+'Hand']-=n;
  initial.bands[side+'Foot']=n;
 }
 for(const id of Object.keys(fit.views)){
  report.views[id].alignment=headAndBoots(fit,id);
  const detail=handAndHeel(fit,id);
  if(detail)report.views[id].detail=detail;
 }
}

export function daughterStanceAudit(fit){
 const report=auditBody(fit,fit.portrait.proof,{actor:'Arrivals daughter',revision:4,rearCheck,cut:1360});
 frame(fit,report);
 return report;
}
