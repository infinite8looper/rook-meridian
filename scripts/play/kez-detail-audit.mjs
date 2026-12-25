// Fixed-camera comparison of the 03 and 04 exports. Reuse Kez's
// existing comparison controls, with a native pixel eye strip per angle.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {png} from './kez-structure.mjs';
import {kezFinish,kezColors} from './kez-finish.mjs';
import {kezPolish} from './kez-detail.mjs';
import {detailHelpers,frozenKez03} from './review-kez-detail.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {resolveCoverage} from './hair-coverage.mjs';
import {serveLayers} from './serve-layers.mjs';
import {depthField} from './cast-strands.mjs';
import {crossings} from './cast-crossings.mjs';
import {checkKezRoots} from './kez-portrait-audit.mjs';
import {intervals} from './cast-wardrobe.mjs';

export function kezDetailRoots(model){
 const result=checkKezRoots(model.filter(p=>!p.sideRoot));
 const bed=model.find(m=>m.control==='bed');
 for(const sign of [1,-1]){
  const side=m=>depthField({triangles:m.triangles,vertices:m.vertices.map(([x,y,z])=>[z,y,x*sign])});
  const skin=side(model[0]),hair=side(bed);
  for(const m of model)if(m.sideRoot&&Math.sign(m.vertices[0][0])===sign){
   result.fibres++;
   const p=m.vertices;
   const [x,y,z]=[0,1,2].map(i=>(p[0][i]+p[1][i]+p[2][i])/3);
   if(Math.max(skin(z,y),hair(z,y))<=sign*x)result.failures.push(m.name);
   for(let i=3;i<p.length;i++)result.longestEdgeMm=Math.max(result.longestEdgeMm,
    +Math.hypot(...p[i].map((v,j)=>v-p[i-3][j])).toFixed(3));
  }
 }
 return result;
}

const eyeCrops=[[187,161,180,51],[260,166,148,46],[310,154,74,65],null,[119,160,83,55],[124,160,154,56]];
const faceCrops={forehead:[217,117,137,48],rightCheek:[192,211,64,59],leftCheek:[307,211,61,59],
 nose:[256,194,50,71],throat:[201,366,162,35],moustache:[220,263,122,52]};

function measure(contours,art,old,current,box,outline=false){
 const [x,y,w,h]=box;
 let count=0,before=0,after=0;
 const shared=[0,0],union=[0,0];
 for(let j=y;j<y+h;j++){
  const spans=intervals(contours,j+.5);
  for(let i=x;i<x+w;i++){
   const p=(512*j+i)*4;
   const inside=spans.some(([a,b])=>i+.5>=a&&i+.5<b);
   const a=old[p+3]>=128,b=current[p+3]>=128;
   if(a||inside)union[0]++;
   if(b||inside)union[1]++;
   if(a&&inside)shared[0]++;
   if(b&&inside)shared[1]++;
   if(!(inside&&a&&b))continue;
   count++;
   for(let c=0;c<3;c++){
    before+=Math.abs(old[p+c]-art[p+c]);
    after+=Math.abs(current[p+c]-art[p+c]);
   }
  }
 }
 if(!count)throw Error('Empty Kez region');
 const row={box,count,before:+(before/(3*count)).toFixed(3),after:+(after/(3*count)).toFixed(3)};
 if(outline)row.overlap=shared.map((n,i)=>+(n/union[i]).toFixed(5));
 return row;
}
function crop(src,box,stride=512){
 const [x,y,w,h]=box,b=Buffer.alloc(4*w*h);
 for(let j=0;j<h;j++){
  const i=4*((j+y)*stride+x);
  b.set(src.subarray(i,i+w*4),j*4*w);
 }
 return b;
}

