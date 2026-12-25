import {pigmentIsland,pigmentAt} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';

// Traces inside Senet's own revision 1 cells. The cheek tendrils and
// shadows, eyebrows, lips, nostrils and visible globes have separate edges.
export function senetIslands(sheets,views){
 const chart=(i,p,holes=[],test)=>pigmentIsland(sheets.face,views['face-'+i].cell,[p],holes,test);
 const warm=(r,g,b)=>r>86&&r-g>22&&g-b>4;
 const face=chart(1,[[238,144],[259,135],[282,133],[290,140],[304,149],[308,160],[321,171],
  [327,180],[341,196],[341,232],[338,251],[348,267],[349,297],[339,315],
  [305,346],[277,353],[245,345],[211,313],[218,294],[218,273],[212,251],
  [222,230],[222,207],[225,179],[232,157]],[
  [[201,181],[232,180],[265,193],[265,207],[243,204],[209,201]],
  [[284,195],[311,180],[338,178],[350,199],[315,201],[285,207]],
  [[201,206],[224,202],[242,204],[260,221],[258,227],[229,226],[210,222]],
  [[294,219],[311,203],[343,199],[353,217],[325,225],[294,225]],
  [[250,266],[304,266],[303,279],[272,281],[251,277]],
  [[240,302],[265,292],[290,291],[317,301],[316,313],[292,326],[268,328],[241,313]]
 ],warm);
 const mouth=chart(1,[[244,307],[261,301],[272,296],[279,298],[286,296],
  [302,302],[312,306],[297,315],[288,321],[273,322],[262,317]]);
 // The broad locks in each profile interrupt the cheek in different places.
 const right=chart(3,[[330,225],[338,218],[338,226],[338,233],[337,241],
  [345,253],[353,256],[353,270],[337,287],[332,287],[333,280],
  [334,272],[334,257],[330,244],[328,231]],[[[337,219],[344,225],[342,233],[336,233]]],(r,g,b)=>warm(r,g,b)&&r>125);
 const left=chart(5,[[179,194],[186,188],[202,216],[201,234],[196,239],
  [190,245],[211,264],[218,282],[215,294],[198,305],[172,291],[161,265],
  [165,246],[177,249],[187,267],[184,245],[174,234]],
  [[[177,246],[201,235],[194,275],[180,273]]],(r,g,b)=>warm(r,g,b)&&r>126);
 const rightEar=chart(3,[[246,204],[261,194],[269,192],[282,197],[285,219],
  [286,239],[284,254],[276,253],[252,236],[246,223]],[],(r,g,b)=>r>51&&r-g>15&&g-b>3);
 const leftEar=chart(5,[[244,217],[258,196],[274,191],[287,194],[296,202],
  [296,219],[285,239],[260,258],[248,253],[249,243],[247,234],[249,226]],
  [[[242,192],[265,199],[280,217],[283,238],[272,244],[270,224],[264,214],[242,210]],
   [[269,191],[276,191],[294,209],[293,215]],[[243,213],[262,210],[264,220],[243,220]]],
  (r,g,b)=>r>51&&r-g>15&&g-b>3);
 const throat=chart(1,[[211,332],[239,350],[277,358],[303,353],[335,332],
  [337,390],[324,427],[301,459],[269,479],[240,432],[212,383]],[],warm);
 const cheek=chart(1,[[303,232],[328,232],[332,268],[307,268]],[],warm);
 return {face,right,left,rightEar,leftEar,mouth,throat,cheek};
}

