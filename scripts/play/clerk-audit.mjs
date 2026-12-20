import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {portraitAudit,paint,image} from './cast-portrait-audit.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {digest} from './reference-set.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {castFinish} from './cast-material.mjs';
import {crossings} from './cast-crossings.mjs';
import {png} from './cast-png.mjs';
import {helpers} from './clerk-portrait.mjs';
import {clerkArt,eyeLevel} from './clerk-measure.mjs';
import {clerkFinish} from './clerk-pigment.mjs';

const round=x=>+x.toFixed(3);
function load(site){
 const page=readFileSync(join(site,'index.html'),'utf8');
 return {...JSON.parse(page.match(/joints\}=(.+);\n/)[1]),colors:Object.fromEntries([...page.matchAll(/(\w+):'#(\w{6})'/g)].map(m=>[m[1],'#'+m[2]]))};
}
export function clerkRender({model,views,colors},sheets,view,crop,finish,check){
 const [l,t,w,h]=crop,{sin:S,cos:C}=view;
 const show=p=>{
  const [x,y]=project(view,p);
  return [2*(x-l),2*(y-t),S*p[0]+C*p[2]];
 };
 const high=shadeConstruction(model,show,colors,w*2,h*2,S,C,(...args)=>{
  check?.(...args);
  finish(...args,sheets,views,true,S,C);
 });
 return resolveCoverage(high,w,h,2);
}

export function spinClerk(study,sheets,capture){
 const turns=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const rad=yaw*Math.PI/180,v={...study.views['face-1'],center:256,
   sin:Math.sin(rad),cos:Math.cos(rad),rollSin:0,rollCos:1};
  const row={yaw,crown:0,blue:0,rightIris:0,leftIris:0,rightWhite:0,leftWhite:0};
  function check(meshes,pixels,ids,p,depth){
   for(let i=0;i<ids.length;i++){
    if(!depth[i])continue;
    const m=meshes[ids[i]],x=p[3*i],y=p[3*i+1],z=p[3*i+2];
    if(m.kind==='eye'){
     const [a,b]=meshes[0].eyes[x>0?0:1];
     row[(x>0?'right':'left')+(Math.hypot(x-a,y-b)<5.8?'Iris':'White')]+=.25;
    }else if(m.kind==='skin'){
     if(y>1720||y>1608&&z< -58)row.crown+=.25;
     if(y<1453)row.blue+=.25;
    }
   }
  }
  const frame=clerkRender(study,sheets,v,[0,0,512,416],clerkFinish,check);
  capture?.('turn-'+yaw,frame,512,416);
  turns.push(row);
 }
 return turns;
}

function bandScores(maps,pixels,ref){
 const stats={};
 for(const [key,mask] of Object.entries(maps)){
  let count=0,color=0,covered=0;
  for(let i=0;i<512*360;i++){
   if(mask.distance[i]!==0)continue;
   count++;
   if(pixels[4*i+3]<128)continue;
   covered++;
   for(let c=0;c<3;c++)color+=Math.abs(pixels[4*i+c]-ref[4*i+c]);
  }
  stats[key]={count,covered,mae:round(color/(3*covered))};
 }
 return stats;
}

