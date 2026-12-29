import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {fatherArt} from './father-measure.mjs';
import {prepareFatherStance} from './father-stance-review.mjs';
import {fatherShirtBase,fatherPanel} from './father-shirt-review.mjs';
import {fatherTailoring} from './father-tailoring.mjs';
import {fatherShirtFinish} from './father-shirt-pigment.mjs';
import {fatherDenim} from './father-jean-detail.mjs';
import {fatherDenimFinish} from './father-denim-pigment.mjs';
import {fatherBoots} from './father-boots.mjs';
import {fatherBootFinish} from './father-boot-pigment.mjs';
import {checkFatherBoots,fatherBootDetails} from './father-boot-audit.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {stanceServer} from './cast-stance-review.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {crossings} from './cast-crossings.mjs';
import {digest} from './reference-set.mjs';
import {verifyFatherGarment} from './father-garment-archive.mjs';
import {project} from './reference-tailor.mjs';
import {png} from './cast-png.mjs';

const archive=name=>JSON.parse(readFileSync(join(fatherArt,'../father-'+name+'.json')));
const round=x=>+x.toFixed(3);

// Contact between waist and shirt and between denim and the fingers
// is checked after rounding to the same precision as the boot audit.
export function checkFatherJeans(skin,upper,trousers){
 const all=[skin,...trousers,...upper];
 const vertices=[],triangles=[],groups=[];
 for(const [g,m] of all.entries()){
  if(m.name?.includes(' inside'))continue;
  const start=vertices.length;
  for(const p of m.vertices){groups.push(g);vertices.push(p.map(round))}
  for(const t of m.triangles)
   if(t.some(i=>m.vertices[i][1]<910))triangles.push(t.map(i=>i+start));
 }
 const counts={body:0,upper:0,self:0,trim:0,issues:{}};
 const lower=t=>groups[t.t[0]]>0&&groups[t.t[0]]<=trousers.length;
 const {count}=crossings({vertices,triangles},()=>true,(a,b)=>lower(a)||lower(b),(a,b)=>{
  const g=groups[a.t[0]],h=groups[b.t[0]];
  const key=!g||!h?'body':g===h?'self':lower(a)&&lower(b)?'trim':'upper';
  counts[key]++;
  if(key==='trim')return;
  const id=[all[g].name,all[h].name].sort().join(' / ');
  counts.issues[id]=(counts.issues[id]||0)+1;
 });
 return {...counts,triangles:count};
}

function floorCheck(boots,views){
 const feet=[1,-1].map(s=>boots.flatMap(m=>m.vertices.filter(([x])=>s*x>0)));
 const painted={'body-1':703,'body-2':704,'body-3':703,'body-4':702,
  'body-5':702,'body-6':703,'rear-1':1384,'rear-2':1385};
 // Count bearing vertices at the 0.001 mm precision used in the surface audit.
 const contact=feet.map(points=>({
  heel:points.filter(([,y,z])=>round(y)===0&&z< -36).length,
  forefoot:points.filter(([,y,z])=>round(y)===0&&z>40).length
 }));
 const rows={};
 for(const [id,v] of Object.entries(views)){
  const soles=feet.map(pts=>round(pts.reduce((m,p)=>Math.max(m,project(v,p)[1]),-Infinity)));
  rows[id]={painted:painted[id],soles,lowBy:round(Math.max(...soles)-painted[id])};
 }
 return {contact,rows};
}

export function fatherLowerFinish(...args){
 fatherDenimFinish(...args);
 fatherBootFinish(...args);
}

function finish(m,p,ids,xyz,d,w,h,sheets,views,on,S,C){
 for(let i=0;i<d.length;i++)if(d[i]&&ids[i]<2){
  const light=p[4*i]/128;
  p[4*i]=light*119;p[4*i+1]=light*188;p[4*i+2]=light*233;
 }
 fatherShirtFinish(m,p,ids,xyz,d,w,h,sheets,views,on,S,C);
 fatherLowerFinish(m,p,ids,xyz,d,w,h,sheets,views,on,S,C);
}

