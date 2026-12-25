import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSenet} from './senet-measure.mjs';
import {senetStance} from './senet-stance.mjs';
import {roundedSenet,senetStandingErrors} from './senet-stance-audit.mjs';
import {senetTailoring} from './senet-tailoring.mjs';
import {finishSenetShirt} from './senet-twill.mjs';
import {fittingSheet} from './senet-shirt-audit.mjs';
import {senetHarness} from './senet-harness.mjs';
import {finishSenetHarness} from './senet-leather.mjs';
import {gearViews,measureHarness} from './senet-registration.mjs';
import {senetLegwear} from './senet-trousers.mjs';
import {finishSenetWorkwear} from './senet-drill.mjs';

export function senetHarnessAudit(donor,path){
 const data=prepareSenet(donor);
 const skin=roundedSenet(senetStance(data,JSON.parse(readFileSync(join(donor,'weights.game_engine.json'))).weights)[0]);
 const parts=senetHarness().map(roundedSenet);
 const model=[skin,...senetTailoring().map(roundedSenet),...senetLegwear().map(roundedSenet),...parts];
 const compare=data.views;
 const before=measureHarness(parts,compare);
 data.views=gearViews(compare);
 const after=measureHarness(parts,data.views);
 const report=fittingSheet({data,parts,model,path,compare,diagnostics:true,crop:[.155,.49],range:[1350,990],sources:['body','rear','face'],
  finishes:[finishSenetShirt,finishSenetWorkwear,finishSenetHarness],title:'Shoulder harness and field notebook',
  guide:'The painting is on the left. Check the shoulder straps, rear crossing, buckles and the notebook at her left hip. Use Enlarge for the small fittings. Blue shows the underlying mannequin. Select Previous cameras to compare all four angled views with the shirt study’s settings. Look at the buckles and the outer edge of each sleeve. The model stays fixed.'});
 const old=senetStandingErrors(data,skin,compare).turns;
 const current=senetStandingErrors(data,skin,data.views).turns;
 for(const [id,result] of Object.entries(report.results)){
  result.stance=current[id];
  if(after[id])result.hardware=after[id];
  if(result.before){
   result.before.stance=old[id];
   result.before.hardware=before[id];
  }
 }
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,json,page]=process.argv.slice(2);
 if(!json||existsSync(json)||page&&existsSync(page))throw Error('Expected DONOR NEW_REPORT [NEW_HTML]');
 writeFileSync(json,JSON.stringify(senetHarnessAudit(donor,page),null,2)+'\n',{flag:'wx'});
}
