import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import {checkCastHead} from './cast-head-audit.mjs';
import {preparePatient,galleryPatient,calibration} from './patient-measure.mjs';
import {patientSkin} from './patient-skin.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';

export function formAudit(data,old){
 const current=patientSkin(data);
 const anterior=current.slice(1).map(m=>m.vertices[0]);
 const round=p=>p.map(v=>+v.toFixed(3));
 const projected=Object.fromEntries(Object.entries(data.views).filter(([id])=>id!=='face-4')
  .map(([id,v])=>[id,anterior.map(p=>round(project(v,p)))]));
 return {...calibration(data,old),revision:3,eyePoles:anterior,projected,
  geometry:digest(JSON.stringify(current)),
  before:checkCastHead(old.model.slice(0,3),old.views,old.detections),
  after:checkCastHead(current,data.views,data.detections)};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [donor,gallery,file]=process.argv.slice(2);
 if(!file)throw Error('Expected DONOR BASELINE NEW_REPORT');
 const report=formAudit(preparePatient(donor),galleryPatient(gallery));
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
