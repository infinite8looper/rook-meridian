import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

export const mairLowerColors=Object.fromEntries([
 'trouser','baste','bootHide','bootCounter','bootQuarter','bootTongue','bootSole',
 'bootStack','bootWelt','bootThread','bootBinding','bootLace','bootBrass'
].map(k=>[k,'#808080']));

// Native 01 coordinates. The high resolution rear-1 image shows the
// grit, several pale nicks and two different grades of rubbed leather.
// The lighter toe and shaded front of the trousers are separate samples.
export function mairLowerMaps(sheets){
 function patch(sheet,x,y,w,h){
  const map=pigmentIsland(sheets[sheet],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  const base=[0,0,0];
  for(let i=0;i<map.count;i++)for(let j=0;j<3;j++)base[j]+=map.rgb[3*i+j]/map.count;
  return {...map,sheet,rect:[x,y,w,h],base};
 }
 const back=(...args)=>patch('rear',...args);
 return {
  outer:back(293,1011,81,131),inner:back(131,1072,67,67),band:back(312,1251,53,15),
  front:patch('body',146,546,53,50),counter:back(308,1326,44,22),quarter:back(327,1285,34,15),
  toe:patch('body',735+181,694,25,7),heel:back(305,1362,56,14),
  sole:back(387,1372,42,6),eye:back(388,1304,1,1)
 };
}

// Shadow the leather adjacent to the actual curved laces, eyelet seats
// and raised seams. Distances are measured in rest space, including on
// the far side of a turn. Group points in local 10 mm bins.
export function mairBootRelief(meshes){
 const bins=new Map();
 const cell=x=>Math.floor(x/10),key=(i,j,k)=>i+64*j+4096*k;
 function add(x,y,z,r){
  for(let i=cell(x-7);i<=cell(x+7);i++)
   for(let j=cell(y-7);j<=cell(y+7);j++)
    for(let k=cell(z-7);k<=cell(z+7);k++){
     const id=key(i,j,k);
     if(!bins.has(id))bins.set(id,[]);
     bins.get(id).push([x,y,z,r]);
    }
 }
 for(const m of meshes){
  if(m.layer!=='lower'||!m.vertices?.length)continue;
  const v=m.vertices;
  if(m.kind==='bootBrass'||m.kind==='bootLace'){
   const n=m.kind==='bootBrass'?16:8;
   for(let i=0;i<v.length;i+=n===16?v.length:n){
    const center=[0,0,0];
    for(let j=0;j<n;j++)for(let k=0;k<3;k++)center[k]+=v[i+j][k]/n;
    add(...center,n===16?1.23:.88);
   }
  }else if(m.kind==='bootBinding'||m.kind==='bootThread'||m.name?.endsWith('counter piping')){
   for(let i=0;i<v.length;i+=3)add(...v[i],.52);
  }
 }
 return (x,y,z,eye=false)=>{
  const band=bins.get(key(cell(x),cell(y),cell(z)));
  if(!band)return 1;
  let cost=20;
  for(const p of band){
   if(eye&&p[3]<1)continue;
   const d=(x-p[0])**2+(y-p[1])**2+(z-p[2])**2;
   cost=Math.min(cost,d/(11*p[3]));
  }
  return 1-.69*Math.exp(-cost);
 };
}

export function mairLowerFinish(meshes,pixels,ids,xyz,depth,w,h,sheets,views,textured,S,C){
 if(!textured)return;
 const {sin,cos,max,min,floor,abs,atan2,exp}=Math;
 const maps=mairLowerMaps(sheets),a=[],b=[],relief=mairBootRelief(meshes);
 const tile=(x,n)=>(1-abs(x-2*floor(x*.5)-1))*(n-1);
 const bell=x=>exp(-x*x),ramp=x=>min(1,max(0,x));
 const fabric=meshes.map(m=>m.layer==='lower'?m.kind:null);
 const colors={bootSole:maps.sole,bootStack:maps.heel,bootWelt:maps.heel,
  bootLace:maps.quarter,bootBrass:maps.eye,bootTongue:maps.quarter,
  bootHide:maps.counter,bootBinding:maps.counter,bootThread:maps.heel,
  bootQuarter:maps.quarter,bootCounter:maps.counter};
 for(let i=0;i<ids.length;i++){
  const k=fabric[ids[i]],j=4*i;
  if(!k||!pixels[j+3])continue;
  const x=xyz[3*i],y=xyz[3*i+1],z=xyz[3*i+2],s=x>0?1:-1;
  const l=pixels[j]/128;
  const hash=sin(45.47*floor(x*1.66)+71.39*floor(y*1.85)+37.18*floor(z*1.62))*6787;
  const grain=hash-floor(hash)-.5;
  const warp=sin(.043*x+.03*y-.017*z)+.53*cos(.062*y+.03*z);
  const u=x+.65*z+.095*y+3.3*warp,v=y-.27*z+.18*x;
  pigmentAt(maps.outer,tile(u/107,maps.outer.w),tile(v/171,maps.outer.h),a);
  if(k==='trouser'||k==='baste'){
   const theta=atan2(abs(x)-145,z+26);
   const d=y-141-5.25*cos(theta)-2.2*sin(2*theta+s);
   const at=d<27?maps.band:maps.inner;
   pigmentAt(at,tile((z-.45*x+.073*y)/74,at.w),tile((y+.31*z-2*warp)/(d<27?18:94),at.h),b);
   const seat=1-.49*ramp((y-390)/109);
   const crease=1-.29*bell((d-28)/3)-.31*bell(d/3)+.11*bell((d-6)/1.4);
   const side=bell((theta-1.48-.071*sin(.023*y+s))/.045);
   const thread=k==='baste'?.85+.29*sin(1.37*y):1-.33*side;
   const w=sin(.40*x+.21*z+.12*y+warp),q=sin(.067*x-.82*y+.18*z+warp);
   const dust=bell(w/.21)*bell(q/.24)*ramp(.13+1.17*sin(x*.09+y*.05+warp));
   const shade=(.29+.84*l)*seat*crease*thread*(1+.088*warp+.15*grain+.48*dust);
   const light=ramp((z+52)/86);
   for(let c=0;c<3;c++){
    const base=d<27?maps.band.base[c]:maps.outer.base[c]*(1-light)+1.15*maps.front.base[c]*light;
    pixels[j+c]=shade*(base+.89*(a[c]-maps.outer.base[c])+.53*(b[c]-at.base[c]));
   }
   continue;
  }
  const map=colors[k];
  if(!map)continue;
  const stacked=k==='bootStack'||k==='bootSole'||k==='bootWelt';
  const toe=ramp((z-78)/64)*ramp((y-28)/23);
  const edge=k==='bootThread'||k==='bootBinding';
  const metal=k==='bootBrass';
  const face=k==='bootHide'||k==='bootQuarter'||k==='bootCounter';
  pigmentAt(map,tile((.88*z-.71*x+.02*y+2.6*warp)/57,map.w),
   tile((y+(stacked?0:.19*x+.069*z+1.91*warp))/(stacked?17:32),map.h),b);
  const heel=1+.14*cos(y*1.53+.016*x+.035*z)+.071*sin(y*4.21);
  const contact=1-.49*ramp((y-114)/35);
  const patina=1+.067*warp+.11*grain+.081*sin(.25*u-.141*v);
  const rim=edge?1.21:metal?.73:k==='bootWelt'?1.14:k==='bootLace'?1.11:k==='bootTongue'?.77:.94;
  const shine=bell((l-1.02)/.15)*(metal?.41:face?.12:.034);
  const dent=1-.23*bell((z-93)/9)*bell((y-72)/14)-.31*bell((y-28)/6);
  const turn=1+.095*sin(.45*y+.043*x)*bell((z-76)/28);
  const shadow=face||k==='bootTongue'?relief(x,y,z):k==='bootBinding'?relief(x,y,z,true):1;
  const shade=(.19+.84*l+shine)*rim*patina*contact*shadow*(stacked?heel:dent*turn);
  for(let c=0;c<3;c++){
   const t=face?toe*.71:0;
   const base=map.base[c]*(1-t)+maps.toe.base[c]*t;
   const rough=(face?.61:.21)*(a[c]-maps.outer.base[c])+.59*(b[c]-map.base[c]);
   pixels[j+c]=shade*(base+rough);
  }
 }
}
export const mairLowerHelpers=[pigmentAt,pigmentIsland,mairLowerMaps,mairBootRelief];
