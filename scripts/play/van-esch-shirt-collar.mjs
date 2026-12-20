import {bell,rise} from './van-esch-shirt.mjs';
import {tau,line} from './van-esch-shirt-panels.mjs';
import {depthField} from './cast-strands.mjs';

const mix=(a,b,t)=>a+(b-a)*t;
export function neckwear(g,skin){
 const {cloth,patch,stud,seam,front}=g;
 const rear=depthField({vertices:skin.vertices.map(([x,y,z])=>[x,y,-z]),triangles:skin.triangles},p=>p[1]>1300&&p[1]<1530&&p[2]>22);
 const shoulder=depthField({vertices:skin.vertices.map(([x,y,z])=>[x,z,y]),triangles:skin.triangles},p=>p[2]<1489&&p[2]>1280);
 const protect=(x,y,z)=>{
  const ahead=z>18?throat(x,y):-Infinity;
  if(z>18&&ahead>z-5)z=ahead+5;
  if(z<=18&&z>-55)y=Math.max(y,shoulder(x,z)+6);
  if(z<=-55)z=Math.min(z,-rear(x,y)-6);
  return [x,y,z];
 };
 const throat=depthField(skin,p=>p[1]>1320&&p[1]<1520&&p[2]>0);
 function shirt(u,v,t){
  const x=(u-.5)*(145+16*v),y=1350+139*v;
  const z=Math.max(32,throat(x,y))+5*t+2;
  return [x,y,z];
 }
 patch('Olive shirt','linen',48,48,shirt);
 stud('Shirt button',shirt(.5,.63,1),[0,0,1],6);
 for(const s of [-1,1]){
  const tip=(u,v,t)=>{
   const x=s*(5+43*u),y=1427+34*u+(37-16*u)*v;
   return [x,y,throat(x,y)+4+10*t+4*(1-u)];
  };
  patch('Shirt point','linen',20,18,tip,s<0);
 }
 // Raised foulard, dipping from the hair at the nape into the centre V.
 // Vary the front fall side to side so each fold carries across its mate.
 function paisley(u,v,t){
  const a=(u-.5)*tau,cs=Math.cos(a),sn=Math.sin(a),f=(1+cs)*.5;
  const b=bell(sn/.39)*rise(cs/.5);
  const y=mix(1475-162*f**3-46*b-43*rise(-cs),1518-33*f**3-79*b,v)+sn*7;
  const r=4.2*Math.sin(tau*(3.2*v+sn*.41+.073*Math.sin(7*a)))+1.2*Math.cos(11*a+18*v);
  const x=(mix(112-29*f,80,v)+r)*sn;
  const z=mix(14+cs*(96+25*f),4+cs*(78+4*f),v)+cs*r;
  return protect(x*(.958+.042*t),y,z*(.959+.041*t));
 }
 patch('Crossed paisley','silk',184,64,paisley);
 for(let i=0;i<3;i++){
  const fold=u=>paisley(u,.18+i*.3-.09*Math.sin((u-.5)*tau),1);
  seam('Foulard ridge',line(161,fold),1.8,'silk');
 }
 const tuck=(u,v,t)=>{
  const x=(u-.5)*(4+79*v),y=1261+95*v;
  return [x,y,mix(119-.27*(y-1261),139-.32*(y-1261)+2*Math.cos(13*u-3*v),t)];
 };
 patch('Paisley tuck','silk',38,22,tuck);
 // The collar stands higher on the nape. Its leading points break
 // forward over the lapel and carry the twin rows of topstitching.
 function stand(u,v,t){
  const a=1.04+(tau-2.08)*u,c=Math.cos(a),s=Math.sin(a),tip=rise(c/.53);
  const y=mix(1454-72*tip-33*rise(-c),1494-34*tip,v);
  const x=s*(mix(142+12*tip,92,v)-t*1.2+6*t);
  const z=c*mix(114,86,v)+tip*(32-14*v)+c*5*t;
  return protect(x*(.97+.03*t),y,z*(.959+.041*t));
 }
 patch('Turned collar','facing',136,24,stand);
 for(const v of [.06,.17,.9])seam('Collar stitch',line(150,u=>stand(u,v,1)));
 for(const s of [-1,1]){
  const lapel=(u,v,t)=>{
   const x=s*(1+67*v+u*(15+30*v));
   const y=1278+147*v-14*u-6*u*v;
   const base=front(x,y);
   const z=Number.isFinite(base)?base:throat(x,y)+16;
   return [x,y,mix(z-3,145-.321*(y-1278)-.118*Math.abs(x)+7*Math.sin(u*2.8),t)];
  };
  patch('Peaked lapel','facing',24,52,lapel,s<0);
  for(const u of [.07,.92])seam('Lapel seam',line(60,v=>lapel(u,v,1)));
  stud('Lapel pin',lapel(.54,.85,1),[s*.32,.28,1],5.9);
 }
}
