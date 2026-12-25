// Development plates before adding webbing or replacing the blue
// construction material on the hands. One optical frame per painting.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSenet,senetArt} from './senet-measure.mjs';
import {senetStance} from './senet-stance.mjs';
import {roundedSenet} from './senet-stance-audit.mjs';
import {senetTailoring} from './senet-tailoring.mjs';
import {finishSenetShirt} from './senet-twill.mjs';

import {readShirtArt,garmentSheet} from './cast-garment-sheet.mjs';
export {shirtEdges} from './cast-garment-sheet.mjs';
export const shirtMaterials=names=>readShirtArt(senetArt,names);
export const fittingSheet=options=>garmentSheet({...options,folder:senetArt,actor:'Mara Senet'});

export function senetShirtAudit(donor,path){
 const data=prepareSenet(donor);
 const skin=roundedSenet(senetStance(data,JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights)[0]);
 // Remove unfinished legs before the depth pass so the far hand is
 // visible through the gap under the side vent.
 skin.triangles=skin.triangles.filter(t=>t.some(i=>skin.vertices[i][1]>=950||skin.areas[i].endsWith('arm')));
 const parts=senetTailoring().map(roundedSenet);
 return fittingSheet({data,parts,model:[skin,...parts],path,crop:[.15,.585],range:[1350,911],
  finishes:[finishSenetShirt],title:'Shirt'});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 writeFileSync(json,JSON.stringify(senetShirtAudit(donor,page),null,2)+'\n',{flag:'wx'});
}
