import {depthField,strand} from './cast-strands.mjs';

export function fitterDetail(skin){
 const depth=depthField(skin,([,y,z])=>y>1601&&y<1658&&z>58);
 let seed=919;
 function rand(){return (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296}
 const result=[];
 function hair(name,kind,path,size,tone){
  if(path.some(v=>!Number.isFinite(v[2])))throw Error('Detached '+name);
  const mesh=strand('Fitter · '+name,kind,path,size,tone);
  result.push({...mesh,control:'brows'});
 }
 for(const s of [1,-1]){
  // Flat, compact inner ends above the bridge, then a very slight
  // outer rise followed by the descending, sparser tails.
  for(let i=0;i<320;i++){
   const t=rand(),first=9.7+t*39.64;
   const length=2.85+4.51*rand(),height=1.74+2.11*rand()-5.01*t;
   const y=1639.86+3.46*Math.sin(2.88*t)-1.68*t**3+.35*s+(rand()-.5)*(6.1-3.52*t);
   const path=[];
   for(let j=0;j<=8;j++){
    const v=j/8,x=s*(first+v*length),h=y+height*v+Math.sin(2.72*v);
    path.push([x,h,depth(x,h)+(j?1.36*Math.sin(2.28*v):-.61)]);
   }
   hair('eyebrow','brow',path,.096+.13*rand(),rand());
  }
  const [cx,cy,cz]=skin.eyes[s>0?0:1];
  for(let i=0;i<=70;i++){
   const t=i/70,u=-9.61+22.86*t,x=cx+s*u;
   const distance=y=>depth(x,y)-cz-.71-16*Math.sqrt(Math.max(0,1-(u/14.8)**2-((y-cy+.71)/14.2)**2));
   let a=cy+8,b=a;
   while(a>cy-3&&distance(a)>0){b=a;a-=.28}
   if(a<=cy-3)continue;
   for(let k=0;k<12;k++){
    const v=(a+b)/2;
    if(distance(v)<0)a=v;else b=v;
   }
   const y=b+.12,z=depth(x,y),path=[];
   if(z<79)continue;
   const len=2.37+2.03*t+.81*rand(),sway=(.8+2*t)*rand();
   for(let j=0;j<=7;j++){
    const f=j/7;
    path.push([x+s*sway*f,y+.52-.74*f+1.12*f*f,
     j?z-.12+len*f:depth(x,y+.52)-.62]);
   }
   hair('upper lash','lash',path,.111+.134*rand(),rand());
  }
 }
 return result;
}
