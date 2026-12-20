import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {mairArt,prepareMair} from './mair-measure.mjs';
import {mairSkin} from './mair-skin.mjs';
import {mairFingerCheck} from './mair-finger-check.mjs';
import {mairStance} from './mair-stance.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {neckCut} from './cast-portrait.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {stanceServer,writeStance} from './cast-stance-review.mjs';

const archive=name=>JSON.parse(readFileSync(join(mairArt,'../mair-'+name+'.json')));
const cut=1460;
const round=x=>+x.toFixed(3);
const rounded=m=>({...m,vertices:m.vertices.map(p=>p.map(round))});
const shape=m=>digest(JSON.stringify([m.vertices,m.triangles]));
const standing=v=>Object.fromEntries(Object.entries(v).filter(([id])=>!id.startsWith('face-')));

export function prepareMairStance(donor){
 const file=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(file)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Unexpected Mair donor weights');
 const data=prepareMair(donor),start=mairSkin(data)[0];
 const original=structuredClone(standing(data.views)),baseJoints=structuredClone(data.joints);
 for(const [id,chain] of Object.entries(start.digits)){
  const [side,name]=id.split('-'),index=['thumb','index','middle','ring','pinky'].indexOf(name);
  for(const [i,p] of chain.entries())baseJoints[side+'-hand-'+(index*4+i+1)].rest=p;
 }
 const skin=rounded(mairStance(data,JSON.parse(file).weights,start)),baseline=rounded(start);
 const fixed=shape(rounded(neckCut(start,cut)));
 if(fixed!==shape(rounded(neckCut(skin,cut))))throw Error('Changed Mair portrait');
 return {data,skin,baseline,fixed,original,baseJoints,joints:data.joints,
  views:standing(data.views),marks:stanceMarks(data.detections)};
}

export function mairHead(fit,site){
 const html=readFileSync(join(site,'index.html'),'utf8'),{page}=archive('portrait-03');
 if(digest(html)!==page)throw Error('Expected the archived Mair Bell portrait');
 const {model:[head,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 if(shape(head)!==fit.fixed)throw Error('Head cut does not match Mair 03');
 const model=[{...head,kind:'body'},...details.map(m=>m.kind==='eye'?m:{...m,kind:m.layer==='hair'?'hair':'body'})];
 let crownMm=0;
 for(const m of model)for(const p of m.vertices)crownMm=Math.max(crownMm,p[1]);
 return {model,proof:{page,cutMm:cut,portraitCut:fit.fixed,crownMm,nominalMm:fit.data.meta.height,
  vertices:head.vertices.length,triangles:head.triangles.length}};
}

function lower({vertices,areas,triangles}){
 const groups=[[],[]];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=cut))continue;
  groups[+t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<910)].push(t);
 }
 return groups.map(triangles=>({kind:'body',vertices,triangles}));
}

function handBottom(v,skin){
 const right=v.name==='rear-1',paintedBottom=right?810:812;
 let y=0;
 for(const [i,p] of skin.vertices.entries())
  if(skin.areas[i]===(right?'rarm':'larm')&&p[1]<910)y=Math.max(y,project(v,p)[1]);
 return {paintedBottom,projectedBottom:round(y),bottomError:round(y-paintedBottom)};
}

export function auditMairStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Mair Bell',revision:4,cut,rearCheck:handBottom});
 report.hands={initial:mairFingerCheck(fit.baseline,fit.baseJoints),current:mairFingerCheck(fit.skin,fit.joints)};
 report.feet={};
 for(const s of ['l','r']){
  const foot=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===s+'leg'&&p[1]<120);
  const bottom=ps=>round(Math.min(...ps.map(p=>p[1])));
  report.feet[s]={heelMm:bottom(foot.filter(p=>p[2]<0)),ballMm:bottom(foot.filter(p=>p[2]>60)),floorMm:bottom(foot)};
 }
 for(const [id,v] of Object.entries(fit.views)){
  const row=report.views[id];
  row.iris=[468,473].map(i=>project(v,fit.joints['face-'+i].visible).map(round));
  row.floorY=round(project(v,[0,0,0])[1]);
  row.crownY=round(project(v,[0,proof.crownMm,0])[1]);
 }
 return report;
}

export function exportMairStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh standing folder and report');
 const fit=prepareMairStance(donor),{model,proof}=mairHead(fit,portrait);
 const report=auditMairStance(fit,proof);
 if(report.surface.current.crossings)throw Error('Overlapping Mair body triangles');
 for(const hand of Object.values(report.hands.current)){
  if(!hand.wrist.inside||Object.values(hand.fingers).some(d=>d.outside))throw Error('Finger or wrist outside Mair hand');
 }
 const footnote='The apron flares well outside the hips. Check the narrower wrists below the cuffs. Both rear paintings turn the head separately and shorten the visible hands.';
 return writeStance({fit,model,report,site,file,art:mairArt,lower,clothing:'ribbed coat and leather apron',footnote});
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2){
  const server=stanceServer(args[1],archive('stance-04'));
  server.listen(9155,'127.0.0.1',()=>console.log(server.address()));
 }else if(args.length===4)console.log(exportMairStance(...args).page);
 else throw Error('Expected DONOR MAIR_03 NEW_SITE NEW_REPORT or serve SITE');
}
