// Native render comparison. Read the frozen study and the exact gallery page
// that preceded it. Do not regenerate either mesh or change a review log.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {audit,statistics} from './cast-audit.mjs';
import {castFinish} from './cast-material.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {standingResiduals} from './rook-skeleton.mjs';
import {marrFinish,marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample} from './marr-material.mjs';
import {serveLayers} from './serve-layers.mjs';
import {marrFinish04} from './marr-groom.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {strandAxes,strandLight,curlPigment,marrFinish07} from './marr-locks.mjs';
import {marrDigitFrames,marrFinish06} from './marr-hands.mjs';
import {neckMaps,marrFinish05} from './marr-collar.mjs';
import {marrComparison,collarCrops} from './marr-comparison.mjs';

function exposure(meshes,surface,xyz,depth){
 // Bare hands and forearms are intentional. A central exposed pixel
 // below the collar or an uncovered leg indicates a coverage failure.
 let core=0,legs=0,throughApron=0;
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const x=Math.abs(xyz[3*i]),y=xyz[3*i+1],m=meshes[surface[i]];
  if(m.kind==='skin'){
   if(y<665)legs++;
   else if(y<1350&&(x<174||y>1110))core++;
  }
  if(m.kind==='trouser'&&y>510&&y<905)throughApron++;
 }
 return {core,legs,throughApron};
}

export function marrBoundary(view,meshes,surface,depth,trace){
 const hair=marrPolygon(marrHairlines()[Number(view.name.at(-1))-1]);
 const body=marrPolygon(trace);
 let common=0,union=0,skinShared=0,skinUnion=0;
 const cols=[];
 for(let x=0;x<512;x++){
  let ref,render,runA=0,runB=0;
  for(let y=0;y<345;y++){
   const i=y*512+x,a=body[i]&&hair[i],b=depth[i]&&meshes[surface[i]].kind==='hair';
   const skinA=body[i]&&!a,skinB=depth[i]&&!b&&(meshes[surface[i]].layer==='base'||meshes[surface[i]].layer==='hair');
   if(a||b)union++;
   if(a&&b)common++;
   if(skinA||skinB)skinUnion++;
   if(skinA&&skinB)skinShared++;
   // The inner edge separates coils from forehead, skin or nape.
   // Require at least three pixels of skin and two preceding hair samples.
   runA=skinA?runA+1:0;runB=skinB?runB+1:0;
   if(y<45)continue;
   if(runA===3&&hair[i-3*512]&&hair[i-4*512]&&body[i-4*512])ref??=y-2;
   if(runB===3&&depth[i-3*512]&&depth[i-4*512]&&
    meshes[surface[i-3*512]].kind==='hair'&&meshes[surface[i-4*512]].kind==='hair')render??=y-2;
  }
  if(ref!=null)cols.push(render==null?null:Math.abs(render-ref));
 }
 const hits=cols.filter(Number.isFinite);
 return {scalpIoU:common/union,exposedFaceIoU:skinShared/skinUnion,sourceColumns:cols.length,
  pairedColumns:hits.length,meanEdgePx:hits.length?hits.reduce((a,b)=>a+b,0)/hits.length:null};
}

// Fixed windows include errors on the whole union of the two outlines.
// Charge a full channel range for uncovered art or excess geometry.
export function necklineError(v,sheet,frame,mask,x,y,w,h){
 let missing=0,extra=0,shared=0,delta=0;
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
  const k=j*v.width+i,d=4*k;
  if(!mask[k]){if(frame[d+3])extra++;continue}
  if(!frame[d+3]){missing++;continue}
  const f=4*((v.cell[1]+j)*sheet.w+v.cell[0]+i);
  for(let c=0;c<3;c++)delta+=Math.abs(frame[d+c]-sheet.pixels[f+c]);
  shared++;
 }
 const union=shared+missing+extra;
 return {shared,missing,extra,sharedRGB:shared?delta/(shared*3):null,
  unionRGB:union?(delta/3+255*(missing+extra))/union:null};
}

// Native sheet pixels. Report the position in the painting separately
// from the shape after removing a single four-knuckle translation.
export function handError(view,digits,side,points){
 const errors=['thumb','index','middle','ring','pinky'].flatMap((name,i)=>
  digits[side+'-'+name].map((p,k)=>{
   const q=points[1+i*4+k];
   if(!q)return null;
   const [x,y]=project(view,p);
   return [x-q[0],y-q[1]];
  }));
 const roots=[4,8,12,16].map(k=>errors[k]).filter(Boolean);
 const valid=errors.filter(Boolean);
 if(!valid.length)return null;
 const mean=(x,y)=>valid.reduce((n,[u,v])=>n+Math.hypot(u-x,v-y),0)/valid.length;
 const centre=i=>roots.reduce((n,q)=>n+q[i],0)/4;
 return {count:valid.length,meanPx:mean(0,0),centredPx:roots.length===4?mean(centre(0),centre(1)):null};
}

