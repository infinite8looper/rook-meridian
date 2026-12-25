import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {neckCut} from './cast-portrait.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {auditBody} from './cast-stance-audit.mjs';
import {writeStance,stanceServer} from './cast-stance-review.mjs';
import {project} from './reference-tailor.mjs';
import {vanArt} from './van-esch-measure.mjs';
import {prepareVanStance} from './van-esch-stance.mjs';

const archive=key=>JSON.parse(readFileSync(join(vanArt,'../van-esch-'+key+'.json')));
const cut=1475;
const mm=x=>+x.toFixed(3);
const key=part=>digest(JSON.stringify([part.vertices,part.triangles]));

export function vanHead(fit,portrait){
 const html=readFileSync(join(portrait,'index.html'),'utf8');
 const {page}=archive('portrait-03');
 if(digest(html)!==page)throw Error('Expected Van Esch portrait 03');
 const {model:[head,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const frozen=neckCut(head,cut),geometry=key(frozen);
 for(const skin of [fit.baseline,fit.skin]){
  if(key(neckCut(skin,cut))!==geometry)throw Error('Portrait surface changed');
 }
 // Keep the ocular and mouth inserts and every fibre. The separate
 // upper scarf folds belong to the later clothing study.
 const model=[{...frozen,kind:'body'}];
 for(const m of details){
  if(m.layer==='scarf')continue;
  model.push({...m,kind:m.layer==='hair'?'hair':m.kind==='mouth'?'body':m.kind});
 }
 let crownMm=0;
 for(const m of model)for(const [,y] of m.vertices)crownMm=Math.max(crownMm,y);
 const proof={page,geometry,cutMm:cut,vertices:frozen.vertices.length,triangles:frozen.triangles.length,
  fibres:model.filter(m=>m.fibre).length,crownMm,nominalMm:fit.data.meta.height};
 return {proof,model};
}

function lower({vertices,triangles,areas}){
 const body=[],hands=[];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=cut))continue;
  const hand=t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<899);
  (hand?hands:body).push(t);
 }
 return [body,hands].map(triangles=>({vertices,triangles,kind:'body'}));
}

function rearCheck(v,skin){
 const right=v.name==='rear-1',paintedBottom=right?826:830;
 const side=right?'rarm':'larm';
 let bottom=-Infinity;
 for(const [i,p] of skin.vertices.entries())if(skin.areas[i]===side&&p[1]<850)
  bottom=Math.max(bottom,project(v,p)[1]);
 return {paintedBottom,projectedBottom:mm(bottom),bottomError:mm(bottom-paintedBottom)};
}

// A signed x discrepancy in the near heel has different implications
// from a far toe extending into the space between splayed boots.
function legCheck(v,contours,skin){
 const spans=Array.from({length:v.height},(_,i)=>intervals(contours,i+.5));
 const record={};
 for(const side of ['r','l']){
  let lo=Infinity,hi=-Infinity;
  const spill={heel:0,toe:0,ankle:0,calf:0};
  for(const [i,p] of skin.vertices.entries()){
   if(skin.areas[i]!==side+'leg'||p[1]>=540)continue;
   const [x,y]=project(v,p),line=spans[Math.floor(y)];
   if(!line?.length)throw Error('Missing leg contour in '+v.name);
   const part=p[1]<126?(p[2]<0?'heel':'toe'):p[1]<290?'ankle':'calf';
   const distance=Math.min(...line.map(([a,b])=>Math.max(0,a-x,x-b)));
   spill[part]=Math.max(spill[part],mm(distance));
   if(part==='heel'){lo=Math.min(lo,x);hi=Math.max(hi,x)}
  }
  record[side]={heelX:[mm(lo),mm(hi)],maxOutsideX:spill};
 }
 return record;
}

export function auditVanStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Van Esch',revision:4,cut,rearCheck});
 report.feet={};
 for(const side of ['l','r']){
  const foot=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===side+'leg'&&p[1]<120);
  const low=points=>mm(Math.min(...points.map(p=>p[1])));
  report.feet[side]={floorMm:low(foot),heelMm:low(foot.filter(p=>p[2]<0)),ballMm:low(foot.filter(p=>p[2]>90))};
 }
 report.surface.current.geometry=key(fit.skin);
 for(const [id,v] of Object.entries(fit.views)){
  const row=report.views[id];
  row.crownY=mm(project(v,[0,proof.crownMm,0])[1]);
  row.floorY=mm(project(v,[0,0,0])[1]);
  row.iris=[468,473].map(k=>project(v,fit.joints['face-'+k].surface).map(mm));
  row.legs=legCheck(v,fit.data.detections[id].contours,fit.skin);
 }
 return report;
}

export function exportVanStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh folder and report');
 const fit=prepareVanStance(donor),{proof,model}=vanHead(fit,portrait);
 const report=auditVanStance(fit,proof);
 const footnote='The soles reserve about 36 mm for tread and lining. Check the far toes in the rear views. Boot angles and head turns vary between paintings.';
 return writeStance({fit,model,report,art:vanArt,site,file,lower,clothing:'field coat',footnote});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [arg,portrait,out,file]=process.argv.slice(2);
 if(arg==='serve')stanceServer(portrait,archive('stance-04')).listen(9156,'127.0.0.1',()=>console.log('Van Esch 04 on 9156'));
 else if(file)console.log(exportVanStance(arg,portrait,out,file).page);
 else throw Error('Expected DONOR PORTRAIT_03 NEW_FOLDER NEW_REPORT or serve FOLDER');
}
