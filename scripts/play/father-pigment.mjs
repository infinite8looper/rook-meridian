import {pigmentAt,pigmentIsland} from './cast-islands.mjs';
import {strandAxes,strandLight} from './cast-strands.mjs';
import {senetContact} from './senet-pigment.mjs';

// Anchor the cheek, temple, helix, throat and hair to distinct parts
// of the father's paintings. No image of the eye goes on the eyelids.
export function fatherCharts(sheets,views){
 const skin=(r,g,b)=>r>50&&r-g>13&&g-b>3;
 const swatch=(i,p,holes=[],test=skin)=>pigmentIsland(sheets.face,views['face-'+i].cell,[p],holes,test);
 const face=swatch(1,[[162,177],[179,143],[197,129],[241,111],[288,100],[308,101],[329,124],[340,153],
  [354,198],[358,243],[358,283],[349,308],[334,323],[292,348],[274,355],[239,355],[211,343],
  [181,321],[167,303],[160,279],[157,232]],[
  [[169,189],[182,163],[209,156],[234,162],[246,176],[242,184],[207,180],[180,190]],
  [[271,176],[298,157],[326,156],[351,173],[349,189],[319,179],[277,184]],
  [[175,200],[199,183],[224,182],[243,202],[222,210],[193,211]],
  [[274,201],[293,182],[320,183],[340,199],[326,210],[297,209]],
  [[212,293],[241,280],[276,277],[307,293],[274,306],[241,305]]
 ]);
 const lip=swatch(1,[[216,292],[233,288],[250,280],[260,282],[269,279],[286,284],[306,292],
  [287,294],[270,303],[250,303],[229,295]],[],(r,g,b)=>r-g>7);
 const right=swatch(3,[[256,239],[270,235],[290,241],[303,211],[311,121],[337,107],[353,98],[373,127],
  [368,141],[332,158],[328,186],[366,198],[382,203],[401,216],[382,245],[381,291],[409,313],
  [408,335],[396,344],[354,338],[300,320],[264,291]]);
 const left=swatch(5,[[259,236],[240,232],[224,245],[200,189],[196,117],[168,93],[151,100],[132,128],
  [139,139],[181,160],[181,193],[136,202],[116,221],[129,244],[132,288],[101,317],
  [102,339],[127,347],[180,335],[234,311],[255,280]]);
 const earR=swatch(3,[[189,204],[193,195],[206,187],[218,185],[230,190],[235,210],[248,232],[254,258],
  [252,275],[239,278],[223,271],[205,253],[193,231]]);
 const earL=swatch(5,[[260,253],[266,230],[276,211],[281,196],[293,185],[306,185],[318,195],[321,213],
  [316,232],[300,255],[275,276],[264,274]]);
 const neck=swatch(1,[[185,335],[213,351],[245,360],[285,360],[342,329],[331,363],[302,411],
  [267,447],[249,428],[214,389],[192,364]]);
 const nape=swatch(4,[[171,293],[183,307],[192,321],[169,325]],[],(r,g,b)=>r>65&&r-g>17);
 const sideR=swatch(3,[[205,322],[227,290],[257,276],[286,315],[332,358],[306,413],[250,362]]);
 const sideL=swatch(5,[[207,397],[179,355],[224,325],[260,281],[291,293],[328,332],[269,369]]);
 const hairTest=(r,g,b)=>r<97&&b>=r-9;
 const wave=swatch(1,[[151,107],[192,60],[222,36],[287,25],[337,42],[350,72],[315,70],[240,87],[172,121]],[],hairTest);
 const back=swatch(4,[[165,97],[222,41],[313,32],[363,94],[351,210],[310,279],[214,282],[160,178]],[],hairTest);
 return {face,lip,right,left,earR,earL,neck,nape,sideR,sideL,wave,back};
}

