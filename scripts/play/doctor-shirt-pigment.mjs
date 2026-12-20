import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Interior swatches in absolute doctor-01 sheet pixels. Each filtering
// footprint has its own buffer, including the short runs of cream tape,
// light thread and the metal at the centre of the second press stud.
export const doctorSwatches={
 cloth:['body',130,282,25,86],back:['rear',205,317,77,90],arm:['rear',368,320,27,126],
 facing:['body',114,404,27,4],flap:['body',113,220,27,4],pocket:['body',135,240,11,23],
 thread:['body',115,340,3,38],cuff:['body',50,430,16,13],bronze:['body',169,212,4,4],
 cross:['body',211,192,4,9],tape:['rear',216,262,64,4],lightThread:['rear',225,268,37,2]
};

export function doctorShirtMaps(sheets){
 return Object.fromEntries(Object.entries(doctorSwatches).map(([kind,[file,x,y,w,h]])=>{
  const rect=[[0,0],[w,0],[w,h],[0,h]];
  const map=pigmentIsland(sheets[file],[x,y,w,h],[rect]);
  const base=[0,0,0];
  for(let i=0;i<map.rgb.length;i++)base[i%3]+=map.rgb[i]/map.count;
  return [kind,{...map,base}];
 }));
}

// Low frequency drift keeps pigment variation separate from surface
// relief. Rotate the grain through the side view to avoid projection streaks.
function noise(x,y){
 const a=Math.floor(x),b=Math.floor(y);
 const value=(i,j)=>{
  let seed=Math.imul(i,1597334677)^Math.imul(j,3812015801);
  seed=Math.imul(seed^(seed>>>16),2246822519);
  return ((seed^(seed>>>13))>>>0)/2147483648-1;
 };
 const s=x-a,t=y-b;
 const u=s*s*(3-2*s),v=t*t*(3-2*t);
 return (1-v)*((1-u)*value(a,b)+u*value(a+1,b))+v*((1-u)*value(a,b+1)+u*value(a+1,b+1));
}
const repeat=(x,n)=>Math.abs(((x%n)+n)%n-n/2)*2;
const palette={shadow:.36,cloth:1.085,arm:1.0,back:1.02,facing:.96,pocket:.99,flap:1.015,thread:1.67,cuff:.94,
 tape:1.08,cross:1.08,lightThread:1.28,bronze:.9};
const raised={shadow:3,cloth:0,facing:2,pocket:4,flap:8,thread:3,bronze:11,tape:3,cross:5,lightThread:4};

// The pose and cameras never enter the chart coordinates. The blue
// mannequin carries no colour from the garment or the painted figure.
export function doctorShirtFinish(maps,scale,plain=false,capture){
 return (meshes,pixels,ids,xyz,depth,w,h)=>{
  capture?.(meshes,ids,xyz,depth,w,h);
  const rgb=[0,0,0],other=[0,0,0],steps=[Math.max(1,Math.round(2*scale)),Math.max(1,Math.round(5*scale))];
  for(let p=0;p<depth.length;p++){
   if(!depth[p])continue;
   const k=4*p,i=ids[p];
   if(!i){
    pixels[k]=56;pixels[k+1]=149;pixels[k+2]=208;
    continue;
   }
   const x=xyz[3*p],y=xyz[3*p+1],z=xyz[3*p+2],a=Math.abs(x);
   const kind=meshes[i].kind;
   const shade=pixels[k]/176;
   const key=kind==='cloth'?(a>172&&y<937?'cuff':a>164?'arm':z< -34?'back':'cloth'):kind;
   const map=maps[key==='shadow'?'facing':key];
   const u=.86*x+.28*z,v=.81*y+.13*z,s=.9*z-.18*x;
   const wash=noise(u*.047+v*.011,v*.036+s*.019);
   const mottling=noise(s*.128+u*.078,v*.12-u*.024);
   pigmentAt(map,repeat(u+6*wash,map.w-1),repeat(v+2*mottling,map.h-1),rgb);
   pigmentAt(map,repeat(s-3*wash+.17*v,map.w-1),repeat(v*.73-u*.18,map.h-1),other);
   let shadow=0;
   for(const step of steps){
    for(const q of [p-step*w,p+step,p-step,p+step*w]){
     const j=ids[q];
     if(!j||i===j||depth[q]<=depth[p])continue;
     if(raised[meshes[j].kind]>raised[kind])shadow+=.105;
    }
   }
   const thread=kind==='thread'||kind==='lightThread';
   const glint=Math.cos(.96*(x+z+y));
   const weave=Math.cos(2.13*(u+v+s)+wash)*Math.sin(2.7*v+s);
   const abrasion=noise(x+z*.44,y-z*.37);
   const grain=thread ? .85+.3*glint : 1+.07*wash+.06*mottling+.045*weave+.08*abrasion;
   const light=kind==='bronze' ? .24+.59*shade+.39*shade**5 : .19+.875*shade;
   const weight=thread?.33:kind==='cloth'?.28:.18;
   for(let c=0;c<3;c++){
    const pigment=(1-2*weight)*map.base[c]+weight*(rgb[c]+other[c]);
    const dye=plain?[151,168,178][c]:pigment*palette[key]*grain;
    pixels[k+c]=dye*light*(1-Math.min(.58,shadow));
   }
  }
 };
}
