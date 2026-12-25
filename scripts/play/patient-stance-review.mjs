import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {trimPanel} from './cast-pattern.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';
import {patientArt} from './patient-measure.mjs';
import {rounded} from './patient-skin.mjs';
import {preparePatientStance} from './patient-stance.mjs';
import {patientHead,auditStance} from './patient-stance-audit.mjs';

function blueParts({vertices,triangles,areas,kind}){
 const body=[],hands=[];
 for(const t of triangles){
  if(t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<882))hands.push(t);
  else body.push(t);
 }
 return [body,hands].map(faces=>rounded(trimPanel({vertices,triangles:faces,kind},(_,y)=>1460-y)));
}
const footnote='Bare feet leave room above the floor for soles. The rear paintings spread the boots farther apart and turn the head closer to profile. The patient keeps one stance in all eight views.';
export function exportPatientStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh patient folder and report');
 const fit=preparePatientStance(donor);
 const {model,proof}=patientHead(fit,portrait);
 const report=auditStance(fit,proof);
 return writeStance({fit,model,report,art:patientArt,site,file,lower:blueParts,clothing:'jacket',footnote});
}
export function servePatientStance(site){
 return stanceServer(site,JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-stance-04.json',import.meta.url))));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=servePatientStance(b);
  server.listen(9139,'127.0.0.1',()=>console.log('Patient 04',server.address()));
 }else if(d)console.log(exportPatientStance(a,b,c,d).page);
 else throw Error('Expected DONOR PATIENT_03 NEW_SITE NEW_REPORT or serve SITE');
}
