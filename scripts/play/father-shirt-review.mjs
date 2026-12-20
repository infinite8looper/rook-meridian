import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {digest} from './reference-set.mjs';
import {project} from './reference-tailor.mjs';
import {panelEdges} from './cast-pattern.mjs';
import {png} from './cast-png.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {engineering,stanceServer} from './cast-stance-review.mjs';
import {garmentSheet} from './cast-garment-sheet.mjs';
import {fatherArt} from './father-measure.mjs';
import {fatherHead,prepareFatherStance} from './father-stance-review.mjs';
import {fatherTailoring} from './father-tailoring.mjs';
import {opening,fatherRow} from './father-shirt.mjs';
import {fatherShirtFinish} from './father-shirt-pigment.mjs';
import {checkFatherCloth} from './father-cloth-audit.mjs';

const archive=name=>JSON.parse(readFileSync(join(fatherArt,'../father-'+name+'.json')));
const round=x=>+x.toFixed(3);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function fatherShirtBase(fit,portrait){
 const stance=archive('stance-04');
 const {model,proof}=fatherHead(fit,portrait);
 if(!same(proof,stance.head))throw Error('Changed father head');
 const cameras={};
 for(const [id,v] of Object.entries(fit.views)){
  const camera=[v.camera[0],round(v.center),+v.scale.toFixed(7),round(v.level)];
  if(!same(camera,stance.views[id].current))throw Error('Changed father camera '+id);
  cameras[id]=camera;
 }
 if(Object.keys(cameras).length!==8)throw Error('Expected eight father views');
 // Retain the 04 split. engineering() reserves the first three IDs for
 // the flat trunk, hands and head. No shirt surface may occupy those IDs.
 const {vertices,triangles,areas}=fit.skin,torso=[],hands=[];
 for(const t of triangles){
  if(t.every(i=>vertices[i][1]>=1495))continue;
  (t.every(i=>areas[i].endsWith('arm')&&vertices[i][1]<875)?hands:torso).push(t);
 }
 const blue=[torso,hands].map(faces=>({vertices,triangles:faces,kind:'body'}));
 // Cull only meshes entirely above the highest visible row. Retain the
 // full jaw, nape and hair for either orientation of the rear paintings.
 for(const m of model)if(m.vertices.some(p=>p[1]<1600))blue.push(m);
 if(blue[2]?.kind!=='body')throw Error('Missing father head');
 const base={geometry:digest(JSON.stringify([vertices,triangles])),head:proof.page,stance:stance.page,cameras};
 return {base,blue};
}

// Each main fabric must be connected, have one fan at each vertex
// and have the intended boundaries. The open coat joins neck to hem.
export function fatherPanel(m,expected){
 const {vertices,triangles}=m,n=vertices.length;
 const fans=vertices.map(()=>new Map());
 for(const tri of triangles){
  if(tri.length!==3)throw Error('Non-triangle on '+m.name);
  for(let k=0;k<3;k++){
   const a=tri[k],b=tri[(k+1)%3],c=tri[(k+2)%3];
   if(!vertices[a]||a===b||fans[a].has(b))throw Error('Invalid edge on '+m.name);
   fans[a].set(b,c);
  }
 }
 const seen=new Set([0]);
 for(const a of seen)for(const [b,c] of fans[a]){seen.add(b);seen.add(c)}
 if(seen.size!==n)throw Error('Detached vertices on '+m.name);
 for(const fan of fans){
  const ends=new Set(fan.values());
  const start=[...fan.keys()].find(i=>!ends.has(i))??fan.keys().next().value;
  const walk=new Set([start]);
  for(const i of walk)if(fan.has(i))walk.add(fan.get(i));
  for(const [i,j] of fan)if(!walk.has(i)||!walk.has(j))throw Error('Pinched panel '+m.name);
 }
 const loops=panelEdges(m).map(p=>p.length);
 const edges=(3*triangles.length+loops.reduce((a,b)=>a+b,0))/2;
 const euler=n-edges+triangles.length;
 if(loops.length!==expected||euler!==2-expected)throw Error('Unexpected openings on '+m.name);
 return {name:m.name,vertices:n,triangles:triangles.length,loops,euler};
}

export function fatherStuds(view,parts){
 // Body-1 fastener centres, native pixels. The upper snap is shaded.
 return [[194,192],[192,240],[190,283],[188,325],[187,368]].map((observed,i)=>{
  const name='Right storm stud '+(i+1),matches=parts.filter(p=>p.name===name);
  if(matches.length!==1||matches[0].kind!=='steel'||matches[0].layer!=='coat')throw Error('Expected one '+name);
  // The last vertex is the welded pole at the centre of the snap face.
  const point=project(view,matches[0].vertices.at(-1));
  return {name,observed,point:point.map(round),error:round(Math.hypot(point[0]-observed[0],point[1]-observed[1]))};
 });
}

function dye(model,pixels,ids,xyz,depth,w,h,sheets,views,S,C){
 // garmentSheet uses neutral gray on custom surfaces. Restore the 04
 // construction palette before blending to the flat blue mannequin.
 for(let i=0;i<depth.length;i++)if(depth[i]&&ids[i]>=1){
  const kind=model[ids[i]].kind;
  if(kind!=='body'&&kind!=='hair')continue;
  const color=kind==='body'?[119,188,233]:[39,93,147];
  for(let j=0;j<3;j++)pixels[4*i+j]*=color[j]/128;
 }
 engineering(model,pixels,ids,xyz,depth,w,h);
 fatherShirtFinish(model,pixels,ids,xyz,depth,w,h,sheets,views,true,S,C);
}

