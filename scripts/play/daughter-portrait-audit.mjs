import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {dependencies} from './daughter-portrait.mjs';
import {daughterFinish} from './daughter-pigment.mjs';

export function auditDaughter(site,baseline,save=false){
 const report=portraitAudit(site,baseline,save,{
  actor:'daughter',title:'Arrivals daughter',finish:daughterFinish,helpers:dependencies,
  details:[
   ['Eyes and brows',1,'gaze',174,138,193,112],['Jaw and mouth',1,'jaw',183,236,178,146],
   ['Right helix and lobe',3,'ear',181,167,153,148],['Left helix and lobe',5,'ear',192,157,151,149],
   ['Right eyelids',3,'gaze',328,142,101,96],['Left eyelids',5,'gaze',100,133,103,97],
   ['Diagonal part',1,'full',167,12,210,147],['Curls at nape',4,'full',98,201,321,182]
  ]
 });
 if(save)report.comparison=digest(readFileSync(resolve(site,'check.html')));
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,out]=process.argv.slice(2);
 if(!out||existsSync(out))throw Error('Expected STUDY BASELINE NEW_REPORT');
 writeFileSync(out,JSON.stringify(auditDaughter(site,baseline,true),null,2)+'\n',{flag:'wx'});
}
