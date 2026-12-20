import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {dependencies} from './van-esch-portrait.mjs';
import {vanFinish} from './van-esch-pigment.mjs';
import {vanArt,vanEye} from './van-esch-measure.mjs';

export function auditVan(site,baseline,save=false){
 const report=portraitAudit(site,baseline,save,{
  actor:'van-esch',title:'Van Esch',finish:vanFinish,helpers:dependencies,
  details:[
   ['Eyes and brows',1,'gaze',178,143,196,109],['Lower lip and whiskers',1,'jaw',176,251,196,133],
   ['Right ear',3,'ear',154,151,150,151],['Left ear',5,'ear',216,142,159,159],
   ['Right eyelids',3,'gaze',313,152,101,99],['Left eyelids',5,'gaze',98,144,115,101],
   ['Swept part',1,'full',153,1,223,135],['Nape',4,'full',93,181,353,171],
   ['Scarf folds',3,'full',118,280,265,153]
  ]
 });
 const page=readFileSync(join(site,'index.html'),'utf8');
 const {joints,views}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const round=x=>+x.toFixed(3);
 report.detections=digest(readFileSync(join(vanArt,'detections.json')));
 report.eyeHeight=round(vanEye);
 report.cameras={};
 for(const [id,v] of Object.entries(views)){
  const residual=Object.values(joints).flatMap(p=>p.marks[id]?[p.residual[id]]:[]);
  report.cameras[id]={frame:v.camera.map(round),points:residual.length};
  if(residual.length)Object.assign(report.cameras[id],{
   mean:round(residual.reduce((a,b)=>a+b)/residual.length),max:round(Math.max(...residual))});
 }
 report.landmarks=Object.fromEntries(Object.entries(joints).map(([id,p])=>[id,{
  xyz:p.xyz.map(round),used:p.used,observed:p.marks,...(p.rest?{centre:p.rest}:{})}]));
 if(save)report.comparison=digest(readFileSync(resolve(site,'check.html')));
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected STUDY BASELINE NEW_REPORT');
 writeFileSync(out,JSON.stringify(auditVan(site,baseline,true),null,2)+'\n',{flag:'wx'});
}
