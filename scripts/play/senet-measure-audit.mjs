// Plain structure checks before adding any hair, cloth or colour.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {checkCastHead as checkSenetHead} from './cast-head-audit.mjs';
export {checkSenetHead};
import {prepareSenet} from './senet-measure.mjs';
import {senetSkin} from './senet-skin.mjs';

const round=x=>+x.toFixed(3);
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
