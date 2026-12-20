import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {locate} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';
import {daughterArt,eyeHeight,prepareDaughter} from './daughter-measure.mjs';

const round=x=>+x.toFixed(3);
const mean=a=>round(a.reduce((s,x)=>s+x,0)/a.length);
export function daughterMeasurements(donor,baseline){
 const page=readFileSync(join(baseline,'index.html'),'utf8');
 const old=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const data=prepareDaughter(donor),{meta,joints,views,detections}=data;
 const input=readFileSync(join(daughterArt,'detections.json')),raw=JSON.parse(input).views;
 for(const [k,h] of Object.entries(meta.hashes))if(digest(readFileSync(join(baseline,k+'.png')))!==h)
  throw Error('Different daughter sheet '+k);
 const audit={study:'daughter-measure-03',sheets:meta.hashes,detections:digest(input),gallery:digest(page),
  height:meta.height,eyeHeight:round(eyeHeight),galleryEyeHeight:old.model[0].eyes[0][1],
  units:1743,childTarget:digest(readFileSync(join(donor,'caucasian-female-child.target.gz'))),
  contours:{},cameras:{},marks:{},errors:{}};
 for(const [key,{contours}] of Object.entries(raw))if(contours.length!==detections[key].contours.length)
  audit.contours[key]=[contours.length,detections[key].contours.length];
 const check=new Set(['face-2','face-6']);
 const rows={};
 for(const [name,p] of Object.entries(joints)){
  if(!name.startsWith('face-'))continue;
  const prior=locate(old.views,name,p.marks,check);
  audit.marks[name]={xyz:p.xyz.map(round),used:p.used};
  for(const [key,point] of Object.entries(p.marks)){
   const i=+name.slice(5);
   if(check.has(key)&&[468,473,168].includes(i))continue;
   const original=raw[key].face[i];
   (rows[key]??=[]).push({name,prior:prior.residual[key],now:p.residual[key],
    shift:original?Math.hypot(point[0]-original[0],point[1]-original[1]):0});
  }
 }
 for(const [key,v] of Object.entries(views)){
  if(!key.startsWith('face-'))continue;
  const cam=m=>[m.camera[0],m.center,m.scale,m.level,Math.atan2(m.rollSin,m.rollCos)*180/Math.PI].map(round);
  audit.cameras[key]={prior:cam(old.views[key]),now:cam(v)};
  if(!rows[key])continue;
  const a=rows[key],worst=a.reduce((s,t)=>s.now>t.now?s:t);
  audit.errors[key]={count:a.length,before:mean(a.map(q=>q.prior)),after:mean(a.map(q=>q.now)),
   worst:worst.name,max:round(worst.now),correction:round(Math.max(...a.map(q=>q.shift)))};
 }
 return {data,audit};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected DONOR DAUGHTER_BASELINE NEW_REPORT');
 writeFileSync(out,JSON.stringify(daughterMeasurements(donor,baseline).audit,null,2)+'\n');
}