export function auditClerk(site,baseline,file,folder){
 if(!file||existsSync(file)||folder&&existsSync(folder))throw Error('Use fresh report and capture locations');
 if(folder)mkdirSync(folder);
 const capture=folder?(k,p,w,h)=>writeFileSync(join(folder,k+'.png'),png(p,w,h),{flag:'wx'}):null;
 const details=[
  ['Lid and brow',1,'gaze',163,128,192,86],['Cheek and temple',2,'ear',120,132,203,174],
  ['Right ear',3,'ear',148,130,138,158],['Left ear',5,'ear',235,128,138,158],
  ['Lower lip',6,'jaw',94,241,178,132],['At the nape',4,'full',121,167,280,174]
 ];
 const report=portraitAudit(site,baseline,true,{actor:'clerk',title:'Motor pool clerk',helpers,finish:clerkFinish,details});
 const study=load(site),old=load(baseline),{model,views,joints}=study;
 const sheets=readShirtArt(site,['face','body','rear']);
 const [head,seal]=model;
 const cut=crossings({vertices:head.vertices.concat(seal.vertices),
  triangles:head.triangles.concat(seal.triangles.map(t=>t.map(i=>i+head.vertices.length)))},()=>true);
 if(cut.hits.length)throw Error('Head intersects itself');
 Object.assign(report,{height:1820,eyeHeight:round(eyeLevel),detections:digest(readFileSync(join(clerkArt,'detections.json'))),
  headTest:{triangles:cut.count,crossings:cut.hits.length},landmarks:{},cameras:{},islands:{},smallHeads:{}});
 for(const [key,j] of Object.entries(joints)){
  report.landmarks[key]={xyz:j.xyz.map(round),observed:j.marks,used:j.used};
 }
 for(const [id,v] of Object.entries(views)){
  const errors=Object.values(joints).filter(j=>j.marks[id]).map(j=>j.residual[id]);
  report.cameras[id]={frame:v.camera.map(round),marks:errors.length,mean:errors.length?round(errors.reduce((x,y)=>x+y)/errors.length):null,
    worst:errors.length?round(Math.max(...errors)):null};
  const crop=[0,0,512,416],ref=paint(sheets.face,v,crop),now=clerkRender(study,sheets,v,crop,clerkFinish);
  capture?.(id,now,512,416);
  capture?.(id+'-bare',clerkRender({...study,model:model.filter(m=>m.layer==='base')},sheets,v,crop,clerkFinish),512,416);
  capture?.(id+'-blue',clerkRender({...study,model:model.filter(m=>m.layer==='base')},sheets,v,crop,()=>{}),512,416);
  const keys=[['face','iris','mouth','brow','crop','lipHair','scruff','throat','rimR','rimL'],['cheekR'],
   ['profileR','earR','fadeR','bristleR','neckR'],['whorl','nape'],['profileL','earL','fadeL','bristleL','neckL'],['cheekL']][+id.at(-1)-1];
  const masks=Object.fromEntries(keys.map(k=>[k,sheets.clerk[k]]));
  report.islands[id]={portrait:bandScores(masks,now,ref),gallery:bandScores(masks,clerkRender(old,sheets,old.views[id],crop,castFinish),ref)};
 }
 // These are head registrations only. Both rear heads face nearly
 // sideways. The future standing solve uses independent torso cameras.
 const cards=[];
 for(const [id,center,yaw,row] of [
  ['body-1',257,0,47],['body-2',230,38,47],['body-3',198,90,47],['body-4',156,180,47],
  ['body-5',134,-90,47],['body-6',112,-35,47],['rear-1',279,104,104],['rear-2',264,-104,104]]){
  const rear=id.startsWith('rear'),scale=(rear?1344:700)/1743,angle=yaw*Math.PI/180;
  const v={...old.views[id],scale,center,level:eyeLevel+(row-old.views[id].height/2)/scale,
   sin:Math.sin(angle),cos:Math.cos(angle),rollCos:1,rollSin:0};
  const w=rear?268:137,h=rear?210:105;
  const crop=[Math.round(center-w/2),0,w,h];
  const art=paint(sheets[rear?'rear':'body'],v,crop);
  const now=clerkRender(study,sheets,v,crop,clerkFinish);
  const prior=clerkRender(old,sheets,v,crop,castFinish);
  capture?.(id,now,w,h);capture?.(id+'-art',art,w,h);
  report.smallHeads[id]={center,yaw,row,crop};
  cards.push('<a href="#portrait"><strong>'+id+'</strong><div>'+image(art,w,h,'Painting')+'<span>'+image(now,w,h,'03')+image(prior,w,h,'02')+'</span></div></a>');
 }
 const check=join(site,'check.html');
 const extra='<h2>Standing head crops</h2><p>Both models use the same local head framing here. Rear heads turn farther than the torso. Clothing and stance belong to later studies.</p><section>'+cards.join('')+'</section>';
 const html=readFileSync(check,'utf8').replace('<h2 id="turns">',extra+'<h2 id="turns">');
 writeFileSync(check,html);
 report.comparison=digest(html);
 report.turns=spinClerk(study,sheets,capture);
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,file,folder]=process.argv.slice(2);
 if(!file)throw Error('Expected CLERK_SITE BASELINE REPORT [NEW_CAPTURE_DIRECTORY]');
 console.log(auditClerk(site,baseline,file,folder).comparison);
}
