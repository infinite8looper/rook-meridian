import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {crossings} from './cast-crossings.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {fitterFinish} from './fitter-pigment.mjs';
import {portraitHelpers,fitterColors} from './fitter-portrait.mjs';

const details=[
 ['Lids and catchlights',1,'gaze',169,127,192,107],
 ['Oil at the left temple',1,'gaze',277,56,119,129],
 ['Bridge and far eye',2,'gaze',237,142,169,94],
 ['Right sideburn',3,'ear',164,120,191,174],
 ['Crown and nape',4,'full',119,0,289,333],
 ['Left part',5,'ear',131,17,224,149],
 ['Left ear',5,'ear',180,114,198,181],
 ['Lips and jaw',6,'jaw',99,222,185,157]
];

// Signed offsets to the exported skin on the relevant ray. Check every
// vertex in the first and last triangular sections of each fibre. These
// are burial checks, not occlusion tests against the other hairs.
export function fitterRoots(model){
 const skin=model.find(m=>m.kind==='skin');
 const origin=[0,1622,15],axes=[74,107,96];
 const scalp=radialField(skin,origin,axes);
 const front=depthField(skin,([,y,z])=>z>45&&y>1590&&y<1740);
 const cheeks=[1,-1].map(s=>depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,s*x]),
  triangles:skin.triangles},([z,y,x])=>x>30&&y>1540&&z<110));
 const groups={};
 for(const m of model)if(m.fibre){
  const gap=([x,y,z])=>{
   if(m.control==='brows'||m.forehead)return z-front(x,y);
   if(m.burn||m.name.endsWith('temple wave'))return Math.abs(x)-cheeks[+(x<0)](z,y);
   const p=[x,y,z].map((v,i)=>v-origin[i]);
   return (1-scalp(p.map((v,j)=>v/axes[j])))*Math.hypot(...p);
  };
  const root=Math.max(...m.vertices.slice(0,3).map(gap)),tip=Math.min(...m.vertices.slice(-3).map(gap));
  if(!Number.isFinite(root+tip))throw Error('Missing depth for '+m.name);
  const g=groups[m.name]??={count:0,loose:0,buriedEnds:0,leastBurial:Infinity};
  g.count++;
  if(root>=0)g.loose++;
  if(tip<=0)g.buriedEnds++;
  g.leastBurial=Math.min(g.leastBurial,-root);
 }
 return groups;
}

export function fitterCrossings(model){
 const skin=model.find(m=>m.kind==='skin'),back=model.find(m=>m.kind==='recess');
 const vertices=skin.vertices.concat(back.vertices);
 const triangles=skin.triangles.concat(back.triangles.map(t=>t.map(k=>k+skin.vertices.length)));
 return {skinWithRecess:crossings({vertices,triangles},()=>true).hits.length,
  cap:crossings(model.find(m=>m.kind==='roots'),()=>true).hits.length};
}

function turntable(site,{model,views}){
 const sheets=readShirtArt(site,['face']),turns=[],frames=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
  const v={...views['face-1'],center:256,rollSin:0,rollCos:1,sin:S,cos:C};
  const show=p=>{
   const [x,y]=project(v,p);
   return [x*.625,y*.625,p[0]*S+p[2]*C];
  };
  const t={yaw,eyes:[0,0],sideburns:[0,0],hair:0,crop:0,centreLeaks:0};
  const pixels=shadeConstruction(model,show,fitterColors,320,244,S,C,(m,p,ids,xyz,d,w,h)=>{
   fitterFinish(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
   for(let i=0;i<d.length;i++){
    const col=i%w,row=Math.floor(i/w);
    if(!d[i]){
     if(col>=125&&col<195&&row>=50&&row<187)t.centreLeaks++;
     continue;
    }
    const side=+(xyz[3*i]<0),piece=m[ids[i]];
    if(piece.burn)t.sideburns[side]++;
    if(piece.kind==='eye')t.eyes[side]++;
    if(piece.kind==='wave')t.hair++;
    if(row===0||col===0||col===w-1)t.crop++;
   }
  });
  const raw=png(pixels,320,244);
  frames.push('<figure><img width="320" height="244" alt="Fitter at '+yaw+' degrees" src="data:image/png;base64,'+raw.toString('base64')+'"><figcaption>'+yaw+'°</figcaption></figure>');
  turns.push({...t,raster:digest(raw)});
 }
 return {turns,frames:frames.join('')};
}

export function auditFitter(site,baseline,file){
 const path=join(site,'check.html');
 if(!file||existsSync(file)||existsSync(path))throw Error('Choose fresh comparison and report paths');
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const report=portraitAudit(site,baseline,true,{actor:'fitter',title:'Motor pool fitter',helpers:portraitHelpers,finish:fitterFinish,details});
 const {turns,frames}=turntable(site,data);
 const page=readFileSync(path,'utf8').replace('<h2 id="layers">Hair layers</h2>',
  '<details><summary>Full turn · 24 angles</summary><aside>'+frames+'</aside></details><h2 id="layers">Hair layers</h2>');
 if(!page.includes('Full turn · 24 angles'))throw Error('No turn panels');
 writeFileSync(path,page);
 const anchors=Object.entries(data.joints).filter(([id])=>id.startsWith('face-')).map(([id,j])=>
  ({id,marks:j.marks,point:j.pupil||j.xyz,residual:j.residual,obliques:j.check}));
 const archive={actor:'fitter',revision:3,...report,comparison:digest(page),anchors,turns,
  crossings:fitterCrossings(data.model),roots:fitterRoots(data.model)};
 writeFileSync(file,JSON.stringify(archive,null,2)+'\n',{flag:'wx'});
 return archive;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==5)throw Error('Expected SITE BASELINE NEW_REPORT');
 console.log(auditFitter(...process.argv.slice(2)).study);
}
