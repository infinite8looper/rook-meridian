import {residuals} from './cast-stance-audit.mjs';
import {plateAt} from './kez-hands.mjs';
import {digest} from './reference-set.mjs';
import {verifyLower} from './kez-lower-review.mjs';
import {readFileSync} from 'node:fs';

const source=name=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-'+name+'.json',import.meta.url)));
const r=x=>+x.toFixed(3);
const avg=a=>r(a.reduce((s,n)=>s+n,0)/a.length);

export function fixedGeometry(s){
 const ids=verifyLower(s.fit,s.outfit);
 const lower=source('lower-07'),shirt=source('shirt-06');
 const mesh=digest(JSON.stringify(s.outfit.lower));
 if(mesh!==lower.mesh||ids.shirt!==lower.shirt||s.proof.geometry!==shirt.head.geometry)
  throw Error('Expected fixed Kez 04–07 geometry');
 // The finish assigns colours directly to existing skin fragments.
 // Keep the clearance reports linked to the verified underlying meshes.
 return {...ids,head:s.proof,lower:mesh,lowerPage:lower.page,
  pose:digest(JSON.stringify(s.fit.skin.digits)),shirtToSkin:shirt.geometry.collisions.skin,
  lowerToHands:lower.geometry.counts.hands};
}

export function nailAudit(s){
 const {vertices,triangles}=s.fit.skin;
 const result={};
 for(const f of Object.values(s.frames).flat()){
  const used=new Set();
  for(const [i,[x,y,z]] of vertices.entries()){
   if(y<660||y>780||Math.abs(x)<168)continue;
   const q=plateAt(f,x,y,z);
   if(q&&q.edge<1)used.add(i);
  }
  const core=f.id+10;
  const connected=new Set([core]);
  for(let count=0;count<connected.size;){
   count=connected.size;
   for(const t of triangles){
    if(t.some(i=>connected.has(i)))for(const i of t)if(used.has(i))connected.add(i);
   }
  }
  if(!used.has(core)||connected.size!==used.size)throw Error('Disconnected nail mask '+f.side+' '+f.finger);
  result[f.side+'-'+f.finger]={root:f.id,width:r(f.width),length:r(f.length),vertices:used.size};
 }
 return result;
}

// Compare both in place and after subtracting the four knuckle offsets.
// The latter is diagnostic only and never applied to the picture.
export function handResidual(fit,name,side){
 const rows=residuals(fit.views[name],fit.marks[name],fit.joints)
  .filter(m=>m.name.startsWith(side+'-hand-')).slice(1);
 const knuckles=rows.filter(m=>/hand-(5|9|13|17)$/.test(m.name));
 if(rows.length!==20||knuckles.length!==4)throw Error('Missing painted landmarks');
 const dx=avg(knuckles.map(m=>m.dx)),dy=avg(knuckles.map(m=>m.dy));
 const relative=rows.map(m=>Math.hypot(m.dx-dx,m.dy-dy));
 return {n:rows.length,mean:avg(rows.map(m=>m.error)),max:r(Math.max(...rows.map(m=>m.error))),
  knuckles:[dx,dy],relative:avg(relative),worstRelative:r(Math.max(...relative))};
}

export function colourCheck(s,v,tile,ss){
 const {frame:{left,top,width,height,scale},result,cover}=tile;
 const art=s.charts.sheets[v.name.startsWith('rear')?'rear':'body'];
 const [cx,cy]=v.cell;
 const reference=[0,0,0],model=[0,0,0];
 let painted=0,overlap=0,rendered=0,total=0;
 for(let y=Math.ceil(top);y<Math.min(v.height,top+height/scale-1);y++)
  for(let x=Math.max(0,Math.ceil(left));x<Math.min(v.width,left+width/scale-1);x++){
   const q=4*((cy+y)*art.w+cx+x);
   const a=art.pixels[q],b=art.pixels[q+1],c=art.pixels[q+2];
   // Reject grey backdrop, jacket and dark folds in the canvas. A
   // colour test is only an estimate of painted skin coverage.
   const valid=a>74&&a-b>22&&a-c>34&&a<211;
   if(valid)painted++;
   const ix=Math.floor((x+.5-left)*scale*ss),iy=Math.floor((y+.5-top)*scale*ss);
   const i=iy*width*ss+ix;
   if(!cover[i])continue;
   rendered++;
   if(!valid)continue;
   overlap++;
   for(let j=0;j<3;j++){
    reference[j]+=art.pixels[q+j];model[j]+=result[i*4+j];
    total+=Math.abs(art.pixels[q+j]-result[i*4+j]);
   }
  }
 const rgb=a=>overlap?a.map(x=>r(x/overlap)):null;
 return {painted,rendered,overlap,source:rgb(reference),model:rgb(model),
  error:overlap?r(total/(3*overlap)):null};
}
