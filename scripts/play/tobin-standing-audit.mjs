import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {serveLayers} from './serve-layers.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {paint} from './cast-portrait-audit.mjs';
import {comparison} from './tobin-standing-page.mjs';
import {png} from './cast-png.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {prior} from './tobin-standing.mjs';
import {standingHelpers,tobinDisplay,finishTobinStanding} from './tobin-standing-finish.mjs';

export function readTobin09(site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 for(const part of [shadeConstruction,...standingHelpers,finishTobinStanding]){
  if(!page.includes(String(part)))throw Error('Changed renderer '+(part.name??'materials'));
 }
 for(const [key,hash] of Object.entries(prior.fixed.art)){
  if(digest(readFileSync(join(site,key+'.png')))!==hash)throw Error('Wrong reference '+key);
 }
 const data=JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const colors=JSON.parse(page.match(/const colors=(\{.*\});\nconst display/)[1]);
 return {...data,colors,page:digest(page)};
}

export function shots(site,{model,views,colors}){
 const display=tobinDisplay(model),sheets=readShirtArt(site,['face','body','rear']);
 // Compile the same helper list from local modules only. The export
 // supplies data, never executable code, to this offline check.
 const finish=Function("'use strict';\n"+[...standingHelpers,finishTobinStanding].join('\n')+'\nreturn finishTobinStanding;')();
 return (v,{x=0,y=0,w=v.width,h=v.height,scale=1,ss=2,enabled=()=>true,on=true}={})=>{
  const W=w*scale,H=h*scale,n=scale*ss;
  const show=p=>{
   const [u,t]=project(v,p);
   return [(u-x)*n,(t-y)*n,p[0]*v.sin+p[2]*v.cos];
  };
  const meshes=display(enabled,show,W*ss,H*ss);
  const stats={blue:0,hand:0,throat:0,collar:0,nails:new Set()};
  const high=shadeConstruction(meshes,show,colors,W*ss,H*ss,v.sin,v.cos,(...args)=>
   finish(...args,sheets,views,on,v.sin,v.cos,n*v.scale,model[0],stats));
  const pixels=resolveCoverage(high,W,H,ss);
  const image=png(pixels,W,H);
  stats.nails=[...stats.nails].sort();
  for(const name of ['blue','hand','throat','collar'])stats[name]/=ss*ss;
  return {pixels,image,stats};
 };
}


const round=x=>+x.toFixed(4);
function compare(v,d,joints,art,pixels){
 const {width:w,height:h}=v;
 let shared=0,missing=0,extra=0,rgb=0,border=0;
 for(let y=0;y<h;y++){
  const spans=intervals(d.contours,y+.5);
  for(let x=0;x<w;x++){
   const i=4*(y*w+x),hit=pixels[i+3]>=128;
   if(hit&&(!x||!y||x===w-1||y===h-1))border++;
   const inArt=spans.some(([l,r])=>l<=x+.5&&x+.5<r);
   if(!inArt){if(hit)extra++;continue}
   if(!hit){missing++;continue}
   shared++;
   for(let k=0;k<3;k++)rgb+=Math.abs(pixels[i+k]-art[i+k]);
  }
 }
 if(!shared)throw Error('Empty '+v.name);
 const rows=d.body?standingResiduals(v,d.body,joints,project):[];
 return {camera:v.camera,overlap:round(shared/(shared+missing+extra)),rgb:round(rgb/(3*shared)),border,
  ...(rows.length?{meanJoint:round(rows.reduce((s,r)=>s+r.error,0)/rows.length),largest:rows[0].name,
   maxJoint:round(rows[0].error)}:{})};
}
export function yawView(yaw){
 const a=yaw*Math.PI/180;
 return {width:360,height:888,center:180,level:870,scale:.475,
  rollSin:0,rollCos:1,sin:Math.sin(a),cos:Math.cos(a)};
}
const details=[
 ['face-1','gaze'],['face-2','jaw'],['face-3','ear'],['face-5','ear'],
 ['face-1','collar'],['face-4','collar'],['face-6','collar'],
 ['body-1','torso'],['body-4','hips'],['body-1','right'],['body-3','right'],['body-5','left'],
 ['rear-1','right'],['rear-2','left'],['body-1','feet'],['body-4','feet']
];
export function detailFrame(v,focus,joints){
 const hand=['left','right'].includes(focus),foot=focus==='feet';
 const pivot=hand?joints[focus+'-hand-9'].rest:foot?[0,100,42]:
  focus==='torso'?[0,1200,0]:focus==='hips'?[0,966,0]:v[focus];
 const [u,t]=project(v,pivot);
 const [w,h,scale]=hand?v.width===543?[136,182,3]:[68,92,6]:
  foot?[193,93,3]:focus==='collar'?[330,153,2]:focus==='ear'?[151,176,3]:
  focus==='torso'?[184,136,4]:focus==='hips'?[158,186,4]:[221,117,3];
 const x=Math.max(0,Math.min(v.width-w,Math.round(u-w/2)));
 const y=Math.max(0,Math.min(v.height-h,Math.round(t-h/2)));
 return {x,y,w,h,scale};
}

export function audit(site,file){
 const page=join(site,'check.html');
 if(existsSync(file)||existsSync(page))throw Error('Choose a fresh study and report');
 const data=readTobin09(site),{views,model,detections,joints}=data;
 const {server,study}=serveLayers(site);
 server.close();
 const draw=shots(site,data),sheets=readShirtArt(site,['face','body','rear']);
 const report={actor:'Tobin',revision:9,study,page:data.page,prior:prior.page,
  geometry:digest(JSON.stringify(model)),parts:model.length,triangles:model.reduce((a,m)=>a+m.triangles.length,0),
  body:model[0].triangles.length,views:{},details:{},turns:[]};
 const frames=[],crops=[],angles=[];
 for(const [id,v] of Object.entries(views)){
  const {width:w,height:h}=v;
  const art=paint(sheets[id.split('-')[0]],v,[0,0,w,h]);
  const {stats,image,pixels}=draw(v);
  const entry=report.views[id]={...compare(v,detections[id],joints,art,pixels),...stats};
  const frame={id,reference:png(art,w,h),image,focus:'full'};
  if(v.previous){
   const original={...v,...v.previous},previous=draw(original);
   entry.previous={...compare(original,detections[id],joints,art,previous.pixels),...previous.stats};
   frame.previous=previous.image;
  }
  frames.push(frame);
 }
 for(const [id,focus] of details){
  const v=views[id],crop=detailFrame(v,focus,joints),{x,y,w,h}=crop;
  const art=paint(sheets[id.split('-')[0]],v,[x,y,w,h]);
  const {stats,image}=draw(v,crop);
  report.details[id+'-'+focus]={...crop,...stats};
  crops.push({id,focus,reference:png(art,w,h),image});
 }
 for(let yaw=0;yaw<360;yaw+=15){
  const v=yawView(yaw),{image,pixels,stats}=draw(v);
  let border=0;
  for(let i=0;i<v.width*v.height;i++){
   const x=i%v.width,y=Math.floor(i/v.width);
   if((!x||!y||x===v.width-1||y===v.height-1)&&pixels[4*i+3])border++;
  }
  report.turns.push({yaw,...stats,border});
  angles.push({yaw,image});
 }
 const check=comparison(frames,crops,angles);
 report.comparison=digest(check);
 writeFileSync(page,check,{flag:'wx'});
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==4)throw Error('Expected STUDY NEW_REPORT');
 console.log(audit(...process.argv.slice(2)).study);
}
