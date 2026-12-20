import {writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {helpers} from './review-senet.mjs';
import {senetFinish} from './senet-pigment.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
export {paint,comparePortrait,image} from './cast-portrait-audit.mjs';

const details=[
 ['Brow and lashes',1,'gaze',167,164,216,103],
 ['Freckles and mouth',1,'jaw',179,229,201,136],
 ['Right temple',3,'ear',191,103,187,201],
 ['Left temple',5,'ear',148,100,191,203],
 ['Loose lock',2,'ear',157,81,170,248],
 ['Upper curls',4,'full',108,0,314,243]
];
export function senetPortraitAudit(site,baseline,save){
 return portraitAudit(site,baseline,save,{actor:'senet',title:'Mara Senet',finish:senetFinish,helpers,details});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out,mode]=process.argv.slice(2);
 if(!out||existsSync(out)||mode&&mode!=='--compare')throw Error('Expected SITE SENET_02 NEW_REPORT [--compare]');
 writeFileSync(out,JSON.stringify(senetPortraitAudit(site,baseline,mode==='--compare'),null,2)+'\n',{flag:'wx'});
}