export function auditMarr(site,baseline,task,check=false){
 const html=readFileSync(join(site,'index.html'),'utf8');
 const revision=html.match(/Olin Marr · Neutral study (0[34567])/)[1];
 const groom=revision!=='03',locks=revision==='07',hands=locks||revision==='06',collar=hands||revision==='05',prior=locks?'06':hands?'05':collar?'04':'03';
 const finish=locks?marrFinish07:hands?marrFinish06:collar?marrFinish05:groom?marrFinish04:marrFinish;
 const priorFinish=locks?marrFinish06:hands?marrFinish05:collar?marrFinish04:groom?marrFinish:castFinish;
 for(const fn of [marrHairlines,marrPolygon,marrPad,marrAtlas,marrSample,marrFinish,...(groom?[marrFinish04,resolveCoverage]:[]),...(collar?[marrFinish05,neckMaps]:[]),...(hands?[marrDigitFrames,marrFinish06]:[]),
  ...(locks?[strandAxes,strandLight,curlPigment,finish]:[])])
  if(!html.includes(fn.toString()))throw Error('Mismatched renderer helper '+fn.name);
 const {model,views,detections,joints}=JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);
 const checkPath=join(site,'check.html');
 if(check&&existsSync(checkPath))throw Error('Comparison already exists');
 const archive=groom?JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/marr-'+prior+'-audit.json',import.meta.url))):JSON.parse(readFileSync(new URL('../../docs/art-reference/hearth/neutral-cast-02.json',import.meta.url))).marr;
 const before={},reference={},after={},visible={},coverage={},poses={},frames={};
 const original=audit(baseline,priorFinish,undefined,(id,pixels)=>before[id]=pixels);
 if(original.page!==archive.page)throw Error(groom?'Expected Marr '+prior+' for comparison':'Expected the original gallery 02 Marr');
 const previous=groom&&(check||hands)?JSON.parse(readFileSync(join(baseline,'index.html'),'utf8')
  .match(/const \{model,views,detections,joints\}=(.+);\n/)[1]):null;
 const cameras=record=>JSON.stringify(record,(key,value)=>key==='collar'?undefined:value);
 if(previous&&cameras(previous.views)!==cameras(views))throw Error('Cameras changed since Marr '+prior);
 const sheets={};
 for(const id of ['face','body','rear']){
  const pixels=execFileSync('ffmpeg',['-v','error','-i',join(site,id+'.png'),'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:1e7});
  const w=Math.max(...Object.values(views).filter(v=>v.name.startsWith(id)).map(v=>v.cell[0]+v.width));
  sheets[id]={w,pixels};
 }
 let palette;
 const report=audit(site,finish,(v,show,colors,meshes,pixels,surface,xyz,depth,w,h)=>{
  palette=colors;
  const id=v.name,d=detections[id];
  if(id.startsWith('face')){
   visible[id]=marrBoundary(v,meshes,surface,depth,d.contours.at(-1));
  }else{
   const equipped=exposure(meshes,surface,xyz,depth);
   const rows=standingResiduals(v,d.body,joints,project);
   poses[id]={count:rows.length,meanPx:rows.reduce((n,r)=>n+r.error,0)/rows.length,
    worst:rows[0],hands:Object.fromEntries(['left','right'].map(k=>[k,d.hands[k]?.filter(Boolean).length||0]))};
   shadeConstruction(meshes.filter(m=>m.layer!=='band'),show,colors,w,h,v.sin,v.cos,
    (m,p,s,x,z)=>{coverage[id]={equipped,withoutEquipment:exposure(m,s,x,z)}});
  }
 },(id,pixels,d)=>{
  after[id]=pixels;
  const v=views[id],sheet=sheets[id.split('-')[0]];
  reference[id]=statistics(before[id],sheet,v,d.contours);
  if(['face-1','face-2','face-6'].includes(id))frames[id]={rgba:Buffer.from(pixels).toString('base64'),source:d.face};
 });
 for(const [id,hash] of Object.entries(report.sources))
  if(hash!==archive.sources[id])throw Error('Different reference '+id);
 report.study=serveLayers(site).study;
 report.baseline={page:original.page,study:serveLayers(baseline).study,sameMasks:reference};
 Object.assign(report,{visible,coverage,poses});
 if(collar){
  report.neckline={};
  for(const [label,n,x,y,w,h] of collarCrops){
   const id='face-'+n,v=views[id],mask=marrPolygon(detections[id].contours.at(-1));
   report.neckline[id]={label,rect:[x,y,w,h],
    prior:necklineError(v,sheets.face,before[id],mask,x,y,w,h),
    current:necklineError(v,sheets.face,after[id],mask,x,y,w,h)};
  }
 }
 if(hands){
  report.fingers={};
  for(const id of Object.keys(poses)){
   const v=views[id],both=detections[id].hands;
   report.fingers[id]=Object.fromEntries(['right','left'].map(side=>{
    const points=both[side];
    const error=m=>handError(v,m[0].digits,side,points);
    return [side,points?.length?{prior:error(previous.model),current:error(model)}:null];
   }));
  }
 }
 if(task){
  // This detector wrapper consumes only RGBA, observed points and the
  // pinned generic MediaPipe task. No other actor data enters the audit.
  const detector=fileURLToPath(new URL('audit-kade-face.py',import.meta.url));
  report.landmarks=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[detector,task],
   {input:JSON.stringify(frames),encoding:'utf8',timeout:90000}));
 }
 if(check)marrComparison(checkPath,{views,model,palette,sheets,before,after,report,finish,previous,revision});
 return report;
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const [site,baseline,report,task,flag]=process.argv.slice(2);
 if(!report||!task||flag&&flag!=='--compare')throw Error('Expected SITE PREVIOUS_MARR NEW_REPORT LANDMARKER.task [--compare]');
 if(existsSync(report))throw Error('Choose a new report path');
 writeFileSync(report,JSON.stringify(auditMarr(site,baseline,task,flag==='--compare'),null,2)+'\n',{flag:'wx'});
}
