// Compare the neutral lower layers in the existing 04 optical frame.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSenet} from './senet-measure.mjs';
import {senetStance} from './senet-stance.mjs';
import {roundedSenet} from './senet-stance-audit.mjs';
import {senetTailoring} from './senet-tailoring.mjs';
import {finishSenetShirt} from './senet-twill.mjs';
import {fittingSheet} from './senet-shirt-audit.mjs';
import {senetLegwear} from './senet-trousers.mjs';
import {senetBoots} from './senet-boots.mjs';
import {finishSenetWorkwear} from './senet-drill.mjs';

export function senetLowerAudit(donor,path){
 const data=prepareSenet(donor);
 const skin=roundedSenet(senetStance(data,JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights)[0]);
 const parts=[...senetLegwear(),...senetBoots()].map(roundedSenet);
 const model=[skin,...senetTailoring().map(roundedSenet),...parts];
 return fittingSheet({data,parts,model,path,crop:[.45,.99],range:[698,30],diagnostics:true,
  finishes:[finishSenetShirt,finishSenetWorkwear],title:'Work trousers and boots',
  guide:'Compare the painting on the left with the model on the right. Check the pocket depth under the hands, the knees, the fabric gathering at the boot tops and the tread at the floor. Blue marks unfinished hands. Belt and webbing are still to come.'});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 writeFileSync(json,JSON.stringify(senetLowerAudit(donor,page),null,2)+'\n',{flag:'wx'});
}
