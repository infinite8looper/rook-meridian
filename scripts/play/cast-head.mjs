import {grid,cord} from './tailor-coat.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {project} from './reference-tailor.mjs';

const limit=(x,a,b)=>Math.max(a,Math.min(b,x));
const bell=t=>Math.exp(-t*t);
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
function edges(data,id,y){
 const v=data.views[id],p=project(v,[0,y,0]);
 const rows=intervals(data.detections[id].contours,p[1]);
 if(!rows.length)return [];
 return [rows[0][0],rows.at(-1)[1]].map(t=>(t-p[0])/v.scale);
}

// Modify both sides together. Bound observations near the ear and
// underside of the jaw, where clothes and locks can mask the skin.
export function registerSheets(data){
 for(const v of Object.values(data.views)){
  if(!/^(face|body)-[1345]$/.test(v.name))continue;
  const source=data.detections[v.name].contours;
  if(v.name==='body-1')v.palms=['left','right'].map(s=>{
   const markers=(data.detections[v.name].hands[s]||[]).filter(Boolean);
   if(markers.length<9)return null;
   const x=markers.map(p=>p[0]),y=markers.map(p=>p[1]);
   return [Math.min(...x),Math.max(...x),Math.min(...y),Math.max(...y)];
  });
  v.spans=Array.from({length:v.height},(_,i)=>intervals(source,i+.5));
  v.limits=[v.spans.findIndex(r=>r.length),v.spans.findLastIndex(r=>r.length)];
 }
}
export function faceShape(data){
 const {body,views,detections}=data,points=detections['face-1'].face;
 const v=views['face-1'],axis=body.vertices[294][0];
 const offsets=[];
 for(let y=1518;y<=1638;y+=4){
  const around=body.vertices.filter(p=>Math.abs(y-p[1])<5&&p[2]>27);
  if(!around.length)continue;
  const w=Math.max(...around.map(p=>Math.abs(p[0]-axis)));
  const d=Math.max(...around.map(p=>p[2]));
  const observed=[edges(data,'face-3',y)[1],-edges(data,'face-5',y)[0]].filter(n=>Number.isFinite(n)&&n>62);
  const front=edges(data,'face-1',y);
  if(!front.length||!observed.length)continue;
  offsets.push([y,limit((front[1]-front[0])*.49-w,-8,6),limit(mean(observed)-d,-8,8)]);
 }
 const dy=(index,mark)=>limit((project(v,body.vertices[index])[1]-points[mark][1])/v.scale,-6,6);
 const lip=dy(468,13),nose=dy(294,1);
 const sizes=Array.from({length:50},(_,i)=>{
  const y=1480+5*i,bounds=edges(data,'face-1',y);
  return limit((bounds[1]-bounds[0])*.5||82,48,85);
 });
 const vertices=body.vertices.map(p=>{
  const [x,y,z]=p,a=Math.abs(x-axis);
  if(y<1490||y>1665||z< -20)return p;
  let t=.16,dx=0,dz=0;
  for(const [h,b,c] of offsets){const k=bell((h-y)/9);t+=k;dx+=b*k;dz+=c*k}
  const cheek=limit((z-10)/32,0,1)*limit((a-25)/43,0,1);
  const muzzle=bell(a/29)*limit((z-76)/27,0,1);
  const max=sizes[Math.round((y-1480)/5)];
  const taper=limit((a-max*.72)/(max*.42),0,1);
  const shift=limit(a-57,0,18)*.13*taper;
  const ear=limit((a-50)/22,0,1)*bell((y-1582)/38)*bell((z-3)/42);
  const jaw=limit((a-30)/23,0,1)*bell((y-1536)/19)*limit((z+10)/30,0,1);
  return [x+Math.sign(x-axis)*(.18*cheek*dx/t-.5*shift+1.3*jaw-3*ear),
   y+muzzle*(lip*bell((y-body.vertices[468][1])/12)+nose*bell((y-body.vertices[294][1])/11)),
   z+.6*muzzle*dz/t];
 });
 return {...body,vertices,layer:'base'};
}

