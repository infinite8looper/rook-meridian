import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {daughterArt} from './daughter-measure.mjs';
import {bell,ramp} from './daughter-knit.mjs';
import {coatCuff} from './daughter-coat.mjs';
import {localPlate,sub,unit} from './daughter-nails.mjs';

// Each tile belongs to daughter-01. Keep the tiny pink thumbnail
// windows apart from the cuff shade and deeper finger folds.
const samples={
 right:['body',923,394,17,15],left:['body',1545,395,15,13],
 pad:['rear',414,766,13,17],wrist:['rear',409,743,13,15],palm:['rear',139,747,13,16],
 thumb:['body',184,400,4,10],crease:['rear',404,781,5,10],
 rightNail:['body',188,423,4,3],leftNail:['body',318,419,4,5]
};
export function daughterHandMaps(){
 const art=readShirtArt(daughterArt);
 return Object.fromEntries(Object.entries(samples).map(([name,rect])=>{
  const [file,x,y,w,h]=rect;
  const mask=name.endsWith('Nail')?(r,g,b)=>r>161&&g>117&&r>b+19:(r,g,b)=>r>b+21&&r>g+14;
  const tile=pigmentIsland(art[file],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]],[],mask);
  const base=[0,0,0];
  for(let i=0;i<w*h;i++)if(!tile.distance[i])for(let c=0;c<3;c++)base[c]+=tile.rgb[i*3+c]/tile.count;
  return [name,{...tile,rect,base}];
 }));
}
const repeat=(x,n)=>Math.abs((x%(2*n)+2*n)%(2*n)-n);
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y),u=ramp(x-a),v=ramp(y-b);
 const sample=(i,j)=>{
  let seed=Math.imul(i,97891853)^Math.imul(j,4130561);
  seed=Math.imul(seed^(seed>>>13),1256767651);
  return ((seed^(seed>>>16))>>>0)/2147483648-1;
 };
 return (1-u)*((1-v)*sample(a,b)+v*sample(a,b+1))+u*((1-v)*sample(a+1,b)+v*sample(a+1,b+1));
}

function folds(digits,side){
 const out=[];
 for(const [key,d] of Object.entries(digits))if(key.startsWith(side)){
  for(const [j,p] of d.entries()){
   const axis=unit(sub(d[Math.min(3,j+1)],d[Math.max(0,j-1)]));
   out.push({p,axis,j,thumb:key.endsWith('thumb')});
  }
 }
 return out;
}
export function daughterHandDye(maps,skin,field){
 const beds=[folds(skin.digits,'right'),folds(skin.digits,'left')],sample=[0,0,0];
 return (m,x,y,z,light,rgb,i,shadow=true)=>{
  const s=x>0?1:-1,side=s===1?'right':'left';
  const a=Math.abs(x),depth=z+(s===1?0:15);
  const u=(x*.71+.31*y-.58*z),v=(y-.28*x+.33*z);
  const tint=noise(u*.142,v*.119),grain=noise(1.64*u,1.36*v),pore=noise(2.65*y+.74*z,2.46*z-.65*x);
  const occ=shadow?field.at(x,y,z):0;
  const shade=1-Math.min(.66,1.09*occ);
  if(m.kind==='nail'){
   const loc=localPlate(m.frame,x,y,z),map=maps[side+'Nail'];
   const {s:t,v:h,r}=loc;
   const shine=.132*bell((t+.21-.15*h)/.27)*bell((h+.12)/.58)+.006*Math.sin(31*t+.41*h);
   const edge=.155*ramp((h-.69)/.24);
   const glow=.093*bell((h+.81-.18*t*t)/.18);
   const rim=.16*ramp((r-.8)/.2);
   const lit=(.67+.42*light+shine+edge+glow-rim+.017*grain)*(.16+.84*shade);
   for(let c=0;c<3;c++)rgb[i+c]=map.base[c]*lit;
   return;
  }
  const inner=ramp((213-a-.24*(depth-78))/17);
  let joints=0,crease=0,fingertip=0,thumb=0;
  for(const {p,axis,j,thumb:isThumb} of beds[s===1?0:1]){
   const dy=y-p[1];
   if(Math.abs(dy)>22)continue;
   const dx=x-p[0],dz=z-p[2],r2=dx*dx+dy*dy+dz*dz;
   if(r2>434)continue;
   const t=dx*axis[0]+dy*axis[1]+dz*axis[2]+.21*tint;
   const weight=Math.exp(-r2/(j?145:235));
   if(isThumb)thumb=Math.max(thumb,weight);
   if(j===3){fingertip+=weight;continue}
   joints+=weight*bell((t+1.3)/(j?4.3:7.1));
   const line=t-(j?1.8:.45)-.022*dx*dz+.45*tint+.72*Math.sin(.19*dx+.36*dz+j);
   crease+=weight*((j?.61+.39*inner:.18+.55*inner)*bell(line/1.04)+(.15+.29*inner)*bell((line-2.14-.14*dz)/.69));
  }
  const radial=depth-79;
  const arc1=y-742-.10*radial-.006*radial**2;
  const arc2=y-759+.28*radial-.007*radial**2;
  const wrist=y-795+.083*radial+Math.sin(.18*depth);
  const palm=(bell(arc1/1.1)+.7*bell(arc2/1.32))*bell(radial/35);
  crease+=inner*(.99*palm+.4*bell(wrist/1.25));
  const skinMap=maps[side];
  pigmentAt(skinMap,repeat(.76*u+1.84*tint,skinMap.w-1),repeat(.79*v-tint,skinMap.h-1),sample);
  const wristMix=.46*ramp((y-766)/25);
  const contact=shadow?.29*bell((y-coatCuff(x,z))/7.3):0;
  const warmth=inner*.085*bell((y-741)/57);
  const lightness=(.43+.625*light+warmth+.024*tint+.025*grain+.019*pore-.13*crease+.097*joints)*shade*(1-contact);
  for(let c=0;c<3;c++){
   let value=skinMap.base[c]*.765+sample[c]*.235;
   value+=inner*.24*(maps.palm.base[c]-value)+wristMix*(maps.wrist.base[c]-value);
   value+=.43*Math.min(1,fingertip)*(maps.pad.base[c]-value)+.32*thumb*(maps.thumb.base[c]-value);
   value+=Math.min(.27,.215*crease)*(maps.crease.base[c]-value);
   value+=(c===0?9:-3)*(fingertip+.44*joints);
   rgb[i+c]=value*lightness;
  }
 };
}
