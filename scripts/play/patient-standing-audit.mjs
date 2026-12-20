import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {serveLayers} from './serve-layers.mjs';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {png} from './cast-png.mjs';
import {rounded} from './patient-skin.mjs';
import {garmentTopology,garmentContacts,garmentClearance} from './patient-shirt-audit.mjs';
import {handBox} from './patient-hand-render.mjs';
import {previous} from './patient-standing.mjs';
import {readStanding,standingRenderer,patientAngle} from './patient-standing-render.mjs';
import {patientPairs} from './patient-standing-page.mjs';

const hash=x=>digest(JSON.stringify(x)),surface=m=>hash([m.vertices,m.triangles]);
const round=x=>+x.toFixed(4);

export function verifyPatient(model){
 const body=model[0],stand=model.filter(m=>m.stand);
 const upper=model.filter(m=>!m.stand&&['coat','shirt'].includes(m.layer));
 const head=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-stance-04.json',import.meta.url))).head;
 const frozen={body:surface(body),cut:surface(rounded(trimPanel(body,(_,y)=>y-head.cutMm))),
  eyes:hash(model.slice(1,3)),hair:hash(model.filter(m=>m.layer==='hair')),upper:hash(upper),
  lower:hash(model.filter(m=>['trousers','boots'].includes(m.layer))),nails:hash(model.filter(m=>m.layer==='nails'))};
 const expected={body:previous.base.geometry,cut:head.cut,eyes:head.eyes,hair:head.hair,
  upper:previous.base.upper,lower:previous.base.lower,nails:previous.checks.geometry};
 for(const key of Object.keys(frozen))if(frozen[key]!==expected[key])throw Error('Patient changed '+key);
 const panels=Object.fromEntries(stand.map(m=>[m.name,garmentTopology(m)]));
 const own=garmentContacts(body,stand),all=garmentContacts(body,[...stand,...upper]);
 const clothing=Object.fromEntries(Object.entries(all.clothPairs).filter(([key])=>stand.some(m=>key.includes(m.name))));
 const prior=JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/patient-shirt-05.json',import.meta.url))).contacts.counts;
 if(own.counts.self||all.counts.body||all.counts.fastening!==prior.fastening||
  upper.filter(m=>m.layer==='shirt').some(m=>Object.keys(clothing).some(key=>key.includes(m.name))))
  throw Error('Check collar clearance');
 const clearance=garmentClearance(body,stand).neckAndShoulders;
 return {frozen,collar:{mesh:hash(stand),panels,strict:own.counts,clothing,clearance}};
}

function measure(camera,mark,joints,art,pixels){
 const {width:w,height:h}=camera;
 let intersection=0,union=0,sum=0,border=0;
 for(let y=0;y<h;y++){
  const spans=intervals(mark.contours,y+.5);
  for(let x=0;x<w;x++){
   const i=4*(y*w+x),inside=spans.some(([l,r])=>l<=x+.5&&x+.5<r),visible=pixels[i+3]>=128;
   if(visible&&(!x||!y||x===w-1||y===h-1))border++;
   if(inside||visible)union++;
   if(!inside||!visible)continue;
   intersection++;
   for(let c=0;c<3;c++)sum+=Math.abs(pixels[i+c]-art[i+c]);
  }
 }
 if(!intersection)throw Error('Empty frame '+camera.name);
 const marks=mark.body?standingResiduals(camera,mark.body,joints,project):[];
 const metrics={camera:camera.camera,overlap:round(intersection/union),rgb:round(sum/(3*intersection)),border};
 if(marks.length)Object.assign(metrics,{meanJoint:round(marks.reduce((s,r)=>s+r.error,0)/marks.length),
  largest:marks[0].name,maxJoint:round(marks[0].error)});
 return metrics;
}

