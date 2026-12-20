import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {prepareTobin} from './tobin-measure.mjs';
import {tobinSkin} from './tobin-skin.mjs';
import {checkCastHead} from './cast-head-audit.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {intervals} from './cast-wardrobe.mjs';

const round=x=>+x.toFixed(3);
function check(parts,views,detections){
 const audit=checkCastHead(parts,views,detections);
 const v=views['face-1'],d=detections['face-1'];
 const show=p=>[...project(v,p),p[0]*v.sin+p[2]*v.cos];
 const mask=shadeConstruction([parts[0]],show,{body:'#ffffff',skin:'#ffffff'},512,512,v.sin,v.cos);
 const differences=[];
 // Compare the bare outer rims. The top of the ear is partly covered
 // in the artwork. Exclude the upper 10 pixels where curls dominate.
 for(let y=179;y<=265;y++){
  const spans=intervals([d.contours.at(-1)],y+.5);
  let a=0,b=511;
  while(a<512&&!mask[4*(y*512+a)+3])a++;
  while(b>=0&&!mask[4*(y*512+b)+3])b--;
  if(a>=b||!spans.length)throw Error('No ear row '+y);
  differences.push(Math.abs(a-spans[0][0]),Math.abs(b+1-spans.at(-1)[1]));
 }
 audit.ears={points:differences.length,meanPx:round(differences.reduce((a,b)=>a+b)/differences.length),
  maxPx:round(Math.max(...differences))};
 return audit;
}
export function tobinAudit(donor,baseline){
 const html=readFileSync(join(baseline,'index.html'),'utf8');
 const archive=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).tobin;
 if(digest(html)!==archive.page)throw Error('Expected the 02 Tobin viewer');
 const prior=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const data=prepareTobin(donor),parts=tobinSkin(data);
 for(const m of parts)m.vertices=m.vertices.map(p=>p.map(round));
 return {actor:data.meta.title,source:archive.page,units:'native sheet pixels',
  gallery:check(prior.model.filter(m=>m.layer==='base'),prior.views,data.detections),
  measured:check(parts,data.views,data.detections)};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,baseline,out]=process.argv.slice(2);
 if(!out)throw Error('Expected DONOR TOBIN_02 NEW_REPORT');
 writeFileSync(out,JSON.stringify(tobinAudit(donor,baseline),null,2)+'\n',{flag:'wx'});
}
