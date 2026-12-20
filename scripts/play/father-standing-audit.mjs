import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {serveLayers} from './serve-layers.mjs';
import {neckCut} from './cast-portrait.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {png} from './cast-png.mjs';
import {fatherBoxes} from './father-hands-render.mjs';
import {fatherReport,readStanding,standingRenderer,fatherAngle} from './father-standing-render.mjs';
import {fatherPairs} from './father-standing-page.mjs';

const hash=value=>digest(JSON.stringify(value));
const round=n=>+n.toFixed(4);
const frame=v=>[v.camera[0],+v.center.toFixed(3),+v.scale.toFixed(7),+v.level.toFixed(3)];
const source=(sheets,id)=>sheets[id.split('-')[0]];

// 07 remaps indices separately for the covered body, hands, throat and
// face. Removing draw metadata leaves these four indexed groups intact.
export function verifyFather({model,views},prior){
 const {fingers,digits,...body}=model[0],regions=[body,...model.slice(1,4)];
 const stance=fatherReport('stance-04');
 const head=neckCut(regions[3],stance.head.cutMm);
 const upper=model.filter(m=>m.layer==='shirt'||m.layer==='coat');
 const lower=model.filter(m=>m.layer==='lower');
 const nails=model.filter(m=>m.layer==='nails');
 const details=model.slice(4,model.length-upper.length-lower.length-nails.length);
 const frozen={regions:hash(regions),head:hash([head.vertices,head.triangles]),
  features:hash(details),upper:hash(upper),lower:hash(lower),nails:hash(nails)};
 if(frozen.head!==stance.head.geometry)throw Error('Changed father head');
 for(const k of ['upper','lower','nails'])if(frozen[k]!==prior.base[k])throw Error('Changed father '+k);
 for(const [id,row] of Object.entries(stance.views)){
  const v=views[id];
  if(hash(frame(v))!==hash(row.current)||hash(frame(v.previous))!==hash(row.prior))throw Error('Changed camera '+id);
 }
 const groups=Object.fromEntries(regions.map(m=>[m.kind,m.triangles.length]));
 return {frozen,groups};
}

function measures(v,d,joints,art,shot){
 const {width:w,height:h}=v;
 let shared=0,extra=0,missing=0,error=0;
 for(let y=0;y<h;y++){
  const spans=intervals(d.contours,y+.5);
  for(let x=0;x<w;x++){
   const j=4*(y*w+x),inside=spans.some(([l,r])=>l<=x+.5&&x+.5<r);
   if(shot.pixels[j+3]<128){if(inside)missing++;continue}
   if(!inside){extra++;continue}
   shared++;
   for(let k=0;k<3;k++)error+=Math.abs(art[j+k]-shot.pixels[j+k]);
  }
 }
 if(!shared)throw Error('Empty father frame '+v.name);
 const row={camera:v.camera,overlap:round(shared/(shared+extra+missing)),rgb:round(error/(3*shared)),border:shot.border};
 const marks=d.body?standingResiduals(v,d.body,joints,project):[];
 if(marks.length)Object.assign(row,{meanJoint:round(marks.reduce((s,r)=>s+r.error,0)/marks.length),
  largest:marks[0].name,maxJoint:round(marks[0].error)});
 return row;
}

const crops=[
 ['face-1','gaze'],['face-2','jaw'],['face-3','ear'],['face-5','ear'],
 ['face-1','collar'],['face-2','collar'],['face-4','collar'],['face-6','collar'],
 ['body-1','right'],['body-1','left'],['body-2','right'],['body-6','left'],
 ['body-3','right'],['body-5','left'],['body-4','right'],['body-4','left'],
 ['rear-1','right'],['rear-2','left'],['body-1','torso'],['body-4','hips'],
 ['body-1','feet'],['body-3','feet'],['body-4','feet'],['rear-1','feet']
];

function detailBox(v,id,focus,boxes){
 const hand=boxes.hands[id]?.[focus];
 if(hand||focus==='collar'){
  const [x,y,w,h]=hand||boxes.neck[id];
  return {x,y,w,h,scale:hand?(id.startsWith('rear')?3:5):1};
 }
 const [pivot,width,height]=({
  gaze:[v.gaze,145,68],jaw:[v.jaw,130,100],ear:[v.ear,106,139],
  torso:[[0,1190,17],545,680],hips:[[0,812,-9],550,458],feet:[[0,105,57],530,259]
 })[focus];
 const [u,t]=project(v,pivot),w=Math.min(v.width,Math.round(width*v.scale)),h=Math.min(v.height,Math.round(height*v.scale));
 const start=(a,b,c)=>Math.max(0,Math.min(c-b,Math.round(a-b/2)));
 return {x:start(u,w,v.width),y:start(t,h,v.height),w,h,scale:Math.max(2,Math.round(550/w))};
}

export function standingAudit(site,path){
 const page=join(site,'check.html');
 if(existsSync(page)||existsSync(path))throw Error('Choose a fresh site and report');
 const data=readStanding(site),{model,views,joints,detections}=data;
 const {server,study}=serveLayers(site);
 server.close();
 const sheets=readShirtArt(site,['body','rear','face']),draw=standingRenderer(site,data,sheets);
 const frames=[],details=[],turns=[];
 const report={actor:'father',revision:8,study,page:data.page,geometry:hash(model),parts:model.length,
  triangles:model.reduce((n,m)=>n+m.triangles.length,0),views:{},details:{},turns:[]};
 for(const [id,v] of Object.entries(views)){
  const {width:w,height:h}=v;
  const art=paint(source(sheets,id),v,[0,0,w,h]),now=draw(v);
  const row=report.views[id]={...measures(v,detections[id],joints,art,now),...now.stats};
  const pair={id,focus:'full',art:png(art,w,h),frame:now.image};
  if(v.previous){
   const camera={...v,...v.previous},old=draw(camera);
   row.previous={...measures(camera,detections[id],joints,art,old),blue:old.stats.blue};
   pair.previous=old.image;
  }
  frames.push(pair);
 }
 const boxes=fatherBoxes(views);
 for(const [id,focus] of crops){
  const v=views[id],crop=detailBox(v,id,focus,boxes),{x,y,w,h}=crop;
  const {image,stats}=draw(v,crop);
  const art=png(paint(source(sheets,id),v,[x,y,w,h]),w,h);
  report.details[id+'-'+focus]={...crop,...stats,painting:digest(art)};
  details.push({id,focus,art,frame:image});
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const {image,border,stats}=draw(fatherAngle(yaw));
  report.turns.push({yaw,border,...stats});
  turns.push({yaw,frame:image});
 }
 // Only attach the comparison to the immutable export that was read.
 if(digest(readFileSync(join(site,'index.html')))!==data.page)throw Error('Father viewer changed during review');
 const prior=fatherReport('hands-07');
 Object.assign(report,{prior:prior.page},verifyFather(data,prior));
 const html=fatherPairs(frames,details,turns);
 report.comparison=digest(html);
 writeFileSync(page,html,{flag:'wx'});
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected FATHER_08 NEW_REPORT');
 console.log(standingAudit(...process.argv.slice(2)).study);
}
