import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {exportStudy} from './review-cast.mjs';
import {portraitViews,portraitControls} from './cast-portrait.mjs';
import {preparePatient,patientArt} from './patient-measure.mjs';
import {patientPortrait} from './patient-skin.mjs';
import {patientHair} from './patient-hair.mjs';
import {patientColors,patientHelpers,patientFinish} from './patient-material.mjs';

export function exportPatient(donor,out){
 if(!out||existsSync(out))throw Error('Choose a new patient study directory');
 const data=preparePatient(donor);
 const portrait=patientPortrait(data);
 const model=portrait.concat(patientHair(portrait[0]));
 portraitViews(data);
 exportStudy(patientArt,out,data,model,patientFinish,'Patient · Portrait 03',patientHelpers);
 portraitControls(out,patientColors,patientFinish,{center:202});
 const path=join(out,'index.html');
 const html=readFileSync(path,'utf8')
  .replace("ends:'Loose locks'","ends:'Beard & moustache'")
  .replace("hair:'Curls & strands'","hair:'Waves & wisps'")
  .replace("if(query.has('hair'))el('hair').checked=true;sync();","el('fine').checked=!query.has('fast');sync();")
  .replace('Clothing and equipment are in progress.','The beard, brows and scalp have separate switches.');
 if(!html.includes("ends:'Beard")||!html.includes('data-flags="10"')||
  !html.includes("'skin','fine'];")||!html.includes("!query.has('fast')"))throw Error('Portrait controls changed');
 writeFileSync(path,html);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected DONOR NEW_STUDY');
 exportPatient(...process.argv.slice(2));
}
