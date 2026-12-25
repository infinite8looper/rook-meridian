// Build only Kade. The older cast gallery and its pins remain immutable.
import {execFileSync} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {exportStudy} from './review-cast.mjs';
import {buildKade} from './kade-pattern.mjs';
import {registerKade} from './kade-registration.mjs';
import {skinFit,shoulderFit,mouthFit,earFit,earColour,napeFit} from './kade-edges.mjs';
import {kadeLandmarks} from './kade-portrait.mjs';
import {jawHeight} from './kade-jaw.mjs';
import {jawFit,profileSeal} from './kade-jaw-audit.mjs';
import {kadeAtlas} from './kade-atlas.mjs';
import {kadeFinish} from './kade-material.mjs';
import {audit} from './cast-audit.mjs';
import {portraitDepth} from './portrait-depth.mjs';
import {handClearance} from './kade-clearance.mjs';
import {intervals} from './cast-wardrobe.mjs';

import {shadeConstruction} from './tailor-render.mjs';

const [command,site,path,task]=process.argv.slice(2);
if(!site||!path||!['build','audit'].includes(command))
 throw Error('Expected build NEW_FOLDER MPFB_DIR or audit FOLDER NEW_REPORT.json');
if(command==='build'){
 const art=fileURLToPath(new URL('../../docs/art-reference/hearth/kade-01/',import.meta.url));
 const data=prepareCast(art,path);
 const model=registerKade(data,buildKade(data));
 data.views['face-6'].fitNote='This angle informed the hairline, camera and manual checks. The automatic body and outfit fit excludes it.';
 for(const k of [1,2,3,5,6]){
  const view=data.views['face-'+k];
  view.ear=[1.687+(view.sin<0?-66:66),1592,-3];
  view.jaw=[1.687,1542,67];
 }
 exportStudy(art,site,data,model,kadeFinish,'Kade · personal fitting 19',[kadeAtlas,kadeLandmarks,jawHeight]);
 console.log('Kade',model.length,'parts',Object.keys(data.views).length,'views');
}else{
 // Recheck depth after removing the harness. A pauldron can hide an
 // exposed shoulder. Sample the actual first visible triangle per pixel.
 const exposure={},frames={},edges={},gear={},lips={},views={};
 let checkMouth,clearance;
 const standing={},inseams={},ears={},studBacks={},neckline={};
 const jaw={},profiles={},earRegions={};
 const report=audit(site,kadeFinish,(view,show,colors,model,...buffers)=>{
  if(view.name.startsWith('face-')){
   const [,ids,xyz,depth,w,h]=buffers;
   const ear=earFit(view.name,model,ids,depth,w,h);
   if(ear)ears[view.name]=ear;
   if(view.name==='face-4'){
    for(const side of ['Left','Right']){
     const parts=model.map(m=>m.name===side+' stud back'||m.name===side+' clutch');
     studBacks[side]=ids.reduce((n,id,j)=>n+(depth[j]&&parts[id]?1:0),0);
    }
   }
   const nape=napeFit(view.name,model,ids,depth,w,h);
   if(nape)neckline[view.name]=nape;
   const profile=profileSeal(view,show,colors,model,shadeConstruction);
   if(profile)profiles[view.name]=profile;
   const fit=skinFit(view.name,model,ids,depth,w,h);
   if(fit){
    views[view.name]=view;
    edges[view.name]=fit;
    checkMouth=marks=>mouthFit(marks,model,ids,depth,xyz,w,h);
   }
   const shoulder=shoulderFit(view.name,model,ids,depth,w,h);
   if(shoulder)gear[view.name]=shoulder;
   return;
  }
  if(/^body-[1246]$/.test(view.name))standing[view.name]=view;
  clearance??=handClearance(model);
  function count(meshes,pixels,ids,xyz,depth){
   let covered=0,visible=0;
   for(let i=0;i<depth.length;i++){
    if(!depth[i]||meshes[ids[i]].kind!=='body'&&meshes[ids[i]].finish!=='liner')continue;
    const x=Math.abs(xyz[i*3]),y=xyz[i*3+1];
    if((x<94&&y>1430)||(x>162&&y>690&&y<903))visible++;
    else covered++;
   }
   if(!visible)throw Error('No head or hand pixels in '+view.name);
   return covered;
  }
  const dressed=count(model,...buffers);
  let unequipped;
  shadeConstruction(model.filter(m=>m.layer!=='band'),show,colors,view.width,view.height,
   view.sin,view.cos,(...args)=>{unequipped=count(...args)});
  exposure[view.name]={dressed,unequipped};
 },(name,pixels,detection,view,reference)=>{
  const folds=earColour(view,pixels,reference);
  if(folds)earRegions[name]=folds;
  const fit=jawFit(name,pixels);
  if(fit)jaw[name]=fit;
  if(standing[name]){
   // First row with daylight between the legs in the calibrated
   // standing crops. Use the same central strip on both silhouettes.
   const {width,center}=standing[name];
   let source,render;
   for(let y=326;y<=484;y++){
    const spans=intervals(detection.contours,y+.5);
    for(let x=Math.round(center)-43;x<Math.round(center)+43;x++){
     if(!spans.some(([l,r])=>l<=x+.5&&x+.5<r))source??=y;
     if(!pixels[4*(width*y+x)+3])render??=y;
    }
   }
   if(!source||!render)throw Error('Missing leg opening in '+name);
   inseams[name]={source,render,deltaPx:render-source};
  }
  if(checkMouth){
   lips[name]=checkMouth(detection.face);
   checkMouth=null;
  }
  if(task&&['face-1','face-2','face-6'].includes(name))
   frames[name]={rgba:Buffer.from(pixels).toString('base64'),source:detection.face};
 });
 if(task){
  const script=fileURLToPath(new URL('./audit-kade-face.py',import.meta.url));
  report.landmarkAudit=JSON.parse(execFileSync(process.env.ROOK_PYTHON||'python3',[script,task],
   {input:JSON.stringify(frames),encoding:'utf8'}));
  report.portraitDepth=portraitDepth(views,frames,report.landmarkAudit);
 }
 report.lips=lips;
 report.visibleSkin=edges;
 report.shoulders=gear;
 report.exposure=exposure;
 report.handClearance=clearance;
 report.ears=ears;
 report.earColour=earRegions;
 report.studBackPixels=studBacks;
 report.neckline=neckline;
 report.jaw=jaw;
 report.profileSeal=profiles;
 report.inseams=inseams;
 report.silhouetteTarget=.99;
 report.underTarget=Object.keys(report.results).filter(k=>report.results[k].iou<report.silhouetteTarget);
 writeFileSync(path,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 if(Object.keys(profiles).length!==2||Object.values(profiles).some(r=>r.open))throw Error('Inspect profile seal in '+path);
 if(Object.values(clearance).some(c=>c.inside))throw Error('Inspect pocket clearance in '+path);
 if(!studBacks.Left||!studBacks.Right)throw Error('Check rear of earrings in '+path);
 const studs=Object.values(ears).flatMap(view=>Object.values(view));
 if(studs.length!==6||studs.some(s=>!s.studPixels||!s.earPixels))throw Error('Check visible ears in '+path);
 if(Object.keys(lips).length!==3||Object.values(lips).some(r=>r.open))throw Error('Inspect lip coverage in '+path);
 if(Object.keys(exposure).length!==8||Object.values(exposure).some(e=>e.dressed||e.unequipped))
  throw Error('Check coverage in '+path);
 for(const [key,r] of Object.entries(report.results))
  console.log(key,'silhouette',r.iou.toFixed(3),'RGB error',r.meanAbsoluteRGB.toFixed(2));
}
