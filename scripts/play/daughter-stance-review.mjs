import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {daughterArt} from './daughter-measure.mjs';
import {prepareDaughterStance} from './daughter-stance.mjs';
import {daughterStanceAudit} from './daughter-stance-audit.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';

// Three draw groups share a single continuous indexed surface. The
// renderer treats the first as a solid blue silhouette. Only the hands
// and face receive relief, still using the engineering palette.
export function sections({areas,vertices,triangles}){
 const parts=[[],[],[]];
 for(const t of triangles){
  const hand=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<868);
  const head=t.every(i=>vertices[i][1]>=1360);
  parts[hand?1:head?2:0].push(t);
 }
 return parts.map(triangles=>({kind:'body',vertices,triangles}));
}
export function exportDaughterStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a new 04 folder and report');
 const fit=prepareDaughterStance(donor,portrait);
 const model=fit.portrait.details.map(m=>['mouth','brow'].includes(m.kind)?{...m,kind:'hair'}:m);
 const report=daughterStanceAudit(fit);
 const {mesh,frame,surface}=report;
 if(!mesh.componentsComplete||mesh.loops||mesh.pinches||mesh.euler!==2||surface.current.crossings)
  throw Error('Check continuity and crossings before exporting the blue form');
 if(frame.soles.right.mm<=0||frame.soles.left.mm<=0)throw Error('No room for tread');
 const footnote='The feet sit inside the brown boot outlines. The soles reserve depth for the tread. The rear paintings turn the head farther than the torso. The study keeps the head square to the shoulders.';
 return writeStance({fit,model,report,art:daughterArt,site,file,lower:sections,clothing:'raincoat',footnote});
}

export function serveDaughterStance(site){
 const proof=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/daughter-stance-04.json',import.meta.url)));
 return stanceServer(site,proof);
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,site,file]=process.argv.slice(2);
 if(arg==='serve')serveDaughterStance(portrait).listen(9138,'127.0.0.1',()=>console.log('Daughter 04 at http://127.0.0.1:9138/'));
 else if(file)console.log(exportDaughterStance(arg,portrait,site,file).page);
 else throw Error('Expected DONOR DAUGHTER_03 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
