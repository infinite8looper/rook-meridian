import {marrFinish04} from './marr-groom.mjs';
import {marrPad,marrSample,marrPolygon} from './marr-material.mjs';
// Collar measurements in the same fitting frame as the Marr 03 shirt.
// Front point at about (194,475), button at (229,455), back roll near
// row 340 and lower edge at 380. The two profiles constrain the depth.
// Rows travel from the placket to the nape. Each row holds the hem,
// the crest of the roll and the point where it returns to the stand.
const cut=[
 [0,49,1435,74, 40,1466,77, 32,1461,68],
 [.055,54,1447,70, 45,1472,67, 38,1467,56],
 [.13,58,1461,59, 51,1482,50, 45,1475,46],
 [.22,63,1475,43, 57,1495,34, 50,1489,31],
 [.34,70,1480,22, 59,1505,16, 54,1500,14],
 [.46,74,1486,0, 62,1513,-3, 57,1508,-5],
 [.57,72,1491,-21, 60,1518,-21, 56,1515,-22],
 [.71,56,1498,-44, 48,1524,-44, 44,1520,-42],
 [.86,32,1501,-63, 28,1527,-58, 27,1522,-52],
 [1,0,1502,-70, 0,1529,-63, 0,1522,-54]
];
const {sin,cos,PI}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const bell=x=>Math.exp(-x*x);
const clamp=x=>Math.max(0,Math.min(1,x));
const sides=[[1,'Right'],[-1,'Left']];

export function collarPanel(s,u,v,section,offset=0){
 const row=section(cut,u);
 const [hx,hy,hz,x,y,z,ix,iy,iz]=row;
 const a=.67+u*(PI-.67);
 const bend=clamp(v/.76),back=clamp((v-.76)/.24);
 const roll=sin(PI*bend),t=sin(.5*PI*bend);
 // The point is turned away from the stand. An asymmetric crease and
 // bias at the front diminish to zero before the common centre seam.
 const front=bell(u/.21)*(1-u);
 const fold=roll*(1.35+1.04*sin(14*u+2*v)+front*1.12*sin(21*u+v));
 const curl=sin(PI*back);
 const lift=offset*cos(PI*back)+fold+.52*curl;
 const X=mix(mix(hx,x,bend**1.24),ix,back);
 const Y=mix(mix(hy,y,t),iy,back*back);
 const Z=mix(mix(hz,z,bend**1.65),iz,back);
 return [
  s*(X+sin(a)*lift)+.78*front*(1-v),
  Y+1.25*curl+offset*(.89*sin(PI*back)+.21*bend)+s*1.15*front,
  Z+cos(a)*lift+s*front*.85
 ];
}

export function marrCollar(kit,shirt,section){
 const {sew,edge}=kit;
 for(const [s,label] of sides){
  const panel=(u,v,r)=>collarPanel(s,u,v,section,r);
  const patch=(name,w,h,fn,flip=false)=>sew(label+' '+name,'shirt','shirt',w,h,fn,flip);
  const piping=(name,n,fn,r)=>edge(label+' '+name,'shirt','shirt',n,fn,r);
  patch('collar',76,30,panel,s<0);
  patch('inner collar',76,30,(u,v)=>panel(u,v,-1.16),s>0);
  patch('collar return',76,3,(u,v)=>panel(u,0,-1.16*v),s<0);
  patch('collar tip return',3,30,(u,v)=>panel(0,v,-1.16*(1-u)),s<0);
  const stand=(u,v,r=0)=>{
   const p=panel(u,1,r);
   const a=mix(.27,PI,u);
   const q=shirt(s*a,p[1]-30,r);
   return p.map((x,i)=>mix(q[i],x,v));
  };
  patch('inner stand',76,12,(u,v)=>stand(u,v,-.5),s>0);
  patch('collar stand',76,12,stand,s<0);
  piping('collar fold',76,t=>panel(t,.79),.76);
  piping('collar point',36,t=>panel(0,t,-.5),.72);
  piping('collar hem',76,t=>panel(t,0,-.45),.69);
  piping('collar stitching',88,t=>panel(t,.096,.22),.31);
  piping('point seam',26,t=>panel(.029,.096+.62*t,.22),.27);
  // Running stitch, with short spaces where the thread dives back in.
  const stitches={name:label+' collar stitches',kind:'thread',layer:'shirt',vertices:[],triangles:[]};
  for(let j=0;j<74;j++){
   for(let i=0;i<=4;i++){
    const u=(.87+j+i*.18)/76;
    for(const d of [-1,1]){
     const k=stitches.vertices.length;
     stitches.vertices.push(panel(u,.104+d*.006,.33+.16*sin(PI*i/4)));
     if(i&&d===1){
      const a=[k-3,k-1,k],b=[k-3,k,k-2];
      if(s<0){a.reverse();b.reverse()}
      stitches.triangles.push(a,b);
     }
    }
   }
  }
  kit.add(stitches);
 }
}

