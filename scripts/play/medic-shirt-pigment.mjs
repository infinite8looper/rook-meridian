import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Independent samples on the medic's two standing sheets. Coordinates
// are relative to the cell, including the 543 px wide rear artwork.
export function medicSwatches(sheets,views){
 const box=(x,y,r,b)=>[[x,y],[r,y],[r,b],[x,b]];
 const area=(id,loops,test,holes=[])=>pigmentIsland(sheets[id.split('-')[0]],views[id].cell,loops,holes,test);
 const neutral=(r,g,b)=>r>66&&r>b+11&&r<g+29;
 const green=(r,g,b)=>r>37&&r<159&&r<g+13&&r>b+6;
 const orange=(r,g,b)=>r>g+35&&r>b+47;
 return {
  chest:area('body-1',[[[192,157],[229,136],[245,145],[244,289],[212,289],[210,222]],
   [[258,141],[271,136],[308,159],[292,226],[290,290],[258,290]]],neutral,[box(261,159,311,183)]),
  back:area('body-4',[[[123,155],[216,155],[211,250],[219,288],[121,288],[130,233]]],neutral,
    [box(155,151,188,184),box(166,181,176,289)]),
  weave:area('rear-1',[[[208,355],[299,356],[314,496],[322,539],[206,537],[212,459]]],neutral),
  cap:area('rear-1',[[[170,285],[218,249],[240,229],[299,229],[363,262],[338,294],[261,283],[203,289]]],green),
  gusset:area('body-2',[[[193,204],[207,225],[207,284],[191,286],[183,270],[188,247]]],green),
  sleeve:area('rear-1',[[[344,317],[374,265],[389,272],[422,473],[446,620],[410,626],[372,542],[349,414]]],neutral),
  cuff:area('rear-1',[[[410,634],[448,626],[454,656],[421,665]]],neutral),
  arm:area('body-3',[[[150,160],[170,138],[195,145],[196,260],[207,320],[177,331],[151,267]]],neutral),
  stand:area('rear-1',[[[241,195],[257,189],[292,194],[322,209],[331,226],[296,214],[240,214]]],neutral),
  band:area('rear-1',[[[212,547],[335,549],[340,575],[203,575]]],neutral),
  tape:area('body-1',[box(248,158,254,289)],(r,g,b)=>r<108&&r-b<27),
  slider:area('body-1',[box(247,133,256,149)],(r,g,b)=>r-b<19),
  under:area('body-1',[box(245,122,260,132)],(r,g,b)=>r<109&&r-b<19),
  badge:area('rear-1',[box(223,304,255,344)],orange),
  pipe:area('body-1',[[[266,164],[306,168],[307,176],[266,170]]],orange),
  cross:area('rear-1',[box(235,311,242,336),box(227,320,251,327)],(r,g,b)=>r>136&&r<g+31)
 };
}

