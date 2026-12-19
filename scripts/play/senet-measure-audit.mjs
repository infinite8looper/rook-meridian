// Plain structure checks before adding any hair, cloth or colour.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {crossings} from './cast-crossings.mjs';
import {prepareSenet} from './senet-measure.mjs';
import {senetSkin} from './senet-skin.mjs';

const round=x=>+x.toFixed(3);
const mean=a=>round(a.reduce((r,x)=>r+x,0)/a.length);
const landmarks=[[294,1],[291,4],[164,5],[135,6],[136,168],[237,151],
 [455,0],[468,13],[496,17],[732,152],[5211,175],[5162,199]];
const palette={body:'#909090',skin:'#909090',eye:'#cccccc'};

export function checkSenetHead(parts,views,detections){
 const [skin,...globes]=parts;
 const result={};
 for(const i of [1,2,3,5,6]){
  const id='face-'+i,v=views[id],obs=detections[id];
  const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const row=result[id]={};
  const eyePixels=[0,0];
  const rgba=shadeConstruction(parts,show,palette,v.width,v.height,v.sin,v.cos,(m,c,ids,xyz,depth)=>{
   for(let j=0;j<depth.length;j++)if(depth[j]&&ids[j])eyePixels[ids[j]-1]++;
  });
  row.eyePixels=eyePixels;
  if(i===3||i===5){
   // Fixed rows on the bare profile between forehead and chin.
   // Require the full series so missing rows cannot improve a fit.
   const errors=[];
   for(let y=145;y<=335;y++){
    const spans=intervals([obs.contours.at(-1)],y+.5);
    const desired=i===3?spans.at(-1)[1]:spans[0][0];
    const step=i===3?-1:1;
    let x=i===3?v.width-1:0;
    while(x>=0&&x<v.width&&!rgba[4*(y*v.width+x)+3])x+=step;
    if(x<0||x>=v.width)throw Error('Empty profile at '+id+' row '+y);
    errors.push(Math.abs(desired-(i===3?x+1:x)));
   }
   row.profile={rows:errors.length,meanPx:mean(errors),maxPx:round(Math.max(...errors)),worstRow:145+errors.indexOf(Math.max(...errors))};
  }else{
   // Use the same topology in the previous workbook and the new skin.
   // The oblique points never drove the local surface correction.
   const marks=landmarks.map(([j,k])=>[skin.vertices[j],k]);
   for(const m of globes)marks.push([m.vertices[0],m.vertices[0][0]>0?468:473]);
   const errors=marks.map(([p,j])=>{
    const [x,y]=show(p),[u,w]=obs.face[j];
    return Math.hypot(x-u,y-w);
   });
   row.landmarks={points:errors.length,meanPx:mean(errors),maxPx:round(Math.max(...errors)),worstId:marks[errors.indexOf(Math.max(...errors))][1]};
  }
 }
 const {hits,count}=crossings(skin,({hi})=>hi[1]>1410);
 return {views:result,headTriangles:count,strictCrossings:hits.length};
}

export function senetAudit(donor,baseline){
 const html=readFileSync(join(baseline,'index.html'),'utf8');
 const archive=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).senet;
 if(digest(html)!==archive.page)throw Error('Expected the 02 Senet viewer');
 const prior=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const data=prepareSenet(donor),parts=senetSkin(data);
 for(const m of parts)m.vertices=m.vertices.map(p=>p.map(round));
 return {actor:data.meta.title,source:archive.page,units:'native sheet pixels',
  gallery:checkSenetHead(prior.model.filter(m=>m.layer==='base'),prior.views,data.detections),
  measured:checkSenetHead(parts,data.views,data.detections)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,baseline,out]=process.argv.slice(2);
 if(!out)throw Error('Expected DONOR GALLERY_SENET NEW_REPORT');
 writeFileSync(out,JSON.stringify(senetAudit(donor,baseline),null,2)+'\n',{flag:'wx'});
}
