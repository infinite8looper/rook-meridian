import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {digest} from './reference-set.mjs';
import {portraitAudit} from './cast-portrait-audit.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {project} from './reference-tailor.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {png} from './cast-png.mjs';
import {crossings} from './cast-crossings.mjs';
import {depthField,radialField} from './cast-strands.mjs';
import {rootCentre,rootRadii} from './guard-hair.mjs';
import {guardFinish} from './guard-pigment.mjs';
import {portraitHelpers,guardColors} from './guard-portrait.mjs';

const details=[
 ['Brow angle and eyelids',1,'gaze',171,144,200,87],
 ['Loose forelock',1,'full',144,46,184,96],
 ['Lips and stubble',1,'jaw',163,233,211,163],
 ['Right near ear',2,'ear',99,148,159,172],
 ['Helmet side attachment',3,'full',99,18,298,147],
 ['Ear and temple',3,'ear',175,128,180,185],
 ['Back of the shell',4,'full',78,0,374,242],
 ['Lower edge against curls',4,'full',121,180,299,188],
 ['Left lobe and sideburn',5,'ear',162,150,180,166],
 ['Left cheek and chin',6,'jaw',118,239,222,162]
];

export function guardRoots(model){
 const skin=model.find(m=>m.kind==='skin');
 const scalp=radialField(skin,rootCentre,rootRadii);
 const front=depthField(skin,([,y,z])=>z>39&&y>1488);
 const cheeks=[1,-1].map(s=>depthField({vertices:skin.vertices.map(([x,y,z])=>[z,y,s*x]),triangles:skin.triangles}));
 const groups={};
 for(const m of model)if(m.fibre){
  const gap=([x,y,z])=>{
   if(m.burn||m.jaw)return Math.abs(x)-cheeks[+(x<0)](z,y);
   if(m.control==='brows'||m.forehead)return z-front(x,y);
   const p=[x,y,z].map((v,i)=>v-rootCentre[i]);
   return (1-scalp(p.map((v,j)=>v/rootRadii[j])))*Math.hypot(...p);
  };
  const root=Math.max(...m.vertices.slice(0,3).map(gap)),tip=Math.min(...m.vertices.slice(-3).map(gap));
  if(!Number.isFinite(root+tip))throw Error('Missing depth for '+m.name);
  const g=groups[m.name]??={count:0,loose:0,buriedEnds:0,leastBurial:Infinity};
  g.count++;
  if(root>=0)g.loose++;
  if(tip<=0)g.buriedEnds++;
  g.leastBurial=Math.min(g.leastBurial,-root);
 }
 return groups;
}

// Reduce the strict triangle test to boxes touching a 2 mm cell
// occupied by the outer shell. Check the whole box, not the endpoints.
export function shellClearance(model){
 const shell=model.find(m=>m.kind==='navy'),cells=new Set();
 const vertices=shell.vertices.slice(),triangles=shell.triangles.slice();
 const names=[],faults={};
 const bin=x=>Math.floor(x*.5);
 function occupied([a,b,c],put){
  const x0=bin(Math.min(a[0],b[0],c[0])),x1=bin(Math.max(a[0],b[0],c[0]));
  const y0=bin(Math.min(a[1],b[1],c[1])),y1=bin(Math.max(a[1],b[1],c[1]));
  const z0=bin(Math.min(a[2],b[2],c[2])),z1=bin(Math.max(a[2],b[2],c[2]));
  for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
   const key=x+1024*(z+1024*y);
   if(put)cells.add(key);else if(cells.has(key))return true;
  }
  return false;
 }
 for(const t of shell.triangles)occupied(t.map(i=>vertices[i]),true);
 let checked=0;
 for(const m of model)if(m.layer==='hair'){
  const indices=new Map();
  for(const t of m.triangles){
   checked++;
   if(!occupied(t.map(i=>m.vertices[i]),false))continue;
   triangles.push(t.map(i=>{
    if(!indices.has(i)){
     names[vertices.length]=m.name;
     indices.set(i,vertices.push(m.vertices[i])-1);
    }
    return indices.get(i);
   }));
  }
 }
 const name=a=>names[a.t[0]];
 const {hits}=crossings({vertices,triangles},()=>true,(a,b)=>!!name(a)!==!!name(b),(a,b,p)=>{
  const key=name(a)||name(b);
  const f=faults[key]??={count:0,first:p.map(Math.round)};
  f.count++;
 });
 return {checked,candidates:triangles.length-shell.triangles.length,strict:hits.length,faults};
}
export function guardCrossings(model){
 const skin=model.find(m=>m.kind==='skin'),vertices=[],triangles=[];
 for(const m of [skin,model.find(m=>m.kind==='recess'),...model.filter(m=>m.layer==='wardrobe')]){
  const start=vertices.length;
  for(const p of m.vertices)vertices.push(p);
  for(const t of m.triangles)triangles.push(t.map(i=>i+start));
 }
 const count=kind=>crossings(model.find(m=>m.kind===kind),()=>true).hits.length;
 const hasSkin=t=>t.t[0]<skin.vertices.length;
 const face=crossings({vertices,triangles},()=>true,(a,b)=>hasSkin(a)||hasSkin(b));
 return {skinRecessHelmet:face.hits.length,rootShell:count('roots'),helmet:count('navy'),hair:shellClearance(model)};
}

