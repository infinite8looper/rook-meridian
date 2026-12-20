import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {kezFinish} from './kez-finish.mjs';
export function kezDetail(sheet,views){
 const patch=(i,poly,holes=[],filter)=>pigmentIsland(sheet,views['face-'+i].cell,[poly],holes,filter);
 // Eyelid, crow's feet, lash line and lower fold only. Leave the opening
 // empty for independent eyeballs. The local geometry carries pigmented
 // skin through rotation, including the profile.
 const right=patch(1,[
  [192,187],[206,185],[218,183],[230,182],[243,183],[263,183],[269,185],[269,208],[242,217],[216,216],[193,206]
 ],[[[217,195],[225,189],[234,187],[240,188],[250,193],[257,197],[250,199],[239,200],[227,200],[220,198]]]);
 const left=patch(1,[
  [290,185],[304,183],[319,182],[332,182],[350,184],[365,188],[370,203],[357,214],[331,217],[294,211]
 ],[[[301,197],[315,191],[323,187],[333,187],[342,190],[350,196],[344,199],[333,200],[320,200],[309,199]]]);
 const neck=(r,g,b)=>r>64&&r>g+13&&r>b+20;
 const neckR=patch(3,[[176,302],[195,261],[205,269],[220,284],[237,313],[268,340],[285,359],[270,395],[235,375],[196,353],[163,338]],[],neck);
 const neckL=patch(5,[[231,358],[269,321],[296,278],[312,264],[322,282],[332,303],[354,321],[356,343],[329,349],[272,385],[248,399]],[],neck);
 return {right,left,neckR,neckL};
}

// The iris outline, pale sclera and narrow horizontal reflection follow
// Kez's own eye crops. A broader upper shadow keeps the cornea seated.
export function kezGaze(piece,x,y,S,out){
 const [cx,cy]=piece.vertices[0],dx=x-cx,dy=y-cy+.21;
 const smooth=(x,l,r)=>{
  const t=Math.min(1,Math.max(0,(x-l)/(r-l)));
  return t*t*(3-2*t);
 };
 const d=Math.hypot(dx,dy),theta=Math.atan2(dy,dx);
 const specular=107*Math.exp(-(((dx-.56*S)/2.65)**4+((dy-1.21)/.72)**2));
 const veins=Math.sin(43*theta+1.04*d)+Math.sin(69*theta-2.4*d);
 const iris=smooth(d,1.26,2.32)*(1-.63*smooth(d,4.34,5.72));
 const limbus=smooth(d,5.4,6.22);
 const upper=3.2-.021*dx*dx;
 const lower=-3.87+.011*dx*dx;
 const shade=(.99-.78*smooth(dy,upper-2.25,upper+.21))*(1-.34*smooth(dy,lower+1.4,lower-.38));
 const corner=smooth(d,8,12.24);
 const red=Math.max(0,-Math.sign(cx)*dx-8)/6;
 const tear=47*Math.exp(-(((dx+Math.sign(cx)*11.9)/1.24)**2+((dy+1.89)/.77)**2));
 for(let c=0;c<3;c++){
  const color=[22,14,8][c]+iris*([48,33,21][c]+5*veins);
  const sclera=[125,108,106][c]*(1-.55*corner)+[27,1,-5][c]*red;
  out[c]=(color+(sclera-color)*limbus)*shade+specular+tear;
 }
}