export function fatherFlesh(p,views,x,y,z,light,out,tmp){
 const {abs,exp,sin,floor,max,min}=Math;
 const a=abs(x+.51),side=x>0;
 const ramp=(v,l,h)=>{const q=max(0,min(1,(v-l)/(h-l)));return q*q*(3-2*q)};
 const bell=u=>exp(-u*u);
 function read(map,id,k,edge,du=0,dv=0){
  if(k<=0)return;
  const v=views['face-'+id],f=8000/(8000-x*v.sin-z*v.cos);
  const u=f*(v.center-256+v.scale*(z*v.sin-x*v.cos)),w=f*v.scale*(v.level-y);
  const d=pigmentAt(map,255.5+u*v.rollCos-w*v.rollSin+du,255.5+u*v.rollSin+w*v.rollCos+dv,tmp);
  const t=ramp(d,edge,.3)*k;
  for(let c=0;c<3;c++)out[c]+=(tmp[c]-out[c])*t;
 }
 const noise=sin(floor(3.5*x)*26.13+floor(3.4*y)*63.31+floor(z*3.9)*21.43)*4919.33;
 const grain=noise-floor(noise)-.5;
 const pat=sin(.21*y+.59*z)*sin(.74*x+.063*y);
 pigmentAt(p.face,191+16*sin(.089*y+.044*z),241+16*sin(.078*x+.061*z+pat*.27),tmp);
 for(let j=0;j<3;j++)out[j]=tmp[j]*.31+[176,111,77][j]*.69;
 const forward=ramp(z,20,88),jaw=ramp(y,1491,1525);
 const cheek=ramp(a,29,64),ear=ramp(a,61,72)*ramp(z,46,23)*ramp(z,-34,-18)*ramp(y,1538,1563)*ramp(y,1648,1614);
 const sideWeight=max(cheek,1-forward)*ramp(z,-43,-2);
 read(p.nape,4,.6*ramp(z,2,-39),15);
 read(p.neck,1,(1-jaw)*ramp(z,0,34)*ramp(y,1447,1484),12);
 read(side?p.sideR:p.sideL,side?3:5,(1-jaw)*sideWeight,12);
 read(p.face,1,forward*jaw,13);
 read(side?p.right:p.left,side?3:5,sideWeight*jaw,13);
 read(side?p.earR:p.earL,side?3:5,ear,10);
 const lip=ramp(a,29,20)*bell((y-1552)/7.1)*ramp(z,97,117);
 read(p.lip,1,lip,4,0,1.05);
 const slit=bell((y-1551.42+.0014*a*a)/1.12)*ramp(a,27,22)*ramp(z,95,117);
 const u=a-31,v=y-1616.65;
 const orbit=ramp(z,62,87)*ramp(abs(u),20,11);
 const lid=bell((a-31)/16)*bell((y-1611)/6.4)*ramp(z,52,84);
 const fold=bell((v-7.88+.046*(u-1)**2)/.8)*orbit;
 const edge=bell((v-4.49+.037*(u-1.4)**2)/1.02)*orbit;
 const corner=bell((v+2)/3.64)*bell((abs(u)-12)/3.2)*ramp(z,57,89);
 const lower=bell((v+5.46-.01*(u-1)**2)/1.09)*orbit;
 const brow=bell((y-1630+.015*(a-30)**2)/5.9)*bell((a-33)/20)*ramp(z,43,79);
 const under=bell((y-1501)/18)*ramp(z,22,75)*ramp(z,124,96);
 const nape=ramp(z,22,-46)*ramp(y,1450,1545);
 const warmth=bell((a-47)/17)*bell((y-1596)/20)*forward;
 const tone=(.844+.179*light)*(1-.54*slit)*(1+.11*lid-.47*brow-.31*fold-.22*lower-.42*edge-.11*corner)*
  (1-.14*under-.23*nape-.04*warmth);
 for(let j=0;j<3;j++){
  const rose=lip*[14,5,8][j];
  out[j]=(out[j]+rose)*tone+grain*9+pat*1.8;
 }
}

