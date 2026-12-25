// Compare the measured figure with the fitted rest mesh, with and without
// camera changes. Every error is measured in native reference pixels.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {crossings} from './cast-crossings.mjs';
import {prepareSenet} from './senet-measure.mjs';
import {senetSkin} from './senet-skin.mjs';
import {senetStance} from './senet-stance.mjs';

const round=x=>+x.toFixed(3);
const digits=['thumb','index','middle','ring','pinky'];
function errors(rows){
 if(!rows.length)throw Error('Missing measured points');
 const worst=rows.reduce((a,b)=>a.error>b.error?a:b);
 return {count:rows.length,mean:round(rows.reduce((sum,r)=>sum+r.error,0)/rows.length),
  max:round(worst.error),worst:worst.name};
}

export function senetStandingErrors({joints,detections},skin,views){
 const turns={},bySheet={body:{},rear:{}};
 for(const [id,v] of Object.entries(views)){
  const sheet=id.split('-')[0];
  if(sheet==='face')continue;
  const {body,hands}=detections[id];
  const points=standingResiduals(v,body,joints,project),fingers=[],tips=[];
  for(const [side,hand] of Object.entries(hands)){
   if(id===(side==='right'?'body-5':'body-3'))continue;
   for(const [i,name] of digits.entries()){
    for(const [k,p] of skin.digits[side+'-'+name].entries()){
     const mark=hand[4*i+k+1];
     if(!mark)continue;
     const [x,y]=project(v,p);
     const row={name:side+' '+name+' '+(k+1),error:Math.hypot(x-mark[0],y-mark[1])};
     fingers.push(row);
     if(k===3)tips.push(row);
    }
   }
  }
  turns[id]={camera:v.camera.slice(0,2)};
  for(const [key,rows] of Object.entries({points,fingers,tips})){
   turns[id][key]=errors(rows);
   (bySheet[sheet][key]??=[]).push(...rows.map(r=>({...r,name:id+' '+r.name})));
  }
 }
 for(const group of Object.values(bySheet))for(const k in group)group[k]=errors(group[k]);
 return {...bySheet,turns};
}

export function roundedSenet(skin){
 return {...skin,vertices:skin.vertices.map(p=>p.map(round))};
}

function interference(body){
 const rounded=roundedSenet(body);
 const {hits,count}=crossings(rounded,()=>true);
 const ranges={toes:0,hands:0,underarms:0,other:0};
 for(const [x,y] of hits){
  if(y<70)ranges.toes++;
  else if(y>=700&&y<880&&Math.abs(x)>170)ranges.hands++;
  else if(y>1200&&y<1350&&Math.abs(x)>100)ranges.underarms++;
  else ranges.other++;
 }
 return {triangles:count,strictCrossings:hits.length,ranges};
}

export function senetStanceAudit(donor){
 const data=prepareSenet(donor),oldViews=structuredClone(data.views);
 const weights=JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights;
 const [prior]=senetSkin(data);
 const raw=senetStandingErrors(data,prior,oldViews);
 const [skin]=senetStance(data,weights);
 const fitted=senetStandingErrors(data,skin,oldViews);
 const registered=senetStandingErrors(data,skin,data.views);
 return {actor:data.meta.title,units:'native sheet pixels',source:data.meta.hashes,
  before:interference(prior),after:interference(skin),raw,fitted,registered};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,path]=process.argv.slice(2);
 if(!path)throw Error('Expected DONOR NEW_REPORT');
 writeFileSync(path,JSON.stringify(senetStanceAudit(donor),null,2)+'\n',{flag:'wx'});
}
