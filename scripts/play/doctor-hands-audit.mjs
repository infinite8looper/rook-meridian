import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {digest} from './reference-set.mjs';
import {crossings} from './cast-crossings.mjs';
import {doctorArt} from './doctor-measure.mjs';
import {doctorStandingMarks} from './doctor-stance.mjs';
import {handCards} from './doctor-hands-render.mjs';

const round=x=>+x.toFixed(3);
const hash=o=>digest(JSON.stringify(o));
const mean=(rows,f)=>rows.reduce((n,r)=>n+f(r),0)/rows.length;

function checkContacts({skin,shirt,lower}){
 const vertices=[],triangles=[],cuts={self:0,cuff:0,trousers:0,collar:0};
 for(const mesh of [skin,...shirt,...lower]){
  for(const t of mesh.triangles){
   if(t.some(i=>{
    const [x,y]=mesh.vertices[i];
    return Math.abs(x)>140&&y>665&&y<930||Math.abs(x)<108&&y>1400&&y<1520;
   }))triangles.push(t.map(i=>i+vertices.length));
  }
  for(const v of mesh.vertices)vertices.push(v);
 }
 const end=skin.vertices.length,lowerStart=end+shirt.reduce((n,m)=>n+m.vertices.length,0);
 crossings({vertices,triangles},()=>true,(a,b)=>Math.min(a.t[0],b.t[0])<end,(a,b,[,y])=>{
  const k=Math.max(a.t[0],b.t[0]);
  cuts[k<end?'self':k>=lowerStart?'trousers':y>1400?'collar':'cuff']++;
 });
 return {triangles:triangles.length,cuts};
}

// Report raw projected errors and fingertip error after subtracting the
// mean knuckle offset. Neither statistic changes the cameras or the pose.
function measure(study,{side,key,v,crop}){
 if(!side)return {crop};
 const {data,joints,skin}=study;
 const rows=doctorStandingMarks(v,data.detections[key],joints,skin).fingers.filter(r=>r.name.startsWith(side+' '));
 const roots=rows.filter(r=>r.name.endsWith(' 0')&&!r.name.includes('thumb'));
 const tips=rows.filter(r=>r.name.endsWith(' 3'));
 if(roots.length!==4||tips.length!==5)throw Error('Missing painted hand '+key+' '+side);
 const dx=mean(roots,r=>r.dx),dy=mean(roots,r=>r.dy);
 return {crop,marks:rows.length,mean:round(mean(rows,r=>r.error)),tips:round(mean(tips,r=>r.error)),
  offset:[round(dx),round(dy)],centeredTips:round(mean(tips,r=>Math.hypot(r.dx-dx,r.dy-dy)))};
}

export function doctorHandsAudit(study){
 const {data,views,body,skin,shirt,lower,maps,portrait}=study;
 const prior=JSON.parse(readFileSync(join(doctorArt,'../doctor-lower-07.json')));
 const previous={standing:hash({body,views}),jacket:hash(shirt),lower:hash(lower)};
 for(const [k,h] of Object.entries(previous))if(h!==prior[k])throw Error('Different doctor '+k);
 for(const [k,h] of Object.entries(prior.sheets))if(data.meta.hashes[k]!==h)throw Error('Different doctor painting '+k);
 let motion=0,moved=0;
 for(const [i,p] of body.vertices.entries()){
  const delta=Math.hypot(...p.map((v,k)=>v-skin.vertices[i][k]));
  if(!delta)continue;
  if(!body.areas[i].endsWith('arm')||p[1]>=865)throw Error('Movement beyond the wrists');
  moved++;motion=Math.max(motion,delta);
 }
 return {study:'doctor-hands-08',sheets:data.meta.hashes,...previous,portrait:hash(portrait),skin:hash(skin),
  refinement:{moved,motion:round(motion),added:skin.vertices.length-body.vertices.length,
   triangles:skin.triangles.length-body.triangles.length},
  contact:checkContacts(study),
  plates:Object.fromEntries(skin.plates.map(f=>[f.key,[round(f.width),round(f.length)]])),
  pigment:Object.fromEntries(Object.entries(maps).map(([key,m])=>[key,{samples:m.count,mean:m.base.map(round)}])),
  views:Object.fromEntries(handCards(study).map(card=>[card.id,measure(study,card)]))};
}