export function kezDetailAudit(prior,site,out){
 if(existsSync(out)||existsSync(join(site,'check.html')))throw Error('Expected an unused report and comparison');
 const previous=frozenKez03(prior),html=readFileSync(join(site,'index.html'),'utf8');
 for(const fn of [shadeConstruction,kezFinish,...detailHelpers])if(!html.includes(fn.toString()))throw Error('Check '+fn.name);
 const parse=page=>JSON.parse(page.match(/joints\}=(.+);\n/)[1]);
 const {model,views,detections}=parse(html),old=parse(previous);
 if(JSON.stringify(views)!==JSON.stringify(old.views))throw Error('Changed cameras');
 const pixels=execFileSync('ffmpeg',['-v','error','-i',join(site,'face.png'),'-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:7e6});
 const sheets={face:{pixels,w:1536}};
 const tested=crossings(model[0],()=>true);
 const report={page:digest(html),study:serveLayers(site).study,baseline:digest(previous),
  triangles:model.reduce((n,m)=>n+m.triangles.length,0),skinTriangles:tested.count,
  crossings:tested.hits.length,roots:kezDetailRoots(model),views:{}};
 const images=[],bare=[],turns=[],eyes=[];
 const encode=(p,w=512,h=512)=>png(p,w,h).toString('base64');
 function render(id,parts,finish,n=2,yaw){
  const v=views[id],a=yaw*Math.PI/180;
  const view=yaw===undefined?v:{...v,sin:Math.sin(a),cos:Math.cos(a),center:256};
  const {sin:s,cos:c}=view;
  const show=p=>[...project(view,p).map(q=>q*n),p[0]*s+p[2]*c];
  const area=[0,0];
  const high=shadeConstruction(parts,show,kezColors,n*512,n*512,s,c,(...args)=>{
   const [, ,ids,,depth]=args;
   for(let i=0;i<ids.length;i++)if(depth[i]&&ids[i]>0&&ids[i]<3)area[ids[i]-1]+=1/(n*n);
   finish(...args,sheets,views,true,s,c);
  });
  return {area,picture:resolveCoverage(high,512,512,n)};
 }
 for(let i=0;i<6;i++){
  const id='face-'+(i+1),art=crop(pixels,views[id].cell,1536);
  const a=render(id,old.model,kezFinish),b=render(id,model,kezPolish);
  const calc=(box,edge)=>measure(detections[id].contours,art,a.picture,b.picture,box,edge);
  const row=report.views[id]={globeArea:[a.area,b.area],portrait:calc([0,0,512,336],true)};
  if(i===0)for(const [k,box] of Object.entries(faceCrops))row[k]=calc(box);
  const box=eyeCrops[i];
  if(box){
   row.gaze=calc(box);
   const strip=[art,a.picture,b.picture].map(p=>encode(crop(p,box),box[2],box[3]));
   eyes.push('<a href="./?view='+id+'&focus=gaze"><strong>'+id+'</strong>'+
    strip.map((src,j)=>'<img alt="'+['Painting','Kez 03','Kez 04'][j]+'" src="data:image/png;base64,'+src+'">').join('')+'</a>');
  }
  images.push(encode(art),encode(a.picture),encode(b.picture));
  bare.push(encode(render(id,model.filter(m=>m.layer==='base'),kezPolish).picture));
 }
 for(let yaw=0;yaw<360;yaw+=15)turns.push(encode(render('face-1',model,kezPolish,1,yaw).picture));
 const payload=images.concat(bare,turns);
 let cursor=0;
 const page=readFileSync(join(prior,'check.html'),'utf8')
  .replaceAll('Portrait 03','Portrait 04').replaceAll('Gallery 02','Portrait 03')
  .replace(/base64,[^"]+/g,()=>'base64,'+payload[cursor++])
  .replace('<a href="#bare">','<a href="#eyes">Eyes</a><a href="#bare">')
  .replace('<h2 id="bare">','<h2 id="eyes">Eye details</h2><p>Each column shows the painting, portrait 03 and portrait 04 from top to bottom. Click for the eye camera.</p><article>'+eyes.join('')+'</article><h2 id="bare">');
 if(cursor!==payload.length||!page.includes('id="eyes"'))throw Error('Check comparison template');
 report.comparison=digest(page);
 writeFileSync(join(site,'check.html'),page,{flag:'wx'});
 writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [prior,site,out]=process.argv.slice(2);
 if(!out)throw Error('Expected KEZ_03 NEW_STUDY NEW_JSON');
 kezDetailAudit(prior,site,out);
}
