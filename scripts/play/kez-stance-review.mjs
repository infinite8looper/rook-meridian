import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {trimPanel} from './cast-pattern.mjs';
import {kezArt} from './kez-measure.mjs';
import {roundPart} from './kez-skin.mjs';
import {prepareKezStance} from './kez-stance.mjs';
import {auditStance,head04} from './kez-stance-audit.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';
export {engineering} from './cast-stance-review.mjs';

const kezFootnote='Both rear views keep the painted crown and floor. The projected knees and wrists sit low. Inspect foot direction and spacing before changing camera height.';
export function exportStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh 05 folder and report');
 const fit=prepareKezStance(donor);
 const {model,proof}=head04(fit,portrait);
 const report=auditStance(fit,proof);
 function lower({areas,vertices,triangles,kind}){
  const torso=[],hands=[];
  for(const t of triangles){
   const isHand=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875);
   (isHand?hands:torso).push(t);
  }
  return [torso,hands].map(faces=>roundPart(trimPanel({vertices,triangles:faces,kind},(_,y)=>1464-y)));
 }
 return writeStance({fit,model,report,art:kezArt,site,file,lower,clothing:'jacket',footnote:kezFootnote});
}

export function serveStance(site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/kez-stance-05.json',import.meta.url)));
 return stanceServer(site,proof);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,site,out,file]=process.argv.slice(2);
 if(arg==='serve'){
  const server=serveStance(site);
  server.listen(9119,'127.0.0.1',()=>console.log('Kez 05',server.address()));
 }else if(file)console.log(exportStance(arg,site,out,file).page);
 else throw Error('Expected DONOR KEZ_04 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