// Local charts are functions of the 3D surface, including in profile.
// Use the masked cheek to reconstruct skin where the head is obscured.
export function senetSkinLight(atlas,x,y,z,light,brows,out,swatch){
 const {abs,exp,max,min,sin,cos}=Math;
 const smooth=t=>{const v=max(0,min(1,t));return v*v*(3-2*v)};
 const bell=t=>exp(-t*t);
 const a=abs(x+1.37),u=a-30.57,v=y-1579.9;
 const triangle=(t,n)=>n-abs(abs(t)%(2*n)-n);
 const fade=(t,l,h)=>smooth((t-l)/(h-l));
 const mix=(m,h,r,k,d)=>{
  if(!k)return;
  const edge=pigmentAt(m,h,r,swatch);
  const weight=k*fade(edge,d,0);
  for(let c=0;c<3;c++)out[c]+=(swatch[c]-out[c])*weight;
 };
 // Break up repeated swatches without screen-space noise.
 const seed=sin(13.71*Math.floor(2.3*x)+42.23*Math.floor(2.2*y)+9.311*Math.floor(2.6*z))*4375.83;
 const pore=seed-Math.floor(seed)-.5;
 const broad=sin(.253*y+.114*x+.07*z)*sin(.28*z+.145*x);
 pigmentAt(atlas.cheek,303+triangle(.81*x+1.22*z+3*sin(y*.21),23),
  233+triangle(1.18*y+.43*z+.4*x+3*cos(z*.21),32),swatch);
 const freckles=bell((y-1548)/31)*bell((a-40)/20)*fade(z,32,82);
 const texture=swatch[0]-191;
 const forehead=bell((y-1614)/38)*fade(z,48,109);
 const fill=.67+.35*min(light,1.3)+.081*forehead;
 for(let c=0;c<3;c++)out[c]=([179,111,76][c]+(.11+.46*freckles)*texture+2.6*broad+6.4*pore)*fill;
 if(y<1370||a>130)return;
 const near=fade(z,47,87)*fade(a,68,40)*fade(y,1461,1492)*fade(y,1667,1627);
 if(near){
  // Portrait camera roll and residual alignment of the nose and mouth.
  const k=8000/(8000-z),ru=(20.2-1.336*x)*k,rv=(1548.488-y)*1.336*k;
  const h=255.5+.99981*ru+.01955*rv;
  const r=255.5-.01955*ru+.99981*rv+4.9*bell((y-1544)/14)*bell(a/16);
  mix(atlas.face,h,r,near*(1-.24*forehead),17);
 }
 const side=fade(a,35,58)*fade(y,1458,1493)*fade(1630-y,0,48)*fade(z,13,47);
 const k=8000/(8000-a),right=x>0;
 const h=255.5+(right?1.34*z-3:21-1.34*z)*k;
 const r=255.5+((1580-y)*1.34-(right?56:58.5))*k;
 mix(right?atlas.right:atlas.left,h,r,side*.68,11);
 const throat=fade(a,68,44)*fade(y,1395,1430)*fade(y,1492,1461)*fade(z,-5,34);
 mix(atlas.throat,276-1.34*x,359+(1471-y)*1.3,throat*.94,18);
 const ear=fade(a,54,69)*fade(z,-29,-6)*fade(z,45,25)*fade(y,1521,1537)*fade(y,1605,1580);
 mix(right?atlas.rightEar:atlas.leftEar,h,r,ear*.93,11);
 const socket=fade(z,71,98)*bell(u/22);
 const shade=.79+.242*light-.17*bell((y-1469)/13)*fade(z,-5,35);
 const neck=fade(y,1518,1474)*fade(y,1394,1418)*fade(a,124,54);
 const nape=fade(z,54,-10);
 const gain=1+(shade-1)*max(near,side,throat,ear)-.20*neck*nape-.17*ear*(1-light);
 for(let c=0;c<3;c++)out[c]=out[c]*gain+6.4*pore*max(near,side,ear,throat);
 if(z<63)return;
 if(v> -26&&v<34&&a>3&&a<64){
  const top=3.68-.024*(u-3.9)**2;
  const low=-5.13+.015*(u+2)**2;
  const arch=14.5+.25*u+.67*sin(.18*(u+4));
  const lashes=bell((v-top-.17)/1.54);
  const rim=bell((v-low+.38)/.67);
  const accent=bell((v-top-3.58)/.72);
  const foot=bell((v-low+2)/1.12);
  const inner=bell((u+13.4)/2.17)*bell((v+2.85)/1.86);
  const edge=fade(u,-17,-11)*fade(u,19,12);
  const tear=bell((v+7)/4)*bell(u/14);
  const shadow=bell((v-arch)/4.38)*bell(u/16);
  const value=(1-edge*(.69*lashes+.31*accent+.29*foot-.25*rim))
   *(1-.105*bell(v/8)-.52*inner-(brows?.68:.1)*shadow);
  for(let c=0;c<3;c++)out[c]+=socket*(out[c]*(value-1)-[2,10,7][c]*tear);
 }
 if(a>34||z<93||y>1560||y<1486)return;
 const nostril=bell((a-9.2)/4.45)*bell((y-1536.45+.14*(a-9))/1.38);
 const wing=bell((a-15.4)/1.25)*bell((y-1540)/4.4);
 const under=bell((y-1534)/2.8)*bell(a/13);
 const seal=1509.60+.55*bell(a/4)+.88*bell((a-19)/5);
 const d=y-seal;
 const span=fade(a,26.7,20.9);
 const lip=span*fade(z,100,114)*fade(d,10.7+1.92*bell((a-5)/3)-.35*a,
  6.6+2.1*bell((a-5)/4)-.31*a)*fade(d,-12.5+.365*a,-8.3+.34*a);
 mix(atlas.mouth,278-1.32*(x+1.37),306.8-d*1.24,lip*.95,5);
 const line=.29*bell((d+.5)/1.25)*span*fade(z,103,119);
 const corner=.17*bell((a-22)/3.5)*bell((d+.45)/2.14);
 const occlusion=1-.85*nostril-.32*wing-.15*under-line-corner;
 for(let c=0;c<3;c++)out[c]*=max(.14,occlusion)*(1+lip*(light-.9)*.13);
}

