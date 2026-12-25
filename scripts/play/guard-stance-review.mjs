import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {stanceServer,writeStance} from './cast-stance-review.mjs';
import {checkFingerChains} from './cast-finger-check.mjs';
import {prepareGuard,guardArt} from './guard-measure.mjs';
import {guardSkin,guardNeck} from './guard-skin.mjs';
import {guardStance,guardCrown} from './guard-stance.mjs';

const snapshot=name=>JSON.parse(readFileSync(join(guardArt,'../guard-'+name+'.json')));
const mm=x=>+x.toFixed(3);
const rounded=mesh=>({...mesh,vertices:mesh.vertices.map(p=>p.map(mm))});
const stamp=mesh=>digest(JSON.stringify([mesh.vertices,mesh.triangles]));
const standing=views=>Object.fromEntries(Object.entries(views).filter(([id])=>!id.startsWith('face-')));
export function prepareGuardStance(donor){
 const source=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(source)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Check guard anatomy source');
 const data=prepareGuard(donor),body=guardSkin(data)[0],original=structuredClone(standing(data.views));
 const baseJoints=structuredClone(data.joints);
 for(const [id,chain] of Object.entries(body.digits)){
  const [side,digit]=id.split('-'),offset=['thumb','index','middle','ring','pinky'].indexOf(digit)*4;
  chain.forEach((p,i)=>baseJoints[side+'-hand-'+(offset+i+1)].rest=p);
 }
 const marks=stanceMarks(data.detections);
 // Only the outside of the far hand shows behind the cargo pocket.
 // Its finger identities are unreliable. Retain its wrist and the raw
 // detections, exclude all twenty far-side digit picks in every mode.
 for(let k=1;k<=20;k++)delete marks['rear-2']['right-hand-'+k];
 const skin=guardStance(data,JSON.parse(source).weights,body,marks);
 const fixed=stamp(rounded(guardNeck(body)));
 const retained=[];
 for(const [i,p] of body.vertices.entries())if(p[1]>=1515||p[1]>=1460&&Math.abs(p[0])<=55){
  if(skin.vertices[i].some((v,k)=>v!==p[k]))throw Error('Guard portrait changed');
  retained.push([i,...p.map(mm)]);
 }
 const lock={vertices:retained.length,hash:digest(JSON.stringify(retained))};
 return {data,lock,fixed,skin:rounded(skin),baseline:rounded(body),baseJoints,joints:data.joints,
  views:standing(data.views),original,marks};
}

export function guardHead(fit,portrait){
 const html=readFileSync(join(portrait,'index.html'),'utf8'),{page}=snapshot('portrait-03');
 if(digest(html)!==page)throw Error('Expected guard 03');
 const {model:parts}=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 if(stamp(parts[0])!==fit.fixed)throw Error('Unexpected Guard head cut');
 const model=parts.slice(1).map(m=>m.kind==='eye'?m:{...m,kind:m.layer==='base'?'body':'hair'});
 let crownMm=0;
 for(const m of model)for(const p of m.vertices)crownMm=Math.max(crownMm,p[1]);
 if(crownMm!==guardCrown)throw Error('Crown differs from calibration');
 return {model,proof:{page,portraitCut:fit.fixed,crownMm,nominalMm:fit.data.meta.height,
  vertices:parts[0].vertices.length,triangles:parts[0].triangles.length,lock:fit.lock}};
}