function rotations(site,{model,views}){
 const sheets=readShirtArt(site,['face']),turns=[],frames=[];
 for(let yaw=0;yaw<360;yaw+=15){
  const a=yaw*Math.PI/180,S=Math.sin(a),C=Math.cos(a);
  const view={...views['face-1'],center:256,rollSin:0,rollCos:1,sin:S,cos:C};
  const show=p=>{
   const [u,v]=project(view,p);
   return [u*.625,(v+8)*.625,p[0]*S+p[2]*C];
  };
  const t={yaw,eyes:[0,0],sideburns:[0,0],helmet:0,hardware:0,beard:0,curls:0,crop:0,centreLeaks:0};
  const image=shadeConstruction(model,show,guardColors,320,288,S,C,(m,p,ids,xyz,d,w,h)=>{
   guardFinish(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
   for(let i=0;i<d.length;i++){
    const col=i%w,row=Math.floor(i/w);
    if(!d[i]){
     if(col>131&&col<189&&row>42&&row<195)t.centreLeaks++;
     continue;
    }
    const mesh=m[ids[i]],side=+(xyz[3*i]<0);
    if(mesh.burn)t.sideburns[side]++;
    if(mesh.kind==='eye')t.eyes[side]++;
    if(mesh.kind==='beard')t.beard++;
    if(mesh.kind==='curl')t.curls++;
    if(mesh.layer==='wardrobe')t.helmet++;
    if(mesh.kind==='rivet')t.hardware++;
    if(!row||!col||col===w-1||row===h-1)t.crop++;
   }
  });
  const raw=png(image,320,288);
  frames.push('<figure><img width="320" height="288" alt="Guard at '+yaw+' degrees" src="data:image/png;base64,'+raw.toString('base64')+'"><figcaption>'+yaw+'°</figcaption></figure>');
  turns.push({...t,raster:digest(raw)});
 }
 return {turns,frames:frames.join('')};
}
export function auditGuard(site,baseline,file){
 const path=join(site,'check.html');
 if(!file||existsSync(file)||existsSync(path))throw Error('Choose fresh comparison and report paths');
 const html=readFileSync(join(site,'index.html'),'utf8');
 const data=JSON.parse(html.match(/joints}=(.+);\n/)[1]);
 const report=portraitAudit(site,baseline,true,{actor:'guard',title:'Guard',helpers:portraitHelpers,finish:guardFinish,details,
  brows:'No brows, lashes or beard fibres',turnCrop:[16,-8,480,456],portraitHeight:443});
 const {turns,frames}=rotations(site,data);
 const page=readFileSync(path,'utf8')
  .replaceAll('No loose locks','No helmet')
  .replace('Clothing and equipment are still in progress.', 'The helmet is removable. The uniform follows in a separate study.')
  .replace('Eyes, ears and curls','Eyes, ears, curls and helmet')
  .replace('<h2 id="layers">Hair layers</h2>',
   '<details><summary>Full turn · 24 angles</summary><aside>'+frames+'</aside></details><h2 id="layers">Hair and helmet layers</h2>');
 if(!page.includes('Full turn · 24 angles')||page.includes('No loose locks'))throw Error('Check the layer captions');
 writeFileSync(path,page);
 const anchors=Object.entries(data.joints).map(([id,j])=>({id,marks:j.marks,point:j.pupil||j.xyz,residual:j.residual,obliques:j.check}));
 const iris=data.model.filter(m=>m.kind==='eye').map((m,i)=>{
  const id='face-'+(468+5*i),point=m.vertices[0],j=data.joints[id];
  const errors={};
  for(const [k,v] of Object.entries(data.views)){
   const mark=j.marks[k]??j.check[k]?.mark;
   if(!mark)continue;
   const [x,y]=project(v,point);
   errors[k]=Math.hypot(x-mark[0],y-mark[1]);
  }
  return {id,point,errors};
 });
 const archive={actor:'guard',revision:3,...report,comparison:digest(page),anchors,iris,turns,
  crossings:guardCrossings(data.model),roots:guardRoots(data.model)};
 writeFileSync(file,JSON.stringify(archive,null,2)+'\n',{flag:'wx'});
 return archive;
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 if(process.argv.length!==5)throw Error('Expected SITE BASELINE NEW_REPORT');
 console.log(auditGuard(...process.argv.slice(2)).study);
}
