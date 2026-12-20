import {crossings} from './cast-crossings.mjs';

// Include the entire head and the exposed hand in the body check. Omit
// duplicate inside render faces. Seams, fasteners and hems may meet their
// cloth support. Report these attachments separately from the two shells.
export function checkFatherCloth(skin,parts){
 const vertices=[],triangles=[],groups=[];
 for(const [group,m] of [skin,...parts].entries()){
  if(group&&m.name.endsWith(' inside'))continue;
  const start=vertices.length;
  for(const p of m.vertices){
   if(!p.every(Number.isFinite))throw Error('Invalid point on '+m.name);
   vertices.push(p);groups.push(group);
  }
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
 }
 const totals={body:0,self:0,betweenLayers:0,attachment:0,issues:{}};
 const {count}=crossings({vertices,triangles},({lo,hi})=>hi[1]>768&&lo[1]<1565,
  (a,b)=>groups[a.t[0]]+groups[b.t[0]]>0,(a,b)=>{
   const g=groups[a.t[0]],h=groups[b.t[0]];
   const code=!g||!h?'body':g===h?'self':g<=2&&h<=2?'betweenLayers':'attachment';
   totals[code]++;
   if(code!=='attachment'){
    const name=[g,h].map(i=>i?parts[i-1].name:'body').sort().join(' / ');
    totals.issues[name]=(totals.issues[name]||0)+1;
   }
  });
 return {...totals,triangles:count};
}