// Matched right and left profile sections. Bring the back of the
// neck forward under the nape. Lift the trapezius under the outer
// seam, blending back into the existing arm and below the sternum.
export function marrPosture([x,y,z]){
 if(y<=1300||y>=1555)return [x,y,z];
 const ease=t=>{const u=clamp(t);return u*u*(3-2*u)};
 const a=Math.abs(x);
 const back=ease((10-z)/69)*ease((151-a)/82)*ease((y-1385)/106)*ease((1555-y)/39)*(1-.36*bell((y-1525)/8));
 const crest=bell((a-127)/47)*ease((a-62)/37);
 const shoulder=ease((y-1300)/122)*ease((1520-y)/54);
 const base=ease((y-1435)/62)*ease((1555-y)/27);
 const side=base*ease((a-39)/22)*ease((93-a)/25);
 return [x-Math.sign(x)*2.9*side,
  y+shoulder*10.4*crest-5.1*back-2.3*side,
  z+16.1*back+2.5*bell(a/52)*ease((z-14)/27)*bell((y-1460)/44)*ease((1540-y)/24)];
}

// Each neck chart is eroded inside Marr's painted neckline. Background,
// hair and cloth are excluded before padding for bilinear filtering.
export function neckMaps(sheets,views){
 const bounds=[
  [1,[[194,333],[350,333],[353,378],[339,410],[321,436],[294,456],[279,481],[273,481],[256,457],[229,433],[208,407],[193,377]]],
  [3,[[158,317],[321,317],[314,377],[299,403],[288,402],[268,389],[226,363],[196,350],[158,335]]],
  [5,[[190,317],[341,317],[327,339],[298,350],[269,365],[241,384],[219,402],[211,401],[197,380]]]
 ];
 return bounds.map(([index,loop])=>{
  const mask=marrPolygon(loop),cell=views['face-'+index].cell;
  const {w,pixels}=sheets.face;
  for(let i=0;i<mask.length;i++)if(mask[i]){
   const j=4*((cell[1]+(i>>9))*w+cell[0]+(i%512));
   if(pixels[j]-pixels[j+1]<23||pixels[j+1]-pixels[j+2]<3)mask[i]=0;
  }
  const inner=mask.map((q,i)=>q&&mask[i-1]&&mask[i+1]&&mask[i-512]&&mask[i+512]?1:0);
  return marrPad(sheets.face,cell,inner);
 });
}