function turn({model,sheets,colors,views}){
 const w=490,h=728,scale=.714,diagnostics=[];
 let html='<h2>Standing turns</h2><p>Check the pockets, the inside of both knees and the denim over each boot. Hands use the blue construction material.</p><section>';
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const show=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(992-y),x*S+z*C];
  const check={angle,exposed:0,denim:0,boots:0,clipped:0};
  const pixels=shadeConstruction(model,show,colors,w,h,S,C,(m,p,ids,xyz,d)=>{
   finish(m,p,ids,xyz,d,w,h,sheets,views,true,S,C);
   for(let i=0;i<d.length;i++)if(d[i]){
    const part=m[ids[i]];
    if(ids[i]===0&&xyz[3*i+1]<863)check.exposed++;
    if(part.layer!=='lower')continue;
    if(part.kind.startsWith('shoe'))check.boots++;
    else check.denim++;
    if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
   }
  });
  const frame=png(pixels,w,h);
  diagnostics.push({...check,png:digest(frame)});
  html+='<figure><figcaption>'+angle+'°</figcaption><img style="background:#858385" alt="Jeans at '+angle+
   ' degrees" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
 }
 return {diagnostics,html:html+'</section>'};
}

export function fatherLowerStudy(fit,portrait,site){
 const saved=archive('shirt-05');
 const {blue,base}=fatherShirtBase(fit,portrait),upper=fatherTailoring();
 verifyFatherGarment(upper,saved.mesh);
 if(base.geometry!==saved.base.geometry)
  throw Error('Expected the fixed 04 and 05 layers');
 const trousers=fatherDenim(),boots=fatherBoots(),parts=[...trousers,...boots];
 const jeans=checkFatherJeans(fit.skin,upper,trousers),shoes=checkFatherBoots(fit.skin,boots,trousers);
 if(jeans.body||jeans.upper||jeans.self||shoes.body||shoes.trousers||shoes.self)
  throw Error('Check garment contacts '+JSON.stringify([jeans.issues,shoes.issues]));
 const report={actor:'father',revision:6,prior:saved.page,base,jeans,shoes,
  topology:fatherPanel(trousers[0],3),floor:floorCheck(boots,fit.views)};
 const crop=m=>({...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]<1050))});
 const model=[...blue.slice(0,2).map(crop),...upper.map(crop).filter(m=>m.triangles.length),...parts];
 const guide='Paintings on the left. Eight fixed cameras from 04. The near sole can project below the painted ground even with both heels and forefeet resting on the same plane. Scroll down for footwear details.';
 if(site)mkdirSync(site);
 Object.assign(report,garmentSheet({folder:fatherArt,data:{...fit.data,views:fit.views},actor:'Arrivals father',
  model,parts,path:site&&join(site,'index.html'),crop:[.462,.999],range:[670,60],finishes:[finish],
  diagnostics:true,sources:['face','body','rear'],title:'Jeans and boots 06',guide,turn:params=>{
   const {sheets,views}=params;
   const inspect=turn(params),extra=fatherBootDetails(boots,sheets,views,trousers,fatherLowerFinish);
   report.details=extra.diagnostics;
   const counts=maps=>Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,v.count]));
   report.dyed={denim:counts(sheets.fatherDenim),boots:counts(sheets.fatherBoot)};
   return {diagnostics:inspect.diagnostics,html:inspect.html+extra.html};
  }}));
 return report;
}

export function exportFatherLower(donor,portrait,site,file){
 if(!site||!file||existsSync(site)||existsSync(file))throw Error('Use a fresh comparison and report');
 const report=fatherLowerStudy(prepareFatherStance(donor),portrait,site);
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!c){
  const server=stanceServer(b,archive('lower-06'));
  server.listen(9143,'127.0.0.1',()=>console.log('Father 06',server.address()));
 }else if(d)console.log(exportFatherLower(a,b,c,d).page);
 else throw Error('Expected DONOR FATHER_03 NEW_SITE NEW_REPORT or serve SITE');
}