function lower({vertices,triangles,areas}){
 const groups=[[],[],[]];
 for(const t of triangles){
  const id=t.every(i=>vertices[i][1]>=1460)?2:+t.every(i=>vertices[i][1]<918&&areas[i].endsWith('arm'));
  groups[id].push(t);
 }
 return groups.map(triangles=>({kind:'body',vertices,triangles}));
}
function rearCheck(v,skin){
 const right=v.name==='rear-1',paintedBottom=right?794:797;
 let y=0;
 for(const [i,p] of skin.vertices.entries())
  if(skin.areas[i]===(right?'rarm':'larm')&&p[1]<918)y=Math.max(y,project(v,p)[1]);
 return {paintedBottom,projectedBottom:mm(y),bottomError:mm(y-paintedBottom)};
}
export function guardPose(skin,joints){
 const result={};
 for(const [key,j]of Object.entries(joints)){
  if(!/^(left|right)-(shoulder|elbow|wrist|hip|knee|ankle)$/.test(key))continue;
  const [x,y,z]=j.rest??j.xyz,hits=[];
  for(const t of skin.triangles){
   const a=skin.vertices[t[0]],b=skin.vertices[t[1]],c=skin.vertices[t[2]];
   if(y<Math.min(a[1],b[1],c[1])||y>Math.max(a[1],b[1],c[1]))continue;
   const u=b[0]-a[0],v=b[1]-a[1],r=c[0]-a[0],s=c[1]-a[1],det=u*s-v*r;
   if(Math.abs(det)<1e-10)continue;
   const p=((x-a[0])*s-(y-a[1])*r)/det,q=((y-a[1])*u-(x-a[0])*v)/det;
   if(p>=0&&q>=0&&p+q<=1)hits.push(a[2]+p*(b[2]-a[2])+q*(c[2]-a[2]));
  }
  hits.sort((a,b)=>a-b);
  const cuts=hits.filter((d,i)=>!i||d-hits[i-1]>1e-7),gap=Math.min(...cuts.map(t=>Math.abs(z-t)));
  const inside=cuts.length%2===0&&cuts.filter(d=>d<z).length%2===1&&gap>1e-7;
  result[key]={inside,gap:cuts.length?mm(gap):null};
 }
 return result;
}
export function auditGuardStance(fit,proof){
 const report=auditBody(fit,proof,{actor:'Guard',revision:4,cut:1515,rearCheck});
 report.hands={initial:checkFingerChains(fit.baseline,fit.baseJoints),current:checkFingerChains(fit.skin,fit.joints)};
 report.pose=guardPose(fit.skin,fit.joints);
 report.feet={};
 for(const side of ['l','r']){
  const foot=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===side+'leg'&&p[1]<121);
  const low=points=>mm(Math.min(...points.map(p=>p[1])));
  report.feet[side]={heelMm:low(foot.filter(p=>p[2]<0)),ballMm:low(foot.filter(p=>p[2]>60)),floorMm:low(foot)};
 }
 for(const [id,v]of Object.entries(fit.views)){
  const row=report.views[id];
  row.iris=[468,473].map(i=>project(v,fit.joints['face-'+i].pupil).map(mm));
  row.crownY=mm(project(v,[0,proof.crownMm,0])[1]);
  row.floorY=mm(project(v,[0,0,0])[1]);
 }
 return report;
}
export function exportGuardStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Choose a fresh standing folder and report');
 const fit=prepareGuardStance(donor),{model,proof}=guardHead(fit,portrait);
 const report=auditGuardStance(fit,proof);
 if(report.surface.current.crossings)throw Error('Overlapping Guard body triangles');
 if(Object.values(report.pose).some(p=>!p.inside))throw Error('Check Guard joints '+JSON.stringify(report.pose));
 for(const hand of Object.values(report.hands.current)){
  if(!hand.wrist.inside||Object.values(hand.fingers).some(d=>d.outside))throw Error('Joint outside Guard skin');
 }
 const footnote='Inspect hand clearance at the cargo pockets and room for the soles. The right fingertips in rear-2 are obscured, so their detections are excluded.';
 writeStance({fit,model,report,site,file,art:guardArt,lower,clothing:'uniform',footnote});
 return report;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2){
  const server=stanceServer(args[1],snapshot('stance-04'));
  server.listen(9193,'127.0.0.1',()=>console.log(server.address()));
 }else if(args.length===4)console.log(exportGuardStance(...args).page);
 else throw Error('Expected DONOR GUARD_03 NEW_SITE NEW_REPORT or serve SITE');
}
