// Neutral cast workbooks share Rook's controls, turntable and pin format.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {eyes} from './tailor-layers.mjs';
import {wardrobe} from './cast-wardrobe.mjs';
import {faceShape,hairShape,registerSheets} from './cast-head.mjs';
import {castFinish} from './cast-material.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {project} from './reference-tailor.mjs';
import {obj} from './tailor-shell.mjs';

// Bind the projected material to the dressed silhouette once. Do not
// recompute coordinates while rotating or switching individual layers.
function bind(data,parts){
 for(const key of ['body-1','body-3','body-4','body-5']){
  const v=data.views[key],low=new Array(v.height).fill(Infinity),high=new Array(v.height).fill(-Infinity);
  for(const m of parts)for(const p of m.vertices){
   const [u,t]=project(v,p),i=Math.round(t);
   if(i<0||i>=v.height)continue;
   low[i]=Math.min(low[i],u);high[i]=Math.max(high[i],u);
  }
  v.coverage=low.map((_,i)=>{
   const l=Math.max(0,i-6),r=i+7;
   const a=Math.min(...low.slice(l,r)),b=Math.max(...high.slice(l,r));
   return b>a?[+a.toFixed(2),+b.toFixed(2)]:null;
  });
 }
}

export function buildCast(data){
 registerSheets(data);
 const body=faceShape(data);
 const parts=[body,...eyes(body.eyes),...hairShape(data),...wardrobe(data)];
 bind(data,parts);
 return parts.map(({areas,...m})=>({...m,layer:m.layer||'base',vertices:m.vertices.map(p=>p.map(x=>{
  if(!Number.isFinite(x))throw Error('Invalid '+m.name+' vertex');
  return +x.toFixed(3);
 }))}));
}

export function exportCast(folder,donor,out){
 const data=prepareCast(folder,donor);
 return exportStudy(folder,out,data,buildCast(data),castFinish,'Neutral cast study '+data.meta.revision);
}

// Share the review controls and unit conversion. Each fitted study supplies
// its own geometry and self-contained shader, which are frozen in the page.
export function exportStudy(folder,out,{views,detections,joints,meta},model,finish,title,helpers=[]){
 const payload=JSON.stringify({model,views,detections,joints}).replaceAll('<','\\u003c');
 const page=readFileSync(new URL('rook-layers-page.html',import.meta.url),'utf8')
  .replace('Rook · Neutral fit',meta.title+' · Neutral fit')
  .replace('Rook &nbsp;·',meta.title+' &nbsp;·')
  .replace('Character study 17',title)
  .replace(/<a href="http:\/\/127.0.0.1:8994\/".*<\/footer>/,'</footer>')
  .replace("band:'Wristband'","band:'Equipment'").replace("shirt:'Shirt'","shirt:'Collar'")
  .replace('let hair,tone,','const sheets={};let ')
  .replace("clothFinish(...args,hair,enabled('skin')&&tone)",finish.name+"(...args,sheets,views,enabled('skin'))")
  .replace("if(k==='face'){","if(k!=='rear'){")
  .replace('const face={w:sheet.width','sheets[k]={w:sheet.width')
  .replace(/    tone=complexion.*\n    hair=makeFibres.*\n/,'')
  .replace('/*SHADER*/',()=>[shadeConstruction,...helpers,finish,standingResiduals].join('\n'))
  .replace('/*DATA*/',()=>payload);
 mkdirSync(out);
 for(const key of Object.keys(meta.sheets))copyFileSync(join(folder,key+'.png'),join(out,key+'.png'));
 writeFileSync(join(out,'index.html'),page);
 const unit=meta.height/1743;
 const scaled=p=>p.map(x=>+(x*unit).toFixed(4));
 const records=Object.fromEntries(Object.entries(joints).map(([key,j])=>[key,{...j,xyz:scaled(j.xyz),...(j.rest?{rest:scaled(j.rest)}:{})}]));
 writeFileSync(join(out,'joints.json'),JSON.stringify(records,null,2)+'\n');
 for(const name of ['hair','body','wardrobe']){
  const meshes=model.filter(m=>(m.layer==='base'?'body':m.layer==='hair'?'hair':'wardrobe')===name)
   .map(m=>({...m,vertices:m.vertices.map(scaled)}));
  writeFileSync(join(out,name+'.obj'),obj({meshes,guides:[]},4));
 }
 return {model,views};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==5)throw Error('Expected ART_FOLDER MPFB_FOLDER NEW_REVIEW_FOLDER');
 exportCast(...process.argv.slice(2));
}