export function kezPolish(meshes,rgba,ids,xyz,depth,w,h,sheets,views,on,S,C){
 if(!on||!sheets.face)return;
 const detail=sheets.detail??=kezDetail(sheets.face,views);
 // Preserve the original curl and whisker shading exactly. Only run
 // that pass on fragments belonging to hair, with the full shadow set.
 const hairDepth=new Float32Array(depth.length);
 for(let i=0;i<depth.length;i++)if(depth[i]&&meshes[ids[i]].layer==='hair')hairDepth[i]=depth[i];
 kezFinish(meshes,rgba,ids,xyz,hairDepth,w,h,sheets,views,on,S,C);
 const maps=sheets.kez;
 const a=[0,0,0],b=[0,0,0],tex=[0,0,0],sub=[0,0,0];
 const smooth=(x,l,r)=>{
  const t=Math.min(1,Math.max(0,(x-l)/(r-l)));
  return t*t*(3-2*t);
 };
 const blend=t=>{for(let k=0;k<3;k++)a[k]+=t*(b[k]-a[k])};
 const front=views['face-1'];
 for(let i=0;i<depth.length;i++)if(depth[i]&&!hairDepth[i]){
  const piece=meshes[ids[i]],p=i*4;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],r=Math.abs(x+.93);
  const right=x>-.93,side=views[right?'face-3':'face-5'];
  const k=8000/(8000-z),l=8000/(8000-x*side.sin);
  const u=255.5+k*(front.center-256-front.scale*x),v=255.5+k*(front.level-y)*front.scale;
  const s=255.5+l*(side.center-256+side.scale*z*side.sin),t=255.5+l*(side.level-y)*side.scale;
  if(piece.kind==='eye'){
   kezGaze(piece,x,y,S,a);
   rgba[p]=a[0];rgba[p+1]=a[1];rgba[p+2]=a[2];
   continue;
  }
  const direct=rgba[p]/146;
  const dist=pigmentAt(maps.front,u,v,a);
  const distance=pigmentAt(right?maps.right:maps.left,s,t,b);
  const ear=smooth(r,63,71)*smooth(y,1549,1559)*smooth(y,1616,1606)*
   smooth(z,-27,-14)*smooth(z,29,17);
  const throat=smooth(y,1523,1486)*smooth(z,115,70);
  const sideWeight=smooth(r,36,60)*smooth(z,118,85);
  blend(sideWeight);
  const hidden=smooth(dist+(distance-dist)*sideWeight,4,14);
  if(hidden){
   pigmentAt(maps.front,212+8*Math.sin(.105*x+.06*z),222+5*Math.sin(.089*y+.032*z),b);
   blend(hidden);
  }
  // The back of the head is completely hidden in the paintings.
  // Never let frontal features shine through when the curls are hidden.
  const scalp=Math.max(smooth(z,44,5),smooth(y,1648,1681));
  if(scalp){
   const theta=Math.atan2(x,z)*5;
   const sampleX=210+7*Math.sin(theta+.031*y);
   const sampleY=222+5*Math.cos(.133*y+.039*z+theta*.8);
   pigmentAt(maps.front,sampleX,sampleY,b);
   for(let c=0;c<3;c++)b[c]=.22*b[c]+[109,73,53][c];
   blend(scalp);
  }
  const neck=Math.max(throat,smooth(z,62,28)*smooth(y,1588,1548));
  if(neck){
   const theta=Math.atan2(x,z+4);
   const U=theta/Math.PI*3,V=(y-1498)/38;
   const fold=a=>2*Math.abs(a-2*Math.floor((a+1)*.5))-1;
   pigmentAt(maps.throat,280+58*fold(U+.63),398+21*fold(V+.15),b);
   pigmentAt(maps.throat,280+61*fold(U+.17),397+20*fold(V+.64),sub);
   for(let c=0;c<3;c++)b[c]=.54*b[c]+.46*sub[c];
   const valid=pigmentAt(right?detail.neckR:detail.neckL,s,t,tex);
   const profile=smooth(r,29,56)*smooth(valid,12,1);
   for(let c=0;c<3;c++)b[c]+=profile*(tex[c]-b[c]);
   const frontDistance=pigmentAt(maps.throat,u,v,tex);
   const facing=smooth(z,9,57)*smooth(frontDistance,12,1);
   for(let c=0;c<3;c++)b[c]+=facing*(tex[c]-b[c]);
   blend(neck);
  }
  if(ear){
   pigmentAt(right?maps.earRight:maps.earLeft,s*.82+(right?205:301)*.18,t*.77+231*.23,b);
   blend(ear);
  }
  const lip=smooth(z,100,119)*smooth(r,26,17)*smooth(y,1528,1533)*smooth(y,1548,1543);
  if(lip){
   pigmentAt(maps.lips,u,302+(v-302)*.44,b);
   blend(lip);
  }
  const nostril=Math.exp(-(((r-10)/4.5)**2+((y-1568-.11*(r-10))/1.66)**2))*smooth(z,123,134);
  const seam=smooth(Math.abs(y-1539.8),1.85,.35)*lip;
  const q=r-30.9;
  const eyeWeight=smooth(r,8,15)*smooth(r,57,50)*smooth(z,73,88)*smooth(y,1594,1601)*smooth(y,1619,1613);
  if(eyeWeight){
   pigmentAt(right?detail.right:detail.left,u,v,b);
   blend(eyeWeight);
  }
  const ridge=smooth(z,72,98)*Math.exp(-(((y-1616.3-1.3*Math.sin(4*r/51))/3.8)**2))*smooth(r,8,17)*smooth(r,54,45);
  const upper=1612-.032*q*q-y;
  const lower=y-1604.41-.012*q*q;
  const opening=smooth(r,13,20)*smooth(r,47,42)*smooth(z,79,89);
  const lash=opening*Math.exp(-(((upper+.46)/1.12)**2));
  const line=opening*Math.exp(-(((lower+.45)/.58)**2));
  const shade=(.824+.201*direct)*(1-.32*ridge)*(1-.48*lash)*(1+.13*line)*(1-.23*sheets.contact(x,y,z))*(1-.65*nostril)*(1-.71*seam);
  const n=Math.sin(Math.floor(x*1.8)*12.9898+Math.floor(y*1.8)*78.233+Math.floor(z*1.8)*83.255)*43758.5453;
  const grain=(n-Math.floor(n)-.5)*12;
  for(let c=0;c<3;c++)rgba[p+c]=a[c]*shade+grain;
 }
}
