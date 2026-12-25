import {writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {helpers} from './review-tobin.mjs';
import {tobinFinish} from './tobin-pigment.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';

const details=[
 ['Eyelids and brows',1,'gaze',140,136,235,101],
 ['Lip seam and chin',1,'jaw',169,247,180,124],
 ['Right ear and temple',3,'ear',153,90,172,199],
 ['Left ear and temple',5,'ear',180,84,178,207],
 ['Curls and forehead',2,'full',103,0,291,166],
 ['Back of the ears and nape',4,'full',110,136,295,198]
];
export function tobinPortraitAudit(site,baseline,save){
 return portraitAudit(site,baseline,save,{actor:'tobin',title:'Tobin',finish:tobinFinish,helpers,details,
  brows:'No brows, lashes or stubble'});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out,mode]=process.argv.slice(2);
 if(!out||existsSync(out)||mode&&mode!=='--compare')throw Error('Expected SITE TOBIN_02 NEW_REPORT [--compare]');
 writeFileSync(out,JSON.stringify(tobinPortraitAudit(site,baseline,mode==='--compare'),null,2)+'\n',{flag:'wx'});
}
