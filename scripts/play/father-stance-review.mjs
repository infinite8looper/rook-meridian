import {readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareFather,fatherArt} from './father-measure.mjs';
import {fatherSkin} from './father-skin.mjs';
import {fatherStance} from './father-stance.mjs';
import {neckCut} from './cast-portrait.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';
import {digest} from './reference-set.mjs';

const archive=key=>JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/father-'+key+'.json',import.meta.url)));
const mm=x=>+x.toFixed(3);
const round=m=>({...m,vertices:m.vertices.map(p=>p.map(mm))});
const turns=views=>Object.fromEntries(Object.entries(views).filter(([k])=>!k.startsWith('face-')));
const key=m=>digest(JSON.stringify([m.vertices,m.triangles]));
// Apply the exact portrait operation before the export's millimetre rounding.
// It includes points interpolated on edges crossing the neck plane.
const cut=m=>key(round(trimPanel(m,(x,y)=>y-1465)));

export function prepareFatherStance(donor){
 const weights=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(weights)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')throw Error('Unexpected donor weights');
 const data=prepareFather(donor);
 const original=structuredClone(turns(data.views)),baseJoints=structuredClone(data.joints);
 const start=fatherSkin(data)[0],portraitCut=cut(start);
 for(const [id,chain] of Object.entries(start.digits)){
  const [side,name]=id.split('-'),index=['thumb','index','middle','ring','pinky'].indexOf(name);
  for(const [i,p] of chain.entries())baseJoints[side+'-hand-'+(index*4+i+1)].rest=p;
 }
 const current=fatherStance(data,JSON.parse(weights).weights,start);
 let shoulderPoints=0;
 for(const [i,p] of start.vertices.entries()){
  if(p[1]<1465||p.every((v,k)=>v===current.vertices[i][k]))continue;
  if(p[1]>=1495||Math.abs(p[0])<=68)throw Error('Head or central neck changed');
  shoulderPoints++;
 }
 // The detector assigned the same visible hand to both sides of the profile.
 data.detections['body-3'].hands.left=[];
 return {original,baseJoints,baseline:round(start),skin:round(current),portraitCut,shoulderPoints,
  joints:data.joints,views:turns(data.views),data,marks:stanceMarks(data.detections)};
}

export function fatherHead(fit,site){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const {page}=archive('portrait-03');
 if(digest(html)!==page)throw Error('Expected the frozen father 03 study');
 const {model:[portrait,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const {portraitCut,shoulderPoints}=fit;
 if(key(portrait)!==portraitCut)throw Error('Unrecognized 03 geometry');
 const head=neckCut(fit.skin,1495),geometry=key(head);
 if(key(neckCut(fit.baseline,1495))!==geometry)throw Error('Portrait surface changed');
 const model=[{...head,kind:'body'},...details.map(m=>m.layer==='hair'?{...m,kind:'hair'}:
  m.kind==='mouth'?{...m,kind:'body'}:m)];
 let crownMm=0;
 for(const m of model)for(const p of m.vertices)crownMm=Math.max(crownMm,p[1]);
 return {model,proof:{page,geometry,portraitCut,shoulderPoints,cutMm:1495,crownMm,nominalMm:fit.data.meta.height,triangles:portrait.triangles.length}};
}

function lower({areas,vertices,triangles}){
 const torso=[],hands=[];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=1495))continue;
  const hand=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875);
  (hand?hands:torso).push(t);
 }
 return [torso,hands].map(faces=>({vertices,triangles:faces,kind:'body'}));
}

function rearCheck(v,skin){
 const side=v.name==='rear-1'?'rarm':'larm';
 const paintedBottom=833;
 let bottom=-Infinity;
 for(const [i,p] of skin.vertices.entries()){
  if(skin.areas[i]===side&&p[1]<850)bottom=Math.max(bottom,project(v,p)[1]);
 }
 return {paintedBottom,projectedBottom:mm(bottom),bottomError:mm(bottom-paintedBottom)};
}

export function auditFatherStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Arrivals father',revision:4,cut:1495,rearCheck});
 report.feet={};
 for(const side of ['l','r']){
  const points=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===side+'leg'&&p[1]<120);
  const minY=a=>mm(Math.min(...a.map(p=>p[1])));
  report.feet[side]={floorMm:minY(points),heelMm:minY(points.filter(p=>p[2]<0)),ballMm:minY(points.filter(p=>p[2]>90))};
 }
 for(const [id,v] of Object.entries(fit.views)){
  const out=report.views[id];
  out.crownY=mm(project(v,[0,proof.crownMm,0])[1]);
  out.iris=[468,473].map(k=>project(v,fit.joints['face-'+k].visible).map(mm));
  out.floorY=mm(project(v,[0,0,0])[1]);
 }
 return report;
}

export function exportFatherStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh 04 folder and report');
 const fit=prepareFatherStance(donor);
 const {model,proof}=fatherHead(fit,portrait);
 const report=auditFatherStance(fit,proof);
 const footnote='About 30 mm is reserved for the tread. Compare the heels and near fingers in both rear paintings. The painted heads turn farther than the shoulders.';
 return writeStance({fit,model,report,art:fatherArt,site,file,lower,clothing:'raincoat',footnote});
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,out,file]=process.argv.slice(2);
 if(arg==='serve'){
  const server=stanceServer(portrait,archive('stance-04'));
  server.listen(9137,'127.0.0.1',()=>console.log('Father 04',server.address()));
 }else if(file)console.log(exportFatherStance(arg,portrait,out,file).page);
 else throw Error('Expected DONOR FATHER_03 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
