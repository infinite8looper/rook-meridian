// Review the frozen portrait, including its rounding and its own cameras.
import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {digest} from './reference-set.mjs';
import {png} from './cast-png.mjs';
import {fatherHelpers,fatherColors,fatherFinish} from './father-portrait.mjs';

// Recover the perimeter from single-use triangle edges. This remains
// independent of the cap's ring count, tessellation and indexing order.
function perimeter({vertices,triangles}){
 const n=vertices.length,edges=new Map(),rim=new Set();
 for(const tri of triangles){
  for(let i=0;i<3;i++){
   const a=tri[i],b=tri[(i+1)%3],key=Math.min(a,b)*n+Math.max(a,b);
   const count=(edges.get(key)??0)+1;
   if(count>2)throw Error('Non-manifold scalp edge');
   edges.set(key,count);
  }
 }
 for(const [key,count] of edges)if(count===1){
  rim.add(Math.floor(key/n));rim.add(key%n);
 }
 if(!rim.size)throw Error('Missing scalp perimeter');
 return Array.from(rim,i=>vertices[i]);
}

// Check all three vertices of each fibre's first section in millimetres.
// Scalp margins follow radii. Facial margins follow the front chart.
// A positive margin establishes seating along that ray only.
export function fatherRoots(model){
 const skin=model.find(m=>m.kind==='skin'),origin=[0,1613,5],axes=[75,95,94];
 const radial=radialField(skin,origin,axes),front=depthField(skin),roots={};
 function scalp(p){
  const v=p.map((x,i)=>x-origin[i]);
  return (radial(v.map((x,i)=>x/axes[i]))-1)*Math.hypot(...v);
 }
 const facial=([x,y,z])=>front(x,y)-z;
 for(const m of model){
  const cap=m.kind==='roots',wave=m.kind==='wave';
  if(!cap&&!m.fibre)continue;
  const key=cap?'mass':wave?m.control:m.kind;
  const points=cap?perimeter(m):m.vertices.slice(0,3);
  if(!cap&&points.length!==3)throw Error('Incomplete first section in '+m.name);
  const row=roots[key]??={count:0,vertices:0,minimum:Infinity,maximum:-Infinity,outside:0};
  row.count++;
  for(const p of points){
   const margin=cap||wave?scalp(p):facial(p);
   if(!Number.isFinite(margin))throw Error('No skin surface at '+m.name);
   row.vertices++;
   row.minimum=Math.min(row.minimum,margin);
   row.maximum=Math.max(row.maximum,margin);
   if(margin<=0)row.outside++;
  }
 }
 for(const row of Object.values(roots)){
  row.minimum=+row.minimum.toFixed(4);row.maximum=+row.maximum.toFixed(4);
 }
 return roots;
}

// Tally only winning depth samples. Keep even the cut edge of the neck
// within the frame so cropping on any side is visible here.
export function fatherCoverage(model,ids,depth,w,h,yaw){
 const row={yaw,skin:0,mouth:0,rightEye:0,leftEye:0,brow:0,lash:0,stubble:0,mass:0,hair:0,ends:0,boundary:0};
 const keys=model.map(m=>{
  if(m.kind==='eye')return m.vertices[0][0]>0?'rightEye':'leftEye';
  return m.kind==='roots'||m.kind==='wave'?m.control:m.kind;
 });
 for(let i=0;i<w*h;i++)if(depth[i]){
  const key=keys[ids[i]];
  if(!Object.hasOwn(row,key))throw Error('Unknown portrait layer '+key);
  row[key]++;
  if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)row.boundary++;
 }
 row.eyes=row.leftEye+row.rightEye;
 return row;
}

// These 24 single-sample renders complement the eight supersampled
// intermediate angles in the shared comparison.
export function fatherTurns({model,views},site){
 const sheets=readShirtArt(site,['face']),turns=[],cards=[];
 const width=400,height=336;
 for(let yaw=0;yaw<360;yaw+=15){
  const angle=yaw*Math.PI/180,S=Math.sin(angle),C=Math.cos(angle);
  const v={width,height,center:width/2,level:1600,scale:1.14,sin:S,cos:C,rollCos:1,rollSin:0};
  const show=p=>[...project(v,p),p[0]*S+p[2]*C];
  const raw=shadeConstruction(model,show,fatherColors,width,height,S,C,(m,p,ids,q,d,w,h)=>{
   turns.push(fatherCoverage(m,ids,d,w,h,yaw));
   fatherFinish(m,p,ids,q,d,w,h,sheets,views,true,S,C);
  });
  const src=png(raw,width,height).toString('base64');
  cards.push('<figure><img alt="Father at '+yaw+' degrees" src="data:image/png;base64,'+src+'"><figcaption>'+yaw+'°</figcaption></figure>');
 }
 const contact='<details><summary>Full turn in 15° steps · one sample per pixel</summary><aside>'+cards.join('')+'</aside></details>';
 return {turns,contact};
}

export function auditFather(site,baseline,file){
 const page=join(site,'check.html');
 if(!file||existsSync(file)||existsSync(page))throw Error('Choose a fresh study and report path');
 const details=[
  ['Eyes and brows',1,'gaze',164,144,188,87],['Mouth and chin',1,'jaw',170,242,176,126],
  ['Right ear and sideburn',3,'ear',151,146,164,159],['Left ear and sideburn',5,'ear',195,146,164,159],
  ['Right temple',2,'ear',122,59,168,165],['Left temple',6,'ear',242,55,169,168],
  ['Forelock and hairline',1,'full',119,4,282,147],['Crown whorl',4,'full',145,5,235,161],
  ['Nape',4,'full',123,202,275,149],['Right eyelids',3,'gaze',309,136,105,95]
 ];
 const report=portraitAudit(site,baseline,true,{actor:'father',title:'Arrivals father',
  finish:fatherFinish,helpers:fatherHelpers,details,brows:'No brows, lashes or stubble'});
 const html=readFileSync(join(site,'index.html'),'utf8');
 if(digest(html)!==report.page)throw Error('Portrait changed during comparison');
 const data=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const roots=fatherRoots(data.model),{turns,contact}=fatherTurns(data,site);
 const comparison=readFileSync(page,'utf8').replace('<h2 id="layers">',()=>contact+'<h2 id="layers">');
 if(!comparison.includes(contact))throw Error('Missing full turn');
 writeFileSync(page,comparison);
 const result={actor:'Father',revision:3,...report,comparison:digest(comparison),roots,turns};
 writeFileSync(file,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [site,baseline,file,flag]=process.argv.slice(2);
 if(process.argv.length!==6||flag!=='--compare')throw Error('Expected SITE BASELINE NEW_JSON --compare');
 console.log(auditFather(site,baseline,file).study);
}