export function dyeMedicShirt(parts,rgba,ids,xyz,depth,width,height,sheets,views){
 const maps=sheets.medicUniform??=medicSwatches(sheets,views);
 const {abs,min,max,exp,sin,cos,atan2,floor}=Math;
 const tile=(t,w)=>abs(t-2*w*floor(.5+t/(2*w)));
 const sat=t=>min(1,max(0,t)),bell=(t,w)=>exp(-((t/w)**2));
 const colour=[],aux=[],fibres=[];
 const at=(id,x,y)=>pigmentAt(maps[id],x,y,colour);
 // A resting point keeps its texels as the review camera turns.
 function source(id,key,x,y,z,weight,radius){
  const v=views[id],q=8000/(8000-x*v.sin-z*v.cos);
  const u=v.width/2+(v.center-v.width/2+v.scale*(z*v.sin-x*v.cos))*q-.5;
  const t=v.height/2+v.scale*(v.level-y)*q-.5;
  const d=pigmentAt(maps[key],u,t,aux);
  const f=weight*sat(1-d/radius);
  for(let i=0;i<3;i++)colour[i]+=f*(aux[i]-colour[i]);
 }
 function grain(x,y){
  const u=221+tile(x,75),v=368+tile(y,159);
  pigmentAt(maps.weave,u,v,fibres);
  const mid=fibres[0];
  pigmentAt(maps.weave,u+1.2,v-1.8,fibres);
  const hi=fibres[0];
  pigmentAt(maps.weave,u-1.2,v+1.8,fibres);
  return max(-19,min(19,mid-.5*(hi+fibres[0])));
 }
 for(let i=0;i<depth.length;i++){
  if(!depth[i])continue;
  const m=parts[ids[i]];
  if(m.layer!=='jacket')continue;
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2],a=abs(x),k=4*i;
  const lum=rgba[k]/128,kind=m.kind;
  const d=y-981+4.3*cos(.018*x)-1.83*sin(.043*z+.02*x);
  const cut=z<0?1383-29*(x/169)**2:1460-86*(a/166)**.96;
  const side=101+35*sat((y-1175)/141)**1.45+6*bell(y-1030,62)+15*sat((37-z)/51);
  const u=sat((y-1263)/143),cap=149+13*u-6.8*sin(Math.PI*u);
  const diagonal=sat((a-106)/53)*sat((y-1252)/120);
  const arm=a>cap+38*sat((1240-y)/198)-10*diagonal*sat((59-z)/55);
  const edge=bell(y-cut,4)*sat((a-39)/42);
  const yoke=!arm&&y>cut;
  const panel=!arm&&a>side&&y<1324;
  const relief=sin(.038*x+.097*y+.032*z)+.46*sin(.083*z-.062*y);
  const turbulence=.19*sin(.117*z+.132*x)+.081*sin(.28*y);
  const grainy=grain(.46*x+.71*z+.29*y,.79*y-.137*x+.09*z);
  const f=sin(47.41*x+23.17*y+88.15*z)*3275.42;
  const speck=f-floor(f)-.5;
  let gain=.71+.342*lum,wear=.82*grainy+11.7*speck;
  if(kind==='linen'&&d<45&&!arm||kind==='rib'||kind==='ribEdge'){
   const small=kind!=='linen';
   const p=small?atan2(a-239,z-35)*31:atan2(x,z-12)*157;
   const h=small?y-892+.132*(a-241)-.167*(z-36):d;
   if(small)at('cuff',420+tile(.72*p,24),635+tile(h*.49,21));
   else at('band',217+tile(.7*p,111),550+tile(.5*h,23));
   gain*=.954+.057*cos(.93*p+.067*h+.72*sin(.109*x)+turbulence)-.24*bell(h-8,1.1)-.21*bell(h-37,1.3);
   gain*=1+.101*bell(h-12,1.1)*sin(.94*p)+.083*bell(h-34,1.7)*cos(1.08*p)+.027*relief;
   if(kind==='ribEdge')gain*=.75;
  }else if(kind==='stand'){
   const h=1522-.33*z-27*sat(z/49)*bell(x,23)-y;
   at('stand',255+tile(.56*x+.36*z+.15*y,52),196+tile(.36*h+.047*x+.073*z,16));
   gain*=1+.098*bell(h-9,1.33)*sin(1.29*x+.883*z)+.073*cos(.139*x+.094*z+.22*h);
   gain*=1-.17*bell(h-30,2.6)+.049*relief;
   gain*=1-.092*bell(h-12,1.2)+.073*bell(h-15,1.09);
   wear+=.55*grainy;
   gain*=1+.069*cos(.291*h+.041*z+.023*x)-.36*bell(h-5.1,1.14)+.14*bell(h-8.3,1.9);
   gain*=1-.17*bell(h-34,1.28)+.103*bell(h-37,1.4)*cos(.86*x+.92*z);
  }else if(kind==='linen'){
   // Broad neutral sleeve interiors replace unavailable projections.
   // Avoid importing the dark waist folds at shoulder height.
   at('arm',159+tile(.41*x+.23*z+.16*y,32),162+tile(.34*y+.13*x+.11*z,77));
   pigmentAt(maps.weave,215+tile(.38*x+.19*z,25),360+tile(.35*y+.22*x+.13*z,82),aux);
   for(let j=0;j<3;j++)colour[j]=.44*aux[j]+.56*colour[j];
   if(yoke){
    at('cap',246+tile(.46*x+.21*z,78),237+tile(.55*y+.18*x,37));
    source('rear-1','cap',x,y,z,.57,17);
    gain*=.939-.235*edge+.053*cos(.05*y+.072*z+.061*x)+.061*relief;
    gain*=1-.127*bell(a-cap,3.21);
    wear+=.47*grainy;
    gain*=1+.108*bell(y-cut-6.8,1.24)*cos(1.22*x+.51*z);
   }else if(panel){
    at('cap',248+tile(.23*z+.21*x,73),236+tile(.12*y+.061*x,38));
    pigmentAt(maps.gusset,191+tile(.19*z+.069*y,13),232+tile(.38*y+.14*x+.066*z,49),aux);
    for(let j=0;j<3;j++)colour[j]=.48*colour[j]+.52*aux[j];
    gain*=.951+.073*relief;
    if(z<0)gain*=1-.27*bell(a-side,4.14)+.152*bell(a-side-6,1.62)*cos(1.31*y+.36*z);
    gain*=1.03-.32*bell(a-side,4);
   }else if(arm){
    source('rear-1','sleeve',a,y,z,.75,5);
    source('body-3','arm',a,y,z,.64*sat((z+64)/87),5);
    const fold=.116*y-.057*a+.066*z+sin(.047*z);
    const rip=.179*y+.087*z+.09*x;
    gain*=1+.058*sin(.094*x+.072*z-.025*y)+bell(y-1103,82)*(.11*sin(fold)-.063*cos(fold));
    gain*=1-.163*bell(y-935,5)+.098*bell(y-964,41)*sin(rip)-.193*sat((204-a)/63);
   }else{
    const front=z>25;
    source(front?'body-1':'body-4',front?'chest':'back',x,y,z,.72,6);
    if(!front)gain*=1-.084*bell(y-1312,2.28)*bell(a,25);
    gain*=1-.111*bell(a-cap,7)-.116*bell(a-124,16)*bell(y-1294,97);
    if(front)gain*=1-.25*bell(a-9,4.7);
    else gain*=1-.17*bell(a,1.87);
    gain*=1+.12*bell(y-1042,32)*sin(.195*x+.022*y)-.091*bell(y-1086,77)*cos(.116*y+.074*a+.24*sin(.04*z));
   }
  }else if(kind==='cross'||kind==='patch'||kind==='burnt'){
   if(kind==='cross')at('cross',236+tile(.47*x,4),313+tile(.48*y,20));
   else if(z<0)at('badge',224+tile(.53*x,28),306+tile(.56*y,36));
   else at('pipe',267+tile(.39*x,36),165+tile(.34*y,6));
   gain*=kind==='burnt'?.78:1.032;
   wear*=.67;
  }else if(kind==='under'){
   at('under',246+tile(.62*x,12),123+tile(.24*y,7));
   gain*=.95+.117*cos(1.14*x);
   wear*=.4;
  }else if(kind==='slider'||kind==='teeth'||kind==='track'){
   if(kind==='slider')at('slider',248+tile(.6*x,6),135+tile(.69*y,12));
   else at('tape',248+tile(.75*x,5),162+tile(.52*y,120));
   gain=.43+.58*lum;
   if(kind==='teeth')gain*=1.27+.65*sin(1.42*y+.81*x);
   if(kind==='slider')gain*=m.name.includes('Snap')?1.89:1.59;
   wear*=.39;
  }else{
   at('band',214+tile(.64*x+.41*z,114),548+tile(.67*y,24));
   if(kind==='welt')gain*=.52+.26*lum;
   if(kind==='stitch')gain*=1.114+.286*cos(.929*x+1.31*y+.76*z);
   if(panel||yoke||kind==='olive')gain*=.757;
   if(kind==='lining'||kind==='shadow')gain*=.462;
  }
  for(let j=0;j<3;j++)rgba[k+j]=colour[j]*gain+wear;
 }
}
