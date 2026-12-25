import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {crossings} from './cast-crossings.mjs';
import {doctorSkin} from './doctor-skin.mjs';
import {prepareDoctor} from './doctor-measure.mjs';

const round=n=>+n.toFixed(3);
const mean=a=>round(a.reduce((s,x)=>s+x,0)/a.length);
// MPFB correspondences used by fit-rook-body.py. Indices survive refinement.
const midline=[[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],
 [455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199]];
export const plainPalette={body:'#84abc1',skin:'#84abc1',eye:'#efede4',iris:'#70482c',
 limbus:'#322415',irisCore:'#49311e',pupil:'#120e09',mouth:'#321e18'};

function measure(parts,views,detections){
 const [head,...eyes]=parts;
 const rows={};
 for(const n of [1,2,3,5,6]){
  const id='face-'+n,v=views[id],obs=detections[id];
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const counts=eyes.map(()=>({irisAndPupil:0,sclera:0}));
  const rgba=shadeConstruction(parts,show,plainPalette,512,512,v.sin,v.cos,(_,pixels,ids,pos,depth)=>{
   for(let j=0;j<depth.length;j++){
    if(!depth[j]||!ids[j])continue;
    const k=ids[j]-1;
    // Shared eye topology puts the limbus on the ring at 0.42 rad.
    if(pos[3*j+2]>=head.eyes[k][2]+16*Math.cos(.42))counts[k].irisAndPupil++;
    else counts[k].sclera++;
   }
  });
  const record=rows[id]={eyes:counts};
  const edge=(y,right)=>{
   let x=right?511:0;
   while(x>=0&&x<512&&!rgba[4*(512*y+x)+3])x+=right?-1:1;
   if(x<0||x>=512)throw Error('No profile at '+id+' '+y);
   return right?x+1:x;
  };
  if(n===3||n===5){
   const errors=[];
   for(let y=145;y<=335;y++){
    const span=intervals([obs.contours.at(-1)],y+.5);
    errors.push(Math.abs(edge(y,n===3)-(n===3?span.at(-1)[1]:span[0][0])));
   }
   record.profile={count:errors.length,mean:mean(errors),worst:round(Math.max(...errors)),
    row:145+errors.indexOf(Math.max(...errors))};
   // Lowest point of lobule, excluding occluded upper ear. The visible
   // profile picks are independent of the automatic facial detections.
   const [u,w]=show(head.vertices[n===3?5428:12027]);
   const [x,y]=n===3?[262,282]:[272,278];
   record.lobe={pick:[x,y],projected:[round(u),round(w)],error:round(Math.hypot(x-u,y-w))};
  }else{
   const marks=midline.map(([j,k])=>[head.vertices[j],k]);
   for(const m of eyes)marks.push([m.vertices[0],m.vertices[0][0]>0?468:473]);
   const errors=marks.map(([p,k])=>{
    const [u,w]=show(p),[x,y]=obs.face[k];
    return Math.hypot(x-u,y-w);
   });
   record.features={count:errors.length,mean:mean(errors),worst:round(Math.max(...errors)),
    landmark:marks[errors.indexOf(Math.max(...errors))][1],chin:round(errors[9]),eyes:errors.slice(-2).map(round)};
   if(n===1){
    // Visible lower cheek to jaw. Avoid the ears above and neck below.
    const errors=[];
    for(let y=290;y<=314;y++){
     const [[a,b]]=intervals([obs.contours.at(-1)],y+.5);
     errors.push(Math.abs(a-edge(y,false)),Math.abs(b-edge(y,true)));
    }
    record.jaw={count:errors.length,mean:mean(errors),worst:round(Math.max(...errors))};
   }
  }
 }
 const {count,hits}=crossings(head,t=>t.hi[1]>1410);
 return {headTriangles:count,strictCrossings:hits.length,views:rows};
}

export function doctorStructure(donor,baseline,revised=false){
 const html=readFileSync(join(baseline,'index.html'),'utf8');
 const archive=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).doctor;
 if(digest(html)!==archive.page)throw Error('Expected the original doctor gallery workbook');
 const prior=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const data=prepareDoctor(donor),now=doctorSkin(data,revised);
 for(const mesh of now)mesh.vertices=mesh.vertices.map(p=>p.map(round));
 return {actor:data.meta.title,baseline:archive.page,art:data.meta.hashes.face,units:'native portrait pixels',
  gallery:measure(prior.model.filter(m=>m.layer==='base'),prior.views,data.detections),
  structure:measure(now,data.views,data.detections)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,baseline,out,version]=process.argv.slice(2);
 if(!out||version&&version!=='04')throw Error('Expected DONOR DOCTOR_02 NEW_REPORT [04]');
 writeFileSync(out,JSON.stringify(doctorStructure(donor,baseline,version==='04'),null,2)+'\n',{flag:'wx'});
}