export function hairShape(data){
 const {role,views,detections}=data,v=views['face-1'];
 const top=limit(v.level+(v.height/2-Math.min(...detections['face-1'].contours.flat().map(p=>p[1])))/v.scale,1722,1790);
 const helmet=['guard','port-watch'].includes(role);
 const long=['doctor','senet','mair','medic'].includes(role);
 const curls=['daughter','senet','lookout','kez'].includes(role);
 const full=curls||role==='kade';
 const rows=[];
 for(let y=1510;y<=top+4;y+=4){
  const f=edges(data,'face-1',y),r=edges(data,'face-3',y),l=edges(data,'face-5',y);
  const width=(f[1]-f[0])/2;
  const back=mean([-r[0],l[1]]);
  const front=mean([r[1],-l[0]]);
  const avg=full?99:90;
  rows.push([limit(width||avg,78,130),limit(back||112,99,145),limit(front||110,98,130)]);
 }
 const scalp=(u,t)=>{
  const a=2*Math.PI*u,dx=Math.cos(a),dz=Math.sin(a);
  const end=helmet?1580+74*dz:1605+(dz>0?57:54)*dz+(full?-7:8)+
   (role==='kade'?14*dx:0)+4*Math.sin(a*7);
  const b=t*Math.acos((end-1608)/(top-1608)),y=1608+(top-1608)*Math.cos(b);
  const j=limit(Math.floor((y-1510)/4),0,rows.length-1);
  const [w,d,f]=[0,1,2].map(k=>mean(rows.slice(Math.max(0,j-4),j+5).map(r=>r[k])));
  const wave=helmet?0:(curls?3.6:1.65)*(Math.cos(24*a+4*b)+Math.sin(37*a-5*b)+.5*Math.sin(73*a+6*b));
  const radius=Math.sin(Math.min(Math.PI/2,b*1.22))*(1-.20*limit((1597-y)/65,0,1));
  const tuck=1-.17*limit((t-.95)*20,0,1)-.25*limit((1580-y)/56,0,1);
  const sx=helmet?105:curls?99:88;
  const width=limit(w,sx-7,sx+5);
  const depth=dz<0?limit(d,90,105):limit(f,117,123);
  const inner=Math.sqrt(Math.max(0,1-((y-1611)/120)**2));
  return [Math.max(radius*width*tuck,inner*(full?94:88))*dx*(1-.27*limit((1614-y)/66,0,1))+wave*radius*dx,
   y+wave*radius,Math.max(radius*depth*tuck,inner*(dz<0?86:130))*dz*(1-.37*limit((1610-y)/66,0,1))+wave*radius*dz];
 };
 const cap=grid(helmet?'Helmet':'Crown','hair','hair',144,60,scalp);
 const out=[cap];
 // Turn the hairline under towards the skull. A single open surface
 // leaves daylight under the hair when looking past the ear.
 out.push(grid('Hairline','hair','hair',144,6,(u,t)=>{
  const [x,y,z]=scalp(u,1);
  return [x*(1-.32*t),y+(y<1590?19:-4)*t,z*(1-.43*t)];
 }));
 if(!helmet){
  for(let i=0;i<(curls?94:66);i++){
   const u=i*.618034,phase=i*2.74;
   const a=curls?.012:.004;
   const points=Array.from({length:23},(_,k)=>{
    const t=k/22,b=.42+.55*t+.05*Math.sin(phase);
    const p=scalp(u+a*Math.cos(phase+10*t)+.024*t,b);
    return p.map((x,j)=>j===1?x+Math.sin(t*Math.PI)*1.8:x*(1+.023*Math.sin(t*Math.PI)));
   });
   out.push(cord('Lock '+i,'hair','hair',points,curls?1.05:.68));
  }
 }
 if(long){
  const high=role==='senet'||role==='mair';
  out.push(grid('Tied hair','hair','hair',84,46,(u,t)=>{
   const a=u*Math.PI*2,b=t*Math.PI,r=(high?59:46)+3*Math.sin(11*a+b*5);
   return [Math.cos(a)*r*Math.sin(b),(high?1685:1585)+r*Math.cos(b),-98+Math.sin(a)*r*Math.sin(b)];
  }));
 }
 return out;
}
