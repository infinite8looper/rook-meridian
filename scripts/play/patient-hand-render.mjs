import {resolveCoverage} from './hair-coverage.mjs';
import {shadeConstruction} from './tailor-render.mjs';
import {project} from './reference-tailor.mjs';
import {trimPanel} from './cast-pattern.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {patientColors,patientFinish} from './patient-material.mjs';
import {patientArt} from './patient-measure.mjs';
import {lining} from './patient-shirt-review.mjs';
import {lowerLining} from './patient-lower.mjs';
import {dyeLower} from './patient-lower-pigment.mjs';
import {dyeCoat} from './patient-coat-pigment.mjs';
import {finishPatientHands,finishPatientThroat,registerHands} from './patient-hand-pigment.mjs';
import {rounded} from './patient-skin.mjs';

const {abs,cos,sin,PI}=Math;
const crop=(meshes,low,high)=>meshes.filter(m=>m.vertices.some(([,y])=>y>low&&y<high))
 .map(m=>trimPanel(m,(_,y)=>Math.min(y-low,high-y)));
export function palmRig(fit,head,upper,lower,nails){
 const {skin}=fit;
 const arms=[],body=[];
 for(const t of skin.triangles){
  if(t.every(i=>skin.areas[i].endsWith('arm')&&skin.vertices[i][1]<923))arms.push(t);
  else body.push(t);
 }
 const arm={kind:'hand',layer:'hands',triangles:arms,vertices:skin.vertices};
 const covered={kind:'skin',triangles:body,vertices:skin.vertices};
 const collar=rounded(trimPanel({kind:'body',vertices:skin.vertices,triangles:skin.triangles},(_,y)=>1460-y));
 const top=[...upper,...lining(upper)],bottom=[...lower,...lowerLining(lower)];
 const hands=[...crop([covered,arm],588,891),...nails,...crop([...top,...bottom],582,924)];
 const neck=[collar,...head.filter(m=>m.vertices.some(p=>p[1]<1640)),...crop(top,1150,1620)];
 const colors={...patientColors,hand:'#979797',nail:'#979797',skin:'#4bafe2'};
 for(const m of [...neck,...hands])colors[m.kind]??='#808080';
 const sheets=readShirtArt(patientArt,['body','rear','face']);
 sheets.handFrame=registerHands(skin,nails);
 const views={...fit.data.views,...fit.views};
 const turns={};
 for(const s of [1,-1])turns[s]=selectSleeve(hands,s);
 return {hands,turns,neck,colors,sheets,views};
}
function draw(rig,model,show,width,height,S,C,collar,inspect){
 const {colors,views,sheets}=rig;
 return shadeConstruction(model,show,colors,width,height,S,C,(m,p,ids,xyz,z,w,h)=>{
  const masked=m.map(part=>['base','hair','hands','nails'].includes(part.layer)?{kind:'skin'}:part);
  if(collar){
   dyeCoat(masked,p,ids,xyz,z,w,h,sheets,views);
   const head=z.map((d,i)=>d&&['base','hair'].includes(m[ids[i]].layer)?d:0);
   patientFinish(m,p,ids,xyz,head,w,h,sheets,views,true,S,C);
   finishPatientThroat(m,p,ids,xyz,head,w,h,sheets,views);
  }else{
   dyeLower(masked,p,ids,xyz,z,w,h,sheets,views);
   finishPatientHands(m,p,ids,xyz,z,w,h,sheets,views);
  }
  inspect?.(m,p,ids,xyz,z,w,h);
 });
}
export function cropView(rig,id,box,collar=false,inspect){
 const v=rig.views[id],S=v.sin,C=v.cos,ss=v.height<1000?3:2;
 const [x0,y0,w,h]=box,samples=collar?2:1,scale=ss*samples;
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
 const w=rear?166:102,h=rear?210:128,y0=rear?668:416;
 const x=project(v,[side==='right'?216:-216,767,45])[0];
 return [Math.min(v.width-w,Math.max(0,Math.round(x-w/2))),y0,w,h];
}
export function neckBox(fit,id){
 const v=fit.views[id],rear=id.startsWith('rear');
 const w=rear?246:152,h=rear?184:115;
 return [Math.min(v.width-w,Math.max(0,Math.round(v.center-w/2))),rear?144:91,w,h];
}
export function handTurn(rig,side,angle,inspect,below=false,bare=false){
 const a=angle*PI/180,S=sin(a),C=cos(a),w=below?466:298,h=below?356:360;
 const s=side==='right'?1:-1,scale=below?3.58:1.62;
 const at=([x,y,z])=>{
  const dx=x-s*(below?204:210),dz=z-(below?46:39);
  const u=dz*S-dx*C,v=dx*S+dz*C;
  if(below)return [w/2+scale*u,h/2-scale*(.60*(y-725)+.80*v),.60*v-.80*(y-725)];
  return [w/2+scale*u,scale*(876-y),v];
 };
 const model=rig.turns[s].filter(m=>(!below||m.layer!=='coat')&&(!bare||m.kind!=='nail'));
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
  }else if(m.name?.endsWith('Worn coat')){
   const adjacent=m.vertices.map(()=>[]);
   for(const t of m.triangles)for(const i of t)adjacent[i].push(t);
   const side=m.vertices.reduce((best,p,i)=>s*p[0]>s*m.vertices[best][0]?i:best,0);
   const verts=new Set([side]);
   for(const i of verts)for(const t of adjacent[i])for(const j of t)verts.add(j);
   pieces.push({...m,triangles:m.triangles.filter(t=>verts.has(t[0]))});
  }else if((m.kind==='nail'||m.layer==='coat'&&/Cuff|Sleeve snap|Arm piping|Arm sewing/.test(m.name))&&
   s*m.vertices[0][0]>0)pieces.push(m);
 }
 return pieces;
}
