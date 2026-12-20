import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {checkCastHead} from './cast-head-audit.mjs';
import {fatherArt,prepareFather} from './father-measure.mjs';
import {fatherSkin} from './father-skin.mjs';

const round=x=>+x.toFixed(3);
function evidence(parts,views,obs){
 const report=checkCastHead(parts,views,obs);
 const bands=[];
 for(const [id,first,last] of [['face-1',201,280],['face-3',336,358],['face-5',336,358]]){
  const v=views[id],show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
  const img=shadeConstruction([parts[0]],show,{skin:'#808080',body:'#808080'},512,512,v.sin,v.cos);
  const errors=[];
  for(let y=first;y<=last;y++){
   const spans=intervals([obs[id].contours.at(-1)],y+.5);
   let a=0,b=512;
   while(a<512&&!img[4*(y*512+a)+3])a++;
   while(b>0&&!img[4*(y*512+b-1)+3])b--;
   if(a>=b||!spans.length)throw Error('Missing row at '+id+' '+y);
   if(id!=='face-3')errors.push(Math.abs(spans[0][0]-a));
   if(id!=='face-5')errors.push(Math.abs(spans.at(-1)[1]-b));
  }
  bands.push({id,first,last,count:errors.length,meanPx:round(errors.reduce((s,e)=>s+e,0)/errors.length),
   maxPx:round(Math.max(...errors))});
 }
 return {...report,ears:bands[0],chin:bands.slice(1)};
}

export function fatherFormAudit(donor,baseline){
 const html=readFileSync(join(baseline,'index.html'),'utf8');
 const archive=JSON.parse(readFileSync(join(fatherArt,'../neutral-cast-02.json'))).father;
 if(digest(html)!==archive.page)throw Error('Expected the 02 arrivals father viewer');
 const old=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const data=prepareFather(donor),parts=fatherSkin(data);
 for(const m of parts)m.vertices=m.vertices.map(p=>p.map(round));
 const picks=Object.values(data.joints).filter(j=>j.checks).map(j=>({
  name:j.name,used:j.used,observed:j.marks,surface:(j.visible??j.xyz).map(round),
  rms:round(j.rms),obliqueError:Object.values(j.checks).map(round)
 }));
 return {role:data.role,unit:'native cell pixels',baseline:archive.page,
  cameras:Object.fromEntries(Object.entries(data.views).map(([k,v])=>[k,v.camera])),picks,
  gallery:evidence(old.model.filter(m=>m.layer==='base'),old.views,data.detections),
  fitted:evidence(parts,data.views,data.detections)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,baseline,path]=process.argv.slice(2);
 if(!path)throw Error('Expected DONOR FATHER_02 NEW_REPORT');
 writeFileSync(path,JSON.stringify(fatherFormAudit(donor,baseline),null,2)+'\n',{flag:'wx'});
}