// A single view-dependent reflection over a fixed hazel iris. Orient
// the lid shadow by the temple side and illumination by the camera.
export function senetEye(out,dx,y,z,right,S,C){
 const {abs,hypot,exp,atan2,sin,cos,max,min,sqrt}=Math;
 const bell=t=>exp(-t*t),clamp=t=>min(1,max(0,t));
 const u=right?dx:-dx;
 const nx=dx/14.8,ny=y/14.2,nz=sqrt(max(.001,1-nx*nx-ny*ny));
 const angle=clamp(S*nx+C*nz);
 const k=.751*angle-sqrt(1-.751**2*(1-angle*angle));
 const step=max(0,z-13.7)/max(.13,.751*C-k*nz);
 const ax=dx+step*(k*nx-.751*S),ay=y+step*k*ny+.18;
 const d=hypot(ax,ay),theta=atan2(ay,ax);
 const pupil=clamp((2.41-d)/.6),iris=clamp((6.4-d)/.63);
 const fibre=sin(37*theta+1.8*sin(6*theta)+.49*d)+.6*cos(73*theta-.4*d);
 const ring=bell((d-4.34)/1.62)*(.91+.105*fibre)*(.95-.058*ay);
 const top=3.68-.024*(u-3.9)**2;
 const shadow=(.89-.32*bell((y-top)/2.59))*(1-.57*bell((u-13)/5)-.38*bell((u+12)/4));
 const glint=bell((dx-1.94-4*S)/1.12)*bell((y-1.51)/.58)
  +.55*bell((dx+1.56-3.9*S)/.75)*bell((y-1.06)/.49);
 for(let c=0;c<3;c++){
  const color=[24,16,14][c]+ring*[84,54,26][c];
  const disc=color*(1-pupil)+[10,8,7][c]*pupil;
  out[c]=shadow*(disc*iris+[159,134,124][c]*(1-iris))+171*glint;
 }
}

// Tapered triangular cross sections have no centre vertex. Use their
// centroids to reconstruct a tangent for the exact visible strand.
export function sectionAxes(m){
 const vertices=m.vertices.map((p,i,v)=>i%3!==1?p:p.map((n,j)=>(n+v[i-1][j]+v[i+1][j])/3));
 return strandAxes({vertices});
}

// Four masked charts for the dark roots and sunlit copper surfaces.
// Leave the two obliques out so a turn tests the measured volumes.
export function senetCurls(sheets,views){
 const trace=(i,points)=>{
  const valid=(r,g,b)=>r<152&&g<107&&b<90&&(r<72||r-g>17);
  return pigmentIsland(sheets.face,views['face-'+i].cell,[points],[],valid);
 };
 return [
  trace(1,[[112,127],[154,75],[197,56],[240,31],[278,22],[323,39],[371,77],
   [389,107],[393,151],[373,178],[362,142],[343,115],[313,99],[272,105],
   [246,108],[209,120],[181,153],[156,208],[136,182]]),
  trace(3,[[103,75],[175,34],[265,41],[336,59],[370,92],[326,128],
   [296,176],[268,180],[245,190],[231,224],[223,267],[191,269],
   [158,251],[117,210],[88,145]]),
  trace(4,[[139,144],[184,76],[228,41],[275,34],[324,40],[370,78],
   [395,130],[361,224],[340,258],[312,287],[264,295],
   [221,282],[191,239],[170,185]]),
  trace(5,[[161,85],[231,49],[335,33],[380,59],[425,116],[417,175],
   [389,224],[352,249],[309,268],[306,212],[286,182],[252,180],
   [232,170],[210,132]])
 ];
}

