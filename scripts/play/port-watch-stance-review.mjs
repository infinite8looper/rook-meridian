import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {auditBody,stanceMarks} from './cast-stance-audit.mjs';
import {stanceServer,writeStance} from './cast-stance-review.mjs';
import {checkFingerChains} from './cast-finger-check.mjs';
import {prepareWatch,watchArt} from './port-watch-measure.mjs';
import {watchSkin,watchCut} from './port-watch-skin.mjs';
import {watchStance} from './port-watch-stance.mjs';

const snapshot=name=>JSON.parse(readFileSync(join(watchArt,'../port-watch-'+name+'.json')));
const mm=x=>+x.toFixed(3);
const rounded=mesh=>({...mesh,vertices:mesh.vertices.map(p=>p.map(mm))});
const stamp=mesh=>digest(JSON.stringify([mesh.vertices,mesh.triangles]));
const standing=views=>Object.fromEntries(Object.entries(views).filter(([id])=>!id.startsWith('face-')));
export function prepareWatchStance(donor){
 const source=readFileSync(join(donor,'weights.game_engine.json'));
 if(digest(source)!=='9f4a773e74ce5ba08415b4f30070338e9f75bae5971b5075b10cd6b9caa58473')
  throw Error('Check anatomy source');
 const data=prepareWatch(donor),body=watchSkin(data)[0],original=structuredClone(standing(data.views));
 const baseJoints=structuredClone(data.joints);
 for(const [id,chain] of Object.entries(body.digits)){
  const [side,digit]=id.split('-'),offset=['thumb','index','middle','ring','pinky'].indexOf(digit)*4;
  chain.forEach((p,i)=>baseJoints[side+'-hand-'+(offset+i+1)].rest=p);
 }
 const skin=watchStance(data,JSON.parse(source).weights,body);
 const fixed=stamp(rounded(watchCut(body)));
 if(stamp(rounded(watchCut(skin)))!==fixed)throw Error('Portrait changed');
 return {data,fixed,skin:rounded(skin),baseline:rounded(body),baseJoints,joints:data.joints,views:standing(data.views),
  original,marks:stanceMarks(data.detections)};
}

function rearCheck(v,skin){
 const side=v.name==='rear-1'?'rarm':'larm';
 const rows=skin.vertices.filter((p,i)=>skin.areas[i]===side&&p[1]<890).map(p=>project(v,p)[1]);
 const bottom=Math.max(...rows);
 return {paintedBottom:813,projectedBottom:mm(bottom),bottomError:mm(bottom-813)};
}
function lower({vertices,triangles,areas}){
 const groups=[[],[]];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=1496))continue;
  groups[+t.every(i=>vertices[i][1]<916&&areas[i].endsWith('arm'))].push(t);
 }
 return groups.map(triangles=>({kind:'body',vertices,triangles}));
}
export function exportWatchStance(donor,portrait,site,file){
 if(existsSync(site)||existsSync(file))throw Error('Use a fresh output and record');
 const page=readFileSync(join(portrait,'index.html'),'utf8'),id=digest(page);
 if(id!==snapshot('portrait-03').page)throw Error('Expected port watch 03');
 const fit=prepareWatchStance(donor);
 const {model:parts}=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 if(fit.fixed!==stamp(parts[0]))throw Error('03 head cut changed');
 const model=parts.map(m=>m.kind==='eye'?m:{...m,kind:m.layer==='base'?'body':'hair'});
 const head={page:id,portraitCut:fit.fixed,nominalMm:1800,crownMm:0};
 for(const m of parts)for(const p of m.vertices)head.crownMm=Math.max(head.crownMm,p[1]);
 const report=auditBody(fit,head,{actor:'Port watch',revision:4,cut:1496,rearCheck});
 report.hands={initial:checkFingerChains(fit.baseline,fit.baseJoints),current:checkFingerChains(fit.skin,fit.joints)};
 report.feet={};
 for(const s of ['l','r']){
  const sole=fit.skin.vertices.filter((p,i)=>fit.skin.areas[i]===s+'leg'&&p[1]<132);
  const low=points=>mm(Math.min(...points.map(p=>p[1])));
  report.feet[s]={heelMm:low(sole.filter(p=>p[2]<0)),ballMm:low(sole.filter(p=>p[2]>65)),floorMm:low(sole)};
 }
 if(report.surface.current.crossings)throw Error('Check body intersections');
 for(const hand of Object.values(report.hands.current)){
  if(!hand.wrist.inside||Object.values(hand.fingers).some(f=>f.outside))throw Error('Check finger chains');
 }
 for(const [id,v] of Object.entries(fit.views)){
  report.views[id].floorY=mm(project(v,[0,0,0])[1]);
  report.views[id].crownY=mm(project(v,[0,head.crownMm,0])[1]);
 }
 return writeStance({fit,model,report,art:watchArt,site,file,lower,clothing:'navy armour and service boots',
  footnote:'The helmet is fixed to the same neutral head in each turn. Shoulder and hip straps project beyond the body. The rear paintings show a different foot spacing.'});
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const args=process.argv.slice(2);
 if(args[0]==='serve'&&args.length===2)stanceServer(args[1],snapshot('stance-04')).listen(9207,'127.0.0.1',()=>console.log('Port watch 04 online'));
 else if(args.length===4)console.log(exportWatchStance(...args).page);
 else throw Error('Expected DONOR PORTRAIT NEW_SITE NEW_REPORT or serve SITE');
}