// At oblique angles the visible shirt extends behind the opening edges.
// Project the missing front strip of the outer shell, including its curve,
// before labelling a sample as showing through the back or side.
function aperture(y){
 const field=fatherRow(y,true),left=-opening(-1,y),right=opening(1,y);
 const row=[];
 for(let j=0;j<=16;j++){
  const x=left+(right-left)*j/16;
  let lo=22,hi=260;
  for(let k=0;k<14;k++){
   const z=(lo+hi)/2;
   if(field(x,z)>0)hi=z;else lo=z;
  }
  row.push([x,(lo+hi)/2]);
 }
 return row;
}

export function fatherShirtTurns({model,sheets,colors,views}){
 const w=480,h=644,scale=.72,diagnostics=[],rows=new Map();
 let html='<h2>Turn inspection</h2><p>One view every 15°. Check the hood, cuffs and back hem for gaps.</p><section>';
 for(let angle=0;angle<360;angle+=15){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const at=([x,y,z])=>[w/2+scale*(z*S-x*C),scale*(1560-y),x*S+z*C];
  const check={angle,coat:0,shirt:0,lining:0,clipped:0,exposed:0,unexpected:0};
  const limits=new Map();
  const pixels=shadeConstruction(model,at,colors,w,h,S,C,(m,p,ids,xyz,depth)=>{
   dye(m,p,ids,xyz,depth,w,h,sheets,views,S,C);
   for(let i=0;i<depth.length;i++)if(depth[i]){
    const part=m[ids[i]],y=xyz[3*i+1];
    if(part.layer!=='shirt'&&part.layer!=='coat'){
     if(y>=882&&y<=1345)check.exposed++;
     continue;
    }
    check[part.layer]++;
    if(part.kind==='lining')check.lining++;
    if(i%w===0||i%w===w-1||i<w||i>=w*(h-1))check.clipped++;
    if(part.layer!=='shirt'||y>1345)continue;
    const row=Math.round(y);
    if(!limits.has(row)){
     if(!rows.has(row))rows.set(row,aperture(row));
     const span=rows.get(row).map(([x,z])=>w/2+scale*(z*S-x*C));
     limits.set(row,[Math.min(...span)-1,Math.max(...span)+1]);
    }
    const [left,right]=limits.get(row),u=i%w+.5;
    if(C<=1e-8||xyz[3*i+2]<22||u<left||u>right)check.unexpected++;
   }
  });
  const frame=png(pixels,w,h);
  diagnostics.push({...check,png:digest(frame)});
  html+='<figure><figcaption>'+angle+'°</figcaption><img style="background:#858385" alt="Raincoat at '+angle+
   ' degrees" src="data:image/png;base64,'+frame.toString('base64')+'"></figure>';
 }
 return {diagnostics,html:html+'</section>'};
}

export function reviewFatherShirt(fit,portrait,parts,site){
 const topology={shirt:fatherPanel(parts[0],4),coat:fatherPanel(parts[1],3)};
 const studs=fatherStuds(fit.views['body-1'],parts);
 const contacts=checkFatherCloth(fit.skin,parts);
 if(contacts.body!==0||contacts.self!==0||contacts.betweenLayers!==0)
  throw Error('Father cloth crossings '+JSON.stringify(contacts.issues));
 const {blue,base}=fatherShirtBase(fit,portrait);
 const sources=['face','body','rear'];
 const report={actor:'father',revision:5,base,contacts,topology,studs,
  sources:Object.fromEntries(sources.map(k=>[k,digest(readFileSync(join(fatherArt,k+'.png')))]))};
 function finish(m,p,ids,q,d,w,h,sheets,views,textured,S,C){
  if(!textured||!Number.isFinite(S+C))throw Error('Expected the measured garment camera');
  dye(m,p,ids,q,d,w,h,sheets,views,S,C);
  if(S===views['body-1'].sin&&C===views['body-1'].cos){
   for(const stud of studs)stud.visibleSamples=0;
   const byId=new Map(studs.map(stud=>[m.findIndex(part=>part.name===stud.name),stud]));
   for(let i=0;i<d.length;i++)if(d[i]&&byId.has(ids[i]))byId.get(ids[i]).visibleSamples++;
  }
 }
 const guide='Each painting is on the left. The check shirt and navy raincoat are fitted over the blue study 04 mannequin. All eight cameras are unchanged. Trousers and footwear are separate studies.';
 if(site)mkdirSync(site);
 Object.assign(report,garmentSheet({folder:fatherArt,actor:'Arrivals father',data:{...fit.data,views:fit.views},
  parts,model:[...blue,...parts],path:site&&join(site,'index.html'),crop:[.113,.61],range:[1320,900],
  finishes:[finish],sources,title:'Shirt and raincoat 05',guide,diagnostics:true,turn:params=>{
   report.swatches=Object.fromEntries(Object.entries(params.sheets.fatherCloth).filter(([,v])=>v.rect).map(([k,v])=>[k,v.count]));
   return fatherShirtTurns(params);
  }}));
 return report;
}

export function exportFatherShirt(donor,portrait,site,file){
 if(!site||!file||existsSync(site)||existsSync(file))throw Error('Use a fresh father folder and report');
 const fit=prepareFatherStance(donor),parts=fatherTailoring();
 const report=reviewFatherShirt(fit,portrait,parts,site);
 writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 return report;
}

export function serveFatherShirt(site){
 return stanceServer(site,archive('shirt-05'));
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const [a,b,c,d]=process.argv.slice(2);
 if(a==='serve'&&b&&!d){
  const server=serveFatherShirt(b),port=c?Number(c):9140;
  server.listen(port,'127.0.0.1',()=>console.log('Father 05',server.address()));
 }else if(d)console.log(exportFatherShirt(a,b,c,d).page);
 else throw Error('Expected DONOR FATHER_03 NEW_SITE NEW_REPORT or serve SITE [PORT]');
}