export function marrFinish05(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured){
 marrFinish04(meshes,pixels,surface,xyz,depth,w,h,sheets,views,textured);
 if(!textured||!sheets.face||!sheets.body||!sheets.rear)return;
 const [front,right,left]=sheets.marrNeck??=neckMaps(sheets,views);
 const shirt=meshes.some(m=>m.layer==='shirt'),vest=meshes.some(m=>m.layer==='jacket');
 const bell=x=>Math.exp(-x*x);
 const fade=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
 const fastened=meshes.some(m=>m.kind==='button');
 const color=[0,0,0];
 const flags=meshes.map(m=>({
  trimButton:m.name.startsWith('Shirt ')&&m.name.includes('button'),
  lip:m.name.endsWith('placket lip')||m.name.endsWith('placket edge'),
  outside:/ (collar|collar point|collar fold|collar hem|collar stitching|point seam)$/.test(m.name),
  inside:m.name==='Shirt facing'||/ (inner collar|inner stand|placket return|placket lining|collar return|collar stand)$/.test(m.name),
  shoulder:m.name.includes('shoulder topstitch')||m.name.includes('armhole piping'),
  centre:m.name.includes('centre back'),
  runningStitch:m.name.includes('collar stitches'),trim:m.name.includes('waistcoat facing')
 }));
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const x=xyz[i*3]-.55,a=Math.abs(x),y=xyz[i*3+1],z=xyz[i*3+2];
  if(y<1290||y>1540||a>220)continue;
  const j=i*4,m=meshes[surface[i]],part=flags[surface[i]];
  const near=fade(1290,1388,y);
  const grain=Math.sin(2.61*x+.28*y+.49*z+1.32*Math.sin(z*.83+y*1.72))*
    Math.sin(2.87*y-.91*z+.14*x+.83*Math.cos(1.39*x+.42*y));
  if(m.kind==='skin'&&a<95&&y>1390){
   const side=fade(17,55,a)*fade(56,14,z);
   const mask=fade(1390,1434,y)*fade(1538,1505,y)*fade(97,69,z)*fade(-47,-13,z)*fade(95,66,a);
   if(!mask)continue;
   const k=8000/(8000-z);
   color.fill(0);
   const u=271-1.605*x*k,v=191+1.605*(1614-y)*k;
   const l=front.distance[Math.max(0,Math.min(511,Math.floor(v)))*512+Math.floor(u)];
   const p=x>0?211+z*1.58:295-z*1.57,q=189+(1614-y)*1.57;
   const lateral=x>0?right:left;
   const r=lateral.distance[Math.min(511,Math.floor(q))*lateral.w+Math.floor(p)];
   const wf=.92*mask*(1-side)*fade(11,0,l),ws=.79*mask*side*fade(15,0,r);
   marrSample(front,u,v,color,wf);
   marrSample(lateral,p,q,color,ws);
   const under=shirt?.16*bell((a-49+.55*(1488-y))/9)*fade(1515,1450,y):0;
   for(let b=0;b<3;b++)pixels[j+b]=(pixels[j+b]*(1-ws-wf)+color[b])*(1-under+mask*.018*grain);
   continue;
  }
  const seam=bell((a-43-.34*(y-1448))/15)*bell((y-1453)/25)*fade(15,52,z);
  const shadow=bell((a-39-.42*(y-1451))/20)*bell((y-1453)/25)*fade(20,54,z);
  let gain=1;
  if(part.trimButton){
   let shade=1;
   if(m.name.includes('socket')||m.name.includes('slit'))shade=.46;
   else if(m.name.includes('binding'))shade=.69;
   else if(m.name.includes('bead'))shade=.71;
   else if(m.kind==='button')shade=(y>1434?.85:.84)+.14*Math.sin(x+y*.46)+.08*grain;
   else if(m.kind==='thread')shade=.94;
   for(let b=0;b<3;b++)pixels[j+b]*=shade*(1+.081*b);
   continue;
  }
  if(m.kind==='shirt'){
   if(part.outside){
    const linen=.033*Math.cos(y*1.48+z*.91+x*.16)+.027*Math.sin(z*.82+x*.55-y*.26);
    gain=1.015+.068*grain+linen-.078*bell((a-46)/4)*fade(42,69,z);
   }else if(part.inside){
    const backing=fade(27,66,z)*bell((y-1433)/40);
    gain=.71-.28*shadow+.061*grain+.17*backing+.07*Math.sin(y*.23+z*.20+x*.31);
   }else{
    const placket=fade(38,70,z)*bell((a-14)/9)*bell((y-1438)/38);
    const shade=vest?.22*bell((a-43-.33*(y-1430))/8)*fade(33,61,z):0;
    const contact=bell((x-24)/6.5)*bell((y-1448)/6.9)+bell((x+12)/6.9)*bell((y-1416)/6.6);
    gain=.98+.064*grain-.36*shadow-.18*seam+.12*placket-.64*shade+(part.lip?.12:0)
     -(fastened?.37:0)*contact;
   }
  }else if(m.kind==='vest'){
   const shoulder=bell((a-119)/77)*bell((y-1440)/53);
   const tuck=bell((a-66)/17)*bell((y-1484)/11);
   const bottom=bell((a-70)/17)*bell((y-1477)/17);
   const edge=bell((a-58-.32*(y-1450))/9)*bell((y-1454)/35);
   const groove=bell((a-3.3)/1.3)*fade(-23,-54,z);
   gain=1.04+.107*grain+.094*shoulder-.21*groove-(shirt?.38*edge+.34*seam+.12*tuck+.07*bottom:0);
   if(part.centre)gain*=1.17;
   if(z<0){
    const fall=fade(-26,-70,z);
    color.fill(0);
    marrSample(sheets.marr.vest,1.34*x+.07*y+.025*z,1.28*y-.22*x,color,1,true);
    const blend=.45*fall*near;
    for(let b=0;b<3;b++)pixels[j+b]=pixels[j+b]*(1-blend)+color[b]*blend;
   }
  }else if(part.runningStitch)gain=1.46;
  else if(part.shoulder)gain=.51;
  else if(part.trim)gain=.49;
  else continue;
  for(let b=0;b<3;b++)pixels[j+b]*=1+(gain-1)*near;
 }
}

