import {mairKnit,mairNeck,mairYoke} from './mair-knit.mjs';
import {mairSleeves,mairSleeveAudit} from './mair-sleeves.mjs';
import {mairWrap} from './mair-wrap.mjs';
import {mairGear} from './mair-apron-gear.mjs';
import {mairBibFront} from './mair-apron.mjs';
import {mairStraps} from './mair-strap.mjs';
import {crossings} from './cast-crossings.mjs';
import {panelEdges} from './cast-pattern.mjs';

export function mairCoat(skin){
 const m=mairKnit(skin);
 const parts=[m,...mairSleeves(skin),...mairGear(mairBibFront),...mairWrap()];
 return [...parts,mairNeck(m),mairYoke(skin),...mairStraps(m)];
}

// Round to the same precision as the review. Weld the sleeve and ring
// seams to their own cloth only. Check all triangles against the body,
// within each panel and between materials, including cord and hardware.
export function mairCoatAudit(skin,parts){
 const sleeves=mairSleeveAudit(skin,parts.slice(1,5));
 const vertices=skin.vertices.slice(),triangles=skin.triangles.slice();
 const labels=vertices.map(()=>0),index=new Map(),errors={};
 const openings=panelEdges(parts[0]).map(p=>p.length);
 const rings=new Set(parts[0].vertices.filter(p=>p[1]===1180).map(p=>p.join()));
 let joined=0;
 const names=['form',...parts.map(p=>p.name)];
 for(const [j,part] of parts.entries()){
  const ids=part.vertices.map(p=>{
   if(!p.every(Number.isFinite))throw Error('Bad point on '+part.name);
   if(j&&p[1]===1180&&rings.has(p.join()))joined++;
   const v=p.map(x=>+x.toFixed(3)),key=v.join();
   if(!index.has(key)){
    index.set(key,vertices.push(v)-1);
    labels.push(j+1);
   }
   return index.get(key);
  });
  for(const t of part.triangles)triangles.push(t.map(i=>ids[i]));
 }
 const id=a=>labels[a.t[0]];
 const check=crossings({vertices,triangles},a=>a.hi[1]>=420&&a.lo[1]<=1490,
  (a,b)=>id(a)||id(b),(a,b,p)=>{
   const pair=[id(a),id(b)].sort((a,b)=>a-b).map(i=>names[i]).join(' / ');
   const item=errors[pair]??={count:0,first:p.map(Math.round)};
   item.count++;
  });
 return {openings,joined,sleeves,checked:check.count,crossings:check.hits.length,errors};
}
