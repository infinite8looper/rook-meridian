import {readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareTobin,tobinArt} from './tobin-measure.mjs';
import {tobinSkin} from './tobin-skin.mjs';
import {tobinStance} from './tobin-stance.mjs';
import {neckCut} from './cast-portrait.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';

const archive=key=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/tobin-'+key+'.json',import.meta.url)));
const round=m=>({...m,vertices:m.vertices.map(p=>p.map(x=>+x.toFixed(3)))});
const turns=views=>Object.fromEntries(Object.entries(views).filter(([k])=>!k.startsWith('face-')));
export function prepareTobinStance(donor){
 const data=prepareTobin(donor);
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected donor weights');
 const original=structuredClone(turns(data.views)),baseJoints=structuredClone(data.joints);
 const baseline=round(tobinSkin(data)[0]);
 for(const [id,chain] of Object.entries(baseline.digits)){
  const [side,name]=id.split('-'),index=['thumb','index','middle','ring','pinky'].indexOf(name);
  for(const [i,p] of chain.entries())baseJoints[side+'-hand-'+(index*4+i+1)].rest=p;
 }
 const skin=round(tobinStance(data,JSON.parse(weights).weights)[0]);
 return {original,baseJoints,baseline,skin,joints:data.joints,views:turns(data.views),data,
  marks:stanceMarks(data.detections)};
}

// The portrait crop contains part of the sloping shoulder. Above the
// clavicles reuse every rounded point and face, including the two ears.
// Keep the central neck between 1445 and 1480 fixed as well.
export function head03(fit,site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const {page}=archive('portrait-03');
 if(digest(html)!==page)throw Error('Expected the frozen Tobin 03 study');
 const {model:[portrait,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const key=m=>digest(JSON.stringify([m.vertices,m.triangles]));
 if(key(portrait)!==key(neckCut(fit.baseline,1445)))throw Error('Unexpected 03 shoulder cut');
 const head=neckCut(portrait,1480);
 const geometry=key(head);
 if(key(neckCut(fit.skin,1480))!==geometry)throw Error('Tobin head changed');
 let shoulders=0;
 for(const [i,p] of fit.baseline.vertices.entries()){
  if(p[1]<1445||p.every((x,c)=>fit.skin.vertices[i][c]===x))continue;
  if(p[1]>=1480||Math.abs(p[0])<=65)throw Error('Tobin neck changed');
  shoulders++;
 }
 const model=[{...head,kind:'body'},...details.map(m=>m.layer==='hair'?{...m,kind:'hair'}:m)];
 return {model,proof:{page,geometry,cutMm:1480,shoulders,triangles:head.triangles.length}};
}

function lower({areas,vertices,triangles}){
 const torso=[],hands=[];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=1480))continue;
  const hand=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875);
  (hand?hands:torso).push(t);
 }
 return [torso,hands].map(faces=>({vertices,triangles:faces,kind:'body'}));
}

// Hand-painted lower edge of the nearest fingers in each rear cell.
// The detector provides no marks on the occluded far hands.
function rearCheck(v,skin){
 const side=v.name==='rear-1'?'rarm':'larm';
 const paintedBottom=806;
 let bottom=-Infinity;
 for(const [i,p] of skin.vertices.entries()){
  if(skin.areas[i]===side&&p[1]<850)bottom=Math.max(bottom,project(v,p)[1]);
 }
 return {paintedBottom,projectedBottom:+bottom.toFixed(3),bottomError:+(bottom-paintedBottom).toFixed(3)};
}

export function exportTobinStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh 04 folder and report');
 const fit=prepareTobinStance(donor);
 const {model,proof}=head03(fit,portrait);
 const report=auditBody(fit,proof,{actor:'Tobin',revision:4,cut:1480,rearCheck});
 const footnote='The rear cameras bring the eyes closer to the painted eye line. Compare sole clearance with Prior cameras. Both rear hands still sit low.';
 return writeStance({fit,model,report,art:tobinArt,site,file,lower,clothing:'shirt',footnote});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,out,file]=process.argv.slice(2);
 if(arg==='serve'){
  const server=stanceServer(portrait,archive('stance-04'));
  server.listen(9118,'127.0.0.1',()=>console.log('Tobin 04',server.address()));
 }else if(file)console.log(exportTobinStance(arg,portrait,out,file).page);
 else throw Error('Expected DONOR TOBIN_03 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
