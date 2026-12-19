// Rest-space pigment for Kade only. Swatch bounds are local to her own
// reference crops. Keep skin, hair, garment and gear lookups disjoint.
export function kadeFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,skin){
 if(!sheets.face||!sheets.body)return;
 const {abs,sin,cos,floor,min,max}=Math;
 const clamp=(x,l=0,h=1)=>max(l,min(h,x));
 const blend=(a,b,t)=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
 const hash=(a,b)=>{const q=sin(a*12.9898+b*78.233)*43758.5453;return q-floor(q)};
 const repeat=t=>abs(2*(t-floor(t)) - 1);
 function read(key,x,y){
  const [l,t]=views[key].cell;
  const {pixels:p,w}=key[0]==='f'?sheets.face:sheets.body;
  const i=floor(x),j=floor(y),q=((t+j)*w+l+i)*4;
  const a=x-i,b=y-j;
  const c=k=>(1-b)*(p[k]*(1-a)+p[k+4]*a)+b*(p[k+4*w]*(1-a)+p[k+4*w+4]*a);
  return [c(q),c(q+1),c(q+2)];
 }
 function swatch(key,l,t,r,b,u,v){
  return read(key,l+(r-l)*repeat(u/(2*(r-l))),t+(b-t)*repeat(v/(2*(b-t))));
 }
 // Use the measured joints on this hand, including the bend of the
 // terminal phalanx, for nail beds, cuticles and knuckle creases.
 const fingers=Object.entries(meshes[0]?.digits||{}).map(([id,[root,mid,end,tip]])=>{
  const unit=a=>{const n=Math.hypot(...a);return a.map(x=>x/n)};
  const cross=([a,b,c],[i,j,k])=>[b*k-c*j,c*i-a*k,a*j-b*i];
  const longitudinal=unit(tip.map((x,j)=>x-end[j]));
  const sign=Math.sign(tip[0]),thumb=id.endsWith('thumb');
  const lateral=unit(cross(longitudinal,thumb?[-.22*sign,0,1]:[sign,-.44,.15]));
  return {longitudinal,lateral,out:cross(lateral,longitudinal),root,mid,end,tip,
   width:thumb?5.6:id.endsWith('pinky')?3.8:4.45};
 });
 function hand(x,y,z){
  const mark=swatch('body-1',146,358,159,377,.67*x+.47*z,.73*y);
  let base=blend([165,111,85],mark,.61);
  for(const {longitudinal,lateral,out,root,mid,end,tip,width} of fingers){
   if(x*tip[0]<0)continue;
   const dot=(p,d)=>(x-p[0])*d[0]+(y-p[1])*d[1]+(z-p[2])*d[2];
   const d=-dot(tip,longitudinal),a=dot(tip,lateral),h=dot(tip,out);
   if(d>-2&&d<18&&h>1&&h<12){
    const contour=(a/width)**2+((d-7.2)/6.55)**4;
    if(contour<1.22)return blend([152,97,78],d<2.3?[210,173,146]:[188,128,109],clamp((1.18-contour)*4));
   }
   for(const p of [root,mid,end]){
    const r=Math.hypot(x-p[0],y-p[1],z-p[2]);
    if(r>15)continue;
    const next=p===root?mid:p===mid?end:tip;
    const axis=next.map((x,j)=>x-p[j]);
    const along=dot(p,axis)/Math.hypot(...axis);
    const fold=clamp(1-abs(along+.66*sin(a*.4))/1.36);
    base=blend(base,[117,57,46],(.105+.185*fold)*clamp((15-r)/8));
   }
  }
  return base;
 }
 function pigment(x,y,z){
  const a=abs(x-1.68);
  if(y<1410){
   if(a<162||y>903||y<690)return [36,40,48];
   return hand(x,y,z);
  }
  const neck=swatch('face-1',219,356,302,394,x*1.45+z,y*1.46+.6*z+.47*x);
  if(y<1498||z< -15)return neck;
  const k=8000/(8000-z);
  const u=267.2-1.5627*(x-1.68)*k;
  const v=255.5+(1575.416-y)*1.5627*k;
  const cheek=swatch('face-1',288,232,341,267,x*1.6-z*.27,y*1.6);
  const top=clamp((y-1628)/26),jaw=clamp((1534-y)/25);
  const width=min(87-55*top,81-.47*max(0,v-270)-.58*max(0,v-317));
  const inside=clamp((width-abs(u-267))/15)*clamp((350-v)/12)*clamp((v-129)/8);
  const face=blend(blend(cheek,neck,jaw*.58),read('face-1',clamp(u,173,361),clamp(v,125,352)),inside);
  const right=x>0;
  const sx=right?206+1.44*z:338-1.49*z,sy=(right?256:248)+(1571-y)*1.46;
  const side=read(right?'face-3':'face-5',clamp(sx,right?212:170,right?370:326),clamp(sy,186,306));
  const ear=clamp((a-58)/10)*clamp((59-z)/17)*clamp((1610-y)/12)*clamp((y-1552)/15);
  const lateral=clamp((96-z)/25)*clamp((y-1512)/20)*clamp((1624-y)/26)*clamp((z-32)/27);
  const hinge=clamp((y-1510)/19)*clamp((1560-y)/22)*clamp((a-20)/28);
  const mandible=read(right?'face-3':'face-5',right?298+z*.59:246-z*.63,288+clamp((1545-y)*.72,-18,26));
  const jawTint=blend(face,mandible,hinge*.8);
  return blend(blend(neck,jawTint,clamp((z+8)/46)*clamp((y-1499)/22)),side,max(ear,lateral));
 }
 function fibres(x,y,z){
  const u=266-1.55*x,v=256+(1575-y)*1.56;
  // Blend at the temple and crown. Feather every edge into an interior
  // lock so an entire row never inherits a single edge texel.
  const side=x>0,flow=7*sin(.041*x+.036*z+.024*y);
  const p=swatch('face-1',153,86,220,147,1.24*x+1.1*z+flow,1.1*y+.48*z-.38*x+flow);
  const gloss=swatch('face-3',158,64,345,152,1.1*x+1.7*z+.5*y,1.54*y+.42*z+.24*x+flow);
  const crown=blend(p,gloss,.44);
  const near=read('face-1',clamp(u,134,369),clamp(v,39,188));
  const fringe=clamp((z-55)/36)*clamp((u-132)/26)*clamp((365-u)/37)
   *clamp((v-38)/30)*clamp((128+.59*(236-u)-v)/19);
  const back=read('face-4',clamp(257+x*1.5,155,369),clamp(v,45,275));
  const nape=clamp((-z-21)/44)*clamp((72-abs(x))/13)*clamp((v-44)/21)*clamp((277-v)/27);
  const a=side?232+1.47*z:305-1.46*z;
  const profile=read(side?'face-3':'face-5',clamp(a,124,383),clamp(v,55,202));
  const mask=side?clamp((190-v)/32):clamp((103+.48*(a-187)-v)/32);
  const t=clamp((abs(x)-47)/30)*clamp((v-54)/27)*mask
   *clamp((a-127)/43)*clamp((381-a)/34);
  return blend(blend(blend(crown,back,nape),profile,t),near,fringe);
 }
 const metal={ink:[38,43,63],rivet:[135,130,122],scored:[99,78,65],lining:[22,21,26],
  rubber:[33,29,32],brass:[113,93,78],lace:[85,66,55],piping:[87,70,65]};
 function dye(m,x,y,z,grain){
  const style=m.finish;
  // A worn overdyed twill with edge abrasion and weave on two scales.
  const a=abs(x),sleeve=m.layer==='jacket'&&/sleeve|utility|cuff/.test(m.name);
  const leg=m.layer==='trousers'&&!m.name.includes('seat');
  const axis=sleeve?clamp(226-(y-880)*.102,157,226):leg?clamp(139-(y-250)*.082,84,139):0;
  const cy=sleeve?clamp(34-(y-880)*.15,-33,34):leg?-37*clamp((620-y)/155):0;
  const arc=Math.atan2((a-axis),z-cy)*(sleeve?42:leg?66:108);
  const u=.68*arc+sin(y*.04)*2+sin(.028*arc-.013*y)*6+(x<0?23:0),v=y*.55+3*sin(arc*.09);

  if(style==='ceramic'){
   const p=swatch('face-3',157,452,248,482,(a+z*.39)*1.06,v*2.54);
   const chip=hash(floor(u*1.1),floor(v*.9));
   return blend(p,[58,48,51],chip<.025?.66:.045);
  }
  if(metal[style])return metal[style];
  if(style==='leather')return swatch('face-4',214,461,291,482,u*1.71,v*1.8);
  if(style==='boot')return swatch('body-3',113,625,133,665,u,v);
  const patch=style==='denim'?
   swatch('body-1',207,371,232,430,u,v):
   sleeve?swatch('body-1',154,244,173,282,u,v):
   swatch('face-4',227,406,269,444,2*u,2*v);
  const scuff=swatch('body-1',216,223,233,292,u*.76+grain,v*.57);
  const dust=clamp((scuff[0]-52)/47)*.31;
  return blend(blend(patch,scuff,.14),[129,105,87],dust);
 }
 for(let i=0;i<w*h;i++){
  if(!depth[i])continue;
  const k=4*i,m=meshes[ids[i]],x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  const body=m.layer==='base',hair=m.layer==='hair',style=m.finish;
  if(body&&!skin)continue;
  const ref={body:128,hair:119,eye:167,hardware:237,thread:170,cloth:67}[m.kind];
  const light=pixels[k]/ref,grain=hash(floor(x*2.9+z*1.76),floor(y*3.17+z*.9))-.5;
  let value,tint;
  if(body){
   tint=pigment(x,y,z);
   const face=clamp((y-1470)/38);
   const jaw=clamp((y-1495)/9)*clamp((1536-y)/13)*clamp((z-18)/24)*clamp((97-z)/28);
   value=.38+.7*light+face*(.46-.52*light)+grain*.038-jaw*clamp(.93-light)*.48;
  }else if(hair){
   tint=fibres(x,y,z);
   value=.38+.57*light+grain*.18+(style==='wisp'?.12:0);
  }else{
   tint=dye(m,x,y,z,grain);
   const bright=['rivet','brass'].includes(style);
   const fibre=sin(y*4-x*2+z*2.2)*.052;
   value=.22+.9*light+grain*.28+fibre+(bright?.4*light**8:0);
  }
  // Soft contact shading around raised seams and overlapping equipment.
  let shadow=0;
  const here=1/depth[i];
  for(const d of [1,3,6])for(const j of [i-d,i+d,i-w*d,i+w*d]){
   if(!depth[j]||ids[j]===ids[i]||(hair&&meshes[ids[j]].layer==='hair'))continue;
   const step=here-1/depth[j];
   if(step>1&&step<52)shadow+=.085*(1-step/60);
  }
  for(let c=0;c<3;c++)pixels[k+c]=tint[c]*value*(1-min(.44,shadow));
 }
}
