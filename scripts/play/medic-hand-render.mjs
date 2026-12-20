import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {medicColors,medicFinish} from './medic-pigment.mjs';
import {medicArt} from './medic-measure.mjs';
import {lining} from './medic-shirt-review.mjs';
import {lowerLining} from './medic-lower-details.mjs';
import {dyeMedicLower} from './medic-lower-pigment.mjs';
import {dyeMedicShirt} from './medic-shirt-pigment.mjs';
import {finishMedicHands,finishMedicNeck,registerHands} from './medic-hand-pigment.mjs';
import {rounded} from './medic-stance.mjs';

const {cos,sin,PI}=Math;
const crop=(meshes,low,high)=>meshes.filter(m=>m.vertices.some(([,y])=>y>low&&y<high))
 .map(m=>trimPanel(m,(_,y)=>Math.min(y-low,high-y)));
export function palmRig(fit,head,upper,lower,nails){
 const {skin}=fit;
 const arms=[],body=[];
 for(const t of skin.triangles){
  if(t.every(i=>skin.areas[i].endsWith('arm')&&skin.vertices[i][1]<1006))arms.push(t);
  else body.push(t);
 }
 const arm={kind:'hand',layer:'hands',triangles:arms,vertices:skin.vertices};
 const covered={kind:'blue',layer:'blue',triangles:body,vertices:skin.vertices};
 const collar=rounded(trimPanel({kind:'skin',layer:'base',vertices:skin.vertices,triangles:skin.triangles},(_,y)=>1472-y));
 const top=[...upper,...lining(upper)],bottom=[...lower,...lowerLining(lower)];
 const hands=[...crop([covered,arm],671,1001),...nails,...crop([...top,...bottom],671,1028)];
 const neck=[collar,...head.filter(m=>m.vertices.some(p=>p[1]<1663)),...crop(top,1150,1603)];
 const colors={...medicColors,hand:'#979797',nail:'#979797',blue:'#419ada'};
 for(const m of [...neck,...hands])colors[m.kind]??='#808080';
 const sheets=readShirtArt(medicArt,['body','rear','face']);
 sheets.handFrame=registerHands(skin,nails);
 const views={...fit.data.views,...fit.views};
 const turns={};
 for(const s of [1,-1])turns[s]=selectSleeve(hands,s);
 return {hands,turns,neck,colors,sheets,views};
}
function draw(rig,model,show,width,height,S,C,collar,inspect){
 const {colors,views,sheets}=rig;
 return shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,z,w,h)=>{
  dyeMedicShirt(m,p,ids,xyz,z,w,h,sheets,views);
  if(collar){
   medicFinish(m,p,ids,xyz,z,w,h,sheets,views,true,S,C);
   finishMedicNeck(m,p,ids,xyz,z,w,h,sheets,views);
  }
  else{
   dyeMedicLower(m,p,ids,xyz,z,w,h,sheets,views);
   finishMedicHands(m,p,ids,xyz,z,w,h,sheets,views);
  }
  inspect?.(m,p,ids,xyz,z,w,h);
 });
}
export function cropView(rig,id,box,collar=false,inspect){
 const v=rig.views[id],S=v.sin,C=v.cos,ss=v.height<1000?4:2;
 const [x0,y0,w,h]=box,samples=2,scale=ss*samples;
 const at=p=>{
  const [x,y]=project(v,p);
  return [scale*(x-x0),scale*(y-y0),p[0]*S+p[2]*C];
 };
 const raw=draw(rig,collar?rig.neck:rig.hands,at,w*scale,h*scale,S,C,collar,inspect);
 const pixels=resolveCoverage(raw,w*ss,h*ss,samples);
 const sheet=rig.sheets[id.split('-')[0]],ref=Buffer.alloc(4*w*h);
 for(let y=0;y<h;y++){
  const start=4*(v.cell[0]+x0+(v.cell[1]+y0+y)*sheet.w);
  sheet.pixels.copy(ref,4*w*y,start,start+4*w);
 }
 return {pixels,ref,ss};
}
export function handBox(fit,id,side){
 const v=fit.views[id],rear=id.startsWith('rear');
 const w=rear?167:84,h=rear?205:101,y0=rear?599:326;
 const x=project(v,[side==='right'?231:-231,823,54])[0];
 return [Math.min(v.width-w,Math.max(0,Math.round(x-w/2))),y0,w,h];
}
export function neckBox(fit,id){
 const v=fit.views[id],rear=id.startsWith('rear');
 const w=rear?271:145,h=rear?186:99;
 return [Math.min(v.width-w,Math.max(0,Math.round(v.center-w/2))),rear?127:63,w,h];
}
export function handTurn(rig,side,angle,inspect,below=false,bare=false){
 const a=angle*PI/180,S=sin(a),C=cos(a),w=below?436:290,h=below?378:421;
 const s=side==='right'?1:-1,scale=below?3.01:1.77;
 const at=([x,y,z])=>{
  const dx=x-s*(below?224:231),dz=z-52;
  const u=dz*S-dx*C,v=dx*S+dz*C;
  if(below)return [w/2+scale*u,h/2-scale*(.5525*(y-775)+.8335*v),.5525*v-.8335*(y-775)];
  return [w/2+scale*u,scale*(957-y),v];
 };
 const model=rig.turns[s].filter(m=>(!below||m.layer!=='jacket')&&(!bare||m.kind!=='nail'));
 const pixels=draw(rig,model,at,w,h,S,C,false,inspect);
 return {pixels,w,h};
}

// Below the elbow the front and sleeves are disconnected by the review
// crop. Start at the outer cuff and walk only that tube and its trims.
function selectSleeve(hands,s){
 const pieces=[];
 for(const m of hands){
  if(m.kind==='hand'){
   pieces.push({...m,triangles:m.triangles.filter(t=>s*m.vertices[t[0]][0]>0)});
  }else if(m.name?.startsWith('Slate medic uniform')&&['linen','lining'].includes(m.kind)){
   const adjacent=m.vertices.map(()=>[]);
   for(const t of m.triangles)for(const i of t)adjacent[i].push(t);
   const side=m.vertices.reduce((best,p,i)=>s*p[0]>s*m.vertices[best][0]?i:best,0);
   const verts=new Set([side]);
   for(const i of verts)for(const t of adjacent[i])for(const j of t)verts.add(j);
   pieces.push({...m,triangles:m.triangles.filter(t=>verts.has(t[0]))});
  }else if((m.kind==='nail'||m.layer==='jacket'&&/Folded cuff|Back cuff seam|Forward sleeve seam|Cuff stitching|Cuff tab|Snap/.test(m.name))&&
   s*m.vertices[0][0]>0)pieces.push(m);
 }
 return pieces;
}