export function fatherEye(out,x,y,z,S,C){
 const {hypot,exp,sin,atan2,min,max}=Math;
 const r=hypot(x,y),u=atan2(y,x);
 const blend=v=>min(1,max(0,v));
 const iris=blend((6.13-r)*1.84),pupil=blend((2.91-r)*2.22);
 const ring=exp(-((r-5.56)**2)*1.98);
 const fibres=(sin(54*u+3*r)+sin(97*u+.7*r)+sin(83*u-.75*r))*4;
 const lid=blend((y+5.99-.016*x*x)*.47);
 const roof=blend((5.26-y-.038*x*x)*.32);
 const shade=(.45+.5*roof)*(.94-.57*blend((r-7)/6))*(.48+.52*lid);
 const glint=exp(-1.4*((x-1.97*C-4*S)**2+(y-1.76)**2));
 const rim=exp(-1.62*((x+1.83-2.1*S)**2+(y-2)**2));
 const hue=61+fibres-24*ring-2.12*y;
 for(let c=0;c<3;c++){
  const pigment=(1-pupil)*(hue*[1,.605,.39][c])+pupil*(11+c);
  const white=[187,161,149][c]-3.85*max(0,r-8);
  out[c]=shade*(white*(1-iris)+pigment*iris)+(r<6?12:4)+178*glint+145*rim;
 }
}

export function fatherWaves(out,tmp,atlas,m,axes,x,y,z,S,C,light){
 const {abs,max,min,cos,sin}=Math;
 if(m.kind==='roots'){
  const q=abs(x*.71+z*.87),u=y-1495;
  pigmentAt(atlas.back,253+88*sin(.009*x+.017*z),155+66*cos(.021*u+.008*x+.012*z),out);
  pigmentAt(atlas.wave,245+67*sin(x*.015-z*.009),60+8*sin(.041*q+.081*u),tmp);
  const t=max(0,min(1,(z+14)/81));
  const part=z<-55?Math.exp(-(((y-1683+.53*(x-8)+.8*sin(x))/3.2)**2)-((x-8)/10)**2):0;
  for(let j=0;j<3;j++){
   const base=(out[j]*(1-t)+tmp[j]*t)*(.24+.11*light)+3;
   out[j]=base+part*([98,68,49][j]-base);
  }
  return;
 }
 strandLight(axes,x,y,z,S,C,tmp);
 const [key,rim,along]=tmp;
 const wave=m.kind==='wave',grey=m.silver||0;
 const base=wave?11+16*m.tone:m.kind==='brow'?33+34*m.tone:m.kind==='lash'?18+14*m.tone:98+31*m.tone;
 const strength=wave?(.29+.73*m.tone)*(.61+.39*along):.25;
 const shine=strength*(58*key+25*rim);
 for(let j=0;j<3;j++)out[j]=(base*(wave?[1,.955,1.06]:[1,.71,.55])[j]+shine+grey*78);
}

export function fatherFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured||!sheets.face)return;
 const atlas=sheets.father??=fatherCharts(sheets,views);
 const axes=sheets.axes??=new WeakMap();
 const cap=meshes.find(m=>m.kind==='roots');
 const shadow=cap?(sheets.rootShadow??=senetContact([cap])):null;
 const out=[0,0,0],tmp=[0,0,0];
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=meshes[ids[i]],p=4*i,x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],light=pixels[p]/128;
  if(m.kind==='skin'){
   fatherFlesh(atlas,views,x,y,z,light,out,tmp);
   if(shadow&&y>1500){
    const dim=.52+.48*shadow(x,y,z);
    for(let j=0;j<3;j++)out[j]*=dim;
   }
  }else if(m.kind==='mouth'){
   out[0]=64;out[1]=26;out[2]=23;
  }else if(m.kind==='eye'){
   const [a,b]=m.vertices[0];
   fatherEye(out,x-a,y-b,z,S,C);
  }else if(m.fibre||m.kind==='roots'){
   if(m.fibre&&!axes.has(m))axes.set(m,strandAxes(m));
   fatherWaves(out,tmp,atlas,m,axes.get(m),x,y,z,S,C,light);
  }else continue;
  for(let j=0;j<3;j++)pixels[p+j]=out[j];
 }
}