// Two shallow dished buttons. The foot goes through the facing and
// the four thread sockets sit inside a rounded lip.
export function marrButtons({sew,edge},linen,gap){
 for(const high of [false,true]){
  const y=high?1450.5:1418;
  const u=high?gap(y)+.083:-.042;
  const [x,,z]=linen(u,y,4.8);
  const name=high?'Shirt collar button':'Shirt placket button';
  const turn=high?.36:-.19,tilt=high?.26:-.14;
  const frame=(a,b,h)=>{
   const v=b*cos(tilt)-h*sin(tilt),w=b*sin(tilt)+h*cos(tilt);
   return [x+a*cos(turn)+w*sin(turn),y+v,z-a*sin(turn)+w*cos(turn)];
  };
  const rows=[[.08,-2.1],[2,-2.1],[2,-.35],[4.7,-.35],[5.4,.31],
   [5.5,1.34],[5.2,1.95],[4.5,2.21],[4,2.02],[3.52,1.18],[2.6,.95],[.08,.95]];
  sew(name,'button','band',36,rows.length-1,(u,v)=>{
   const [r,d]=rows[Math.round(v*(rows.length-1))];
   return frame(r*cos(2*PI*u),r*sin(2*PI*u),d);
  });
  edge(name+' bead','buckle','band',40,t=>frame(4.46*cos(t*2*PI),4.46*sin(t*2*PI),2.14),.23);
  for(const a of [-1,1]){
   for(const b of [-1,1]){
    sew(name+' socket '+a+' '+b,'lace','band',16,3,(u,v)=>{
     const r=.81-.77*v;
     return frame(1.23*a+r*cos(u*2*PI),1.23*b+r*sin(u*2*PI),1+.04*v);
    });
   }
   edge(name+' cord '+a,'thread','band',12,t=>frame(mix(-1.23,1.23,t),a*mix(-1.23,1.23,t),
    .83+(.79+.21*a)*sin(PI*t)),.34);
  }
  // The buttonhole and its raised border belong to the cloth. They
  // stay on the shirt when the separate fastening layer is hidden.
  const hole=(t,d)=>{
   const h=high?y+1.9*t:y+6.7*t;
   const a=high?-(gap(h)+.057-.013*t):u;
   return linen(a+d,h,4.89);
  };
  edge(name+' slit','thread','shirt',12,t=>hole(t*2-1,0),.57);
  for(const j of [-1,1])edge(name+' binding '+j,'shirt','shirt',14,t=>hole(t*2-1,.008*j),.43);
 }
}
