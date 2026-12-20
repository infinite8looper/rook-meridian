import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {fitterArt,prepareFitter} from './fitter-measure.mjs';
import {fitterSkin,fitterCut as cut} from './fitter-skin.mjs';
import {fitterFingerCheck} from './fitter-finger-check.mjs';
import {fitterStance,fitterCrown} from './fitter-stance.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {neckCut} from './cast-portrait.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {stanceServer,writeStance} from './cast-stance-review.mjs';

const archive=name=>JSON.parse(readFileSync(join(fitterArt,'../fitter-'+name+'.json')));
const tips=[[123,421],[134,424],[142,420],[148,414]];
const round=x=>+x.toFixed(3);
const rounded=m=>({...m,vertices:m.vertices.map(p=>p.map(round))});
const shape=m=>digest(JSON.stringify([m.vertices,m.triangles]));
const standing=v=>Object.fromEntries(Object.entries(v).filter(([id])=>!id.startsWith('face-')));

export function prepareFitterStance(donor){
 const file=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(file)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Unexpected Fitter donor weights');
 const data=prepareFitter(donor),start=fitterSkin(data)[0];
 const original=structuredClone(standing(data.views)),baseJoints=structuredClone(data.joints);
 for(const [id,chain] of Object.entries(start.digits)){
  const [side,name]=id.split('-'),index=['thumb','index','middle','ring','pinky'].indexOf(name);
  for(const [i,p] of chain.entries())baseJoints[side+'-hand-'+(index*4+i+1)].rest=p;
 }
 const marks=stanceMarks(data.detections);
 const skin=rounded(fitterStance(data,JSON.parse(file).weights,start,marks)),baseline=rounded(start);
 const fixed=shape(rounded(neckCut(start,cut)));
 if(fixed!==shape(rounded(neckCut(skin,cut))))throw Error('Changed Fitter portrait');
 // No left hand detection in body-5. Four visible tips, no inferred thumb.
 for(const [i,p] of tips.entries())marks['body-5']['left-hand-'+(8+4*i)]=p;
 return {data,skin,baseline,fixed,original,baseJoints,joints:data.joints,
  views:standing(data.views),marks};
}

export function fitterHead(fit,site){
 const html=readFileSync(join(site,'index.html'),'utf8'),{page}=archive('portrait-03');
 if(digest(html)!==page)throw Error('Expected the archived Motor pool fitter portrait');
 const {model:[head,...details]}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 if(shape(head)!==fit.fixed)throw Error('Head cut does not match Fitter 03');
 const model=[{...head,kind:'body'},...details.map(m=>m.kind==='eye'?m:{...m,kind:m.layer==='hair'?'hair':'body'})];
 let crownMm=0;
 for(const m of model)for(const p of m.vertices)crownMm=Math.max(crownMm,p[1]);
 if(crownMm!==fitterCrown)throw Error('Check Fitter camera scale against crown');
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
 const right=v.name==='rear-1',paintedBottom=right?814:817;
 let y=0;
 for(const [i,p] of skin.vertices.entries())
  if(skin.areas[i]===(right?'rarm':'larm')&&p[1]<910)y=Math.max(y,project(v,p)[1]);
 return {paintedBottom,projectedBottom:round(y),bottomError:round(y-paintedBottom)};
}

export function auditFitterStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Motor pool fitter',revision:4,cut,rearCheck:handBottom});
 report.hands={initial:fitterFingerCheck(fit.baseline,fit.baseJoints),current:fitterFingerCheck(fit.skin,fit.joints)};
 report.manual={'body-5':{hand:'left',indices:[8,12,16,20],tips}};
 report.feet={};
 for(const s of ['l','r']){
  const foot=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===s+'leg'&&p[1]<120);
  const bottom=ps=>round(Math.min(...ps.map(p=>p[1])));
  report.feet[s]={heelMm:bottom(foot.filter(p=>p[2]<0)),ballMm:bottom(foot.filter(p=>p[2]>60)),floorMm:bottom(foot)};
 }
 for(const [id,v] of Object.entries(fit.views)){
  const row=report.views[id];
  row.iris=[468,473].map(i=>project(v,fit.joints['face-'+i].pupil).map(round));
  row.floorY=round(project(v,[0,0,0])[1]);
  row.crownY=round(project(v,[0,proof.crownMm,0])[1]);
 }
 return report;
}

export function exportFitterStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh standing folder and report');
 const fit=prepareFitterStance(donor),{model,proof}=fitterHead(fit,portrait);
 const report=auditFitterStance(fit,proof);
 if(report.surface.current.crossings)throw Error('Overlapping Fitter body triangles');
 for(const hand of Object.values(report.hands.current)){
  if(Object.values(hand.pose).some(j=>!j.inside)||Object.values(hand.fingers).some(d=>d.outside))throw Error('Joint outside Fitter skin');
 }
 const footnote='Check the raised heels and the gap between cloth and laces. The rear paintings turn his head farther than his shoulders.';
 // Supply only a crop centre for the hand missed by the detector.
 // The 01 detections on disk and all four sets of marks stay intact.
 fit.data.detections['body-5'].hands.left=[[133,360]];
 writeStance({fit,model,report,site,file,art:fitterArt,lower,clothing:'coveralls',footnote});
 const path=join(site,'index.html');
 const page=readFileSync(path,'utf8').replace('Gold marks show detections',
  'Gold marks show observations').replace('Detected hands only.',
  'The left profile uses four hand-traced fingertips. Other hand marks come from the detector.');
 if(!page.includes('four hand-traced fingertips'))throw Error('Review template changed');
 report.page=digest(page);
 writeFileSync(path,page);
 writeFileSync(file,JSON.stringify(report,null,2)+'\n');
 return report;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2){
  const server=stanceServer(args[1],archive('stance-04'));
  server.listen(9175,'127.0.0.1',()=>console.log(server.address()));
 }else if(args.length===4)console.log(exportFitterStance(...args).page);
 else throw Error('Expected DONOR FITTER_03 NEW_SITE NEW_REPORT or serve SITE');
}