const details=[
 ['face-1','gaze'],['face-2','jaw'],['face-3','ear'],['face-5','ear'],
 ['face-1','collar'],['face-2','collar'],['face-6','collar'],['face-4','collar'],
 ['body-1','right'],['body-1','left'],['body-2','right'],['body-6','left'],
 ['body-3','right'],['body-5','left'],['body-4','right'],['body-4','left'],
 ['rear-1','right'],['rear-2','left'],['body-1','torso'],['body-4','hips'],
 ['body-1','feet'],['body-3','feet'],['body-4','feet'],['rear-2','feet']
];
function detailFrame(data,id,focus){
 const v=data.views[id];
 if(focus==='left'||focus==='right'){
  const [x,y,w,h]=handBox(data,id,focus);
  return {x,y,w,h,scale:id.startsWith('rear')?3:5};
 }
 const settings={feet:[[0,100,38],480,236],hips:[[0,780,0],519,434],torso:[[0,1163,4],495,585],
  ear:[v.ear,100,116],gaze:[v.gaze,137,65],jaw:[v.jaw,152,93],collar:[v.collar,248,93]};
 const [pivot,width,height]=settings[focus];
 const [u,t]=project(v,pivot),w=Math.min(v.width,Math.round(width*v.scale)),h=Math.min(v.height,Math.round(height*v.scale));
 const x=Math.max(0,Math.min(v.width-w,Math.round(u-w/2)));
 const y=Math.max(0,Math.min(v.height-h,Math.round(t-h/2)));
 return {x,y,w,h,scale:Math.max(2,Math.round(595/w))};
}

export function standingAudit(site,path){
 const page=join(site,'check.html');
 if(existsSync(page)||existsSync(path))throw Error('Choose a fresh study and report');
 const data=readStanding(site),{model,views,detections,joints}=data;
 const {study,server}=serveLayers(site);
 server.close();
 const report={actor:'patient',revision:8,study,page:data.page,prior:previous.page,
  geometry:hash(model),parts:model.length,triangles:model.reduce((n,m)=>n+m.triangles.length,0),
  body:model[0].triangles.length,handFaces:model[0].handFaces.length,...verifyPatient(model),views:{},details:{},turns:[]};
 const draw=standingRenderer(site,data),sheets=readShirtArt(site,['face','body','rear']);
 const frames=[],crops=[],turns=[];
 for(const [id,v] of Object.entries(views)){
  const {width:w,height:h}=v;
  const art=paint(sheets[id.split('-')[0]],v,[0,0,w,h]);
  const {image,pixels,stats}=draw(v);
  const entry=report.views[id]={...measure(v,detections[id],joints,art,pixels),...stats};
  const pair={id,focus:'full',title:'full',frame:image,art:png(art,w,h)};
  if(v.previous){
   const camera={...v,...v.previous},early=draw(camera);
   entry.previous={...measure(camera,detections[id],joints,art,early.pixels),blue:early.stats.blue};
   pair.old=early.image;
  }
  frames.push(pair);
 }
 for(const [id,focus] of details){
  const crop=detailFrame(data,id,focus),{x,y,w,h}=crop,v=views[id];
  const art=paint(sheets[id.split('-')[0]],v,[x,y,w,h]);
  const {image,stats}=draw(v,crop);
  report.details[id+'-'+focus]={...crop,...stats};
  crops.push({id,focus,title:['left','right'].includes(focus)?focus+' hand':focus,art:png(art,w,h),frame:image});
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const v=patientAngle(yaw),{image,pixels,stats}=draw(v);
  let border=0;
  for(let i=0;i<v.width*v.height;i++){
   const x=i%v.width,y=Math.floor(i/v.width);
   if((!x||!y||x===v.width-1||y===v.height-1)&&pixels[4*i+3])border++;
  }
  report.turns.push({yaw,...stats,border});
  turns.push({yaw,frame:image});
 }
 const html=patientPairs(frames,crops,turns);
 report.comparison=digest(html);
 writeFileSync(page,html,{flag:'wx'});
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected PATIENT_08 NEW_REPORT');
 console.log(standingAudit(...process.argv.slice(2)).study);
}