export function senetHairColor(charts,x,y,z,out,tmp){
 const {min,max,abs,sin}=Math;
 const smooth=t=>{const k=min(1,max(0,t));return k*k*(3-2*k)};
 const side=smooth((abs(x+1)-30)/41)*smooth((z+112)/48);
 const weights=[(1-side)*smooth((z+22)/55),side,(1-side)*(1-smooth((z+22)/55))];
 const scale=1.33;
 const noise=sin(.84*x+.29*y+.41*z+1.62*sin(.119*y));
 out.fill(0);
 for(let i=0;i<3;i++){
  const weight=weights[i];
  if(weight===0)continue;
  const u=i===0?275-scale*x:i===1?(x>0?253+scale*z:277-scale*z):263+scale*x;
  const v=i===0?212+scale*(1580-y):i===1?199+scale*(1580-y):209+1.35*(1580-y);
  const source=charts[i===1?(x>0?1:3):i];
  const d=pigmentAt(source,u+noise,v, tmp);
  const visible=smooth(1-d/14);
  for(let c=0;c<3;c++)out[c]+=weight*(tmp[c]*visible+([27,19,15][c]+noise*5)*(1-visible));
 }
}

export function senetFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const atlas=sheets.senet??=senetIslands(sheets,views);
 const hair=sheets.senetLocks??=senetCurls(sheets,views);
 const mass=meshes.filter(m=>m.section==='cap'||m.section==='tie');
 const shadow=mass.length?(sheets.contact??=senetContact(mass)):null;
 const strands=sheets.axes??=new WeakMap();
 const pigment=[0,0,0],swatch=[0,0,0],brows=meshes.some(m=>m.kind==='brow');
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],j=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2];
  if(m.kind==='skin'){
   senetSkinLight(atlas,x,y,z,pixels[j]/128,brows,pigment,swatch);
   if(shadow){
    const gain=shadow(x,y,z);
    for(let c=0;c<3;c++)pigment[c]*=gain;
   }
  }
  else if(m.kind==='eye'){
   const [cx,cy,tip]=m.vertices[0];
   senetEye(pigment,x-cx,y-cy,z-tip+16,cx>0,S,C);
  }else if(m.fibre){
   if(!strands.has(m))strands.set(m,sectionAxes(m));
   strandLight(strands.get(m),x,y,z,S,C,swatch);
   if(m.kind==='brow'){
    const value=19+m.tone*25+29*swatch[0]+13*swatch[1];
    pigment[0]=value; pigment[1]=value*.73; pigment[2]=value*.59;
   }else{
    const copper=m.tone**3;
    const line=swatch[0]*(24+m.tone*41)+swatch[1]*17;
    const glow=(.55+.45*swatch[2])*(.89+.11*Math.sin(.34*y+.57*x));
    pigment[0]=13+54*copper+line*(1+2.07*copper)*glow;
    pigment[1]=11+18*copper+line*(.85+.72*copper)*glow;
    pigment[2]=10+5*copper+line*(.68+.22*copper)*glow;
   }
  }else if(m.kind==='hair'){
   senetHairColor(hair,x,y,z,pigment,swatch);
   const gain=.75+.38*pixels[j]/48;
   for(let c=0;c<3;c++)pigment[c]=pigment[c]*gain+2;
  }else continue;
  for(let c=0;c<3;c++)pixels[j+c]=pigment[c];
 }
}

// Contact under Senet's swept edge and high tie. Use distances to her
// actual hair in rest space so the shadow leaves with the hair layer.
// Spread each sample over a 4-unit lattice and interpolate between cells.
export function senetContact(mass){
 const w=72,h=84,d=86,stride=w*h,values=new Float32Array(stride*d);
 const weights=Array.from({length:501},(_,i)=>.43*Math.exp(-i/66)+.15*Math.exp(-i/183));
 for(const section of mass)for(const [px,py,pz] of section.vertices){
  const x=px/4+36,y=(py-1440)/4,z=pz/4+46;
  for(let k=Math.ceil(z-5);k<=z+5;k++)for(let j=Math.ceil(y-5);j<=y+5;j++){
   const s=16*((j-y)**2+(k-z)**2);
   if(s>=500)continue;
   for(let i=Math.ceil(x-5);i<=x+5;i++){
    const q=k*stride+j*w+i,t=Math.round(s+16*(i-x)**2);
    if(t<500&&weights[t]>values[q])values[q]=weights[t];
   }
  }
 }
 return (px,py,pz)=>{
  const x=px/4+36,y=(py-1440)/4,z=pz/4+46;
  if(x<0||x>=w-1||y<0||y>=h-1||z<0||z>=d-1)return 1;
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),p=i+j*w+k*stride;
  const u=x-i,v=y-j,t=z-k;
  const row=q=>values[q]*(1-u)+values[q+1]*u;
  return 1-((1-v)*row(p)+v*row(p+w))*(1-t)-((1-v)*row(p+stride)+v*row(p+stride+w))*t;
 };
}
