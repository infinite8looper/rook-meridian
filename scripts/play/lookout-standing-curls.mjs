// Additional short arcs around the painted silhouette, piercing the
// original surface at the root. Keep the 03 centre part and crest.
import {strand} from './cast-strands.mjs';
import {lookoutScalp} from './lookout-hair.mjs';
import {rounded,crown} from './lookout-stance.mjs';

export function outerCurls(head){
 const shell=lookoutScalp(head),locks=[];
 const {cos,sin,PI}=Math;
 let seed=81044;
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 function lift(a,b,sign,reach,count,wide=false){
  const phase=random()*2*PI,cycle=6.9+random()*1.8;
  const extent=wide?13:9.5;
  for(let i=0;i<count;i++){
   const spread=3.3*random()-1.65,fall=4*random()-2;
   const loose=i%5===0,size=loose?.154:.21+random()*.14;
   const length=.85+.26*random(),height=reach+3.7*random()+(loose?3.4:0);
   const points=[];
   for(let j=0;j<=26;j++){
    const t=j/26,v=t*length,k=sin(t*PI),q=phase+v*cycle;
    const longitude=a+spread+sign*(v*13+extent*k*sin(q));
    const latitude=b+fall+16*v+extent*k*cos(q);
    const p=shell(longitude,latitude,j?height*k+1.65+2.3*sin(q+1): -1.55,j===0);
    points.push(p);
   }
   const m=rounded(strand('Outer curl '+locks.length,'wave',points,size,.71+.59*random()));
   if(m.vertices.some(p=>p[1]>crown-.4||p[1]<1528))continue;
   locks.push({...m,control:'ends',outer:true});
  }
 }
 for(const [a,b,dir,h] of [[37,48,1,11],[53,62,1,12],[65,70,1,11],[73,39,1,12],
  [-50,40,-1,12],[-56,63,-1,10],[-84,48,-1,12],[-99,76,-1,9],
  [92,71,1,11],[102,83,1,9],[119,92,1,7],[-122,96,-1,8],
  [130,107,1,6],[-132,106,-1,6],[157,116,1,8],[-161,117,-1,7]]){
  lift(a,b,dir,h,15);
 }
 for(let i=0;i<28;i++){
  const a=-170+i*12.6,b=17+((i*13)%44);
  if(a> -44&&a<49&&b>30)continue;
  lift(a,b,a< -28?-1:1,b<30?17+4*sin(i*1.8):14,10,true);
 }
 for(const s of [-1,1]){
  for(const [a,b] of [[78,60],[93,51],[106,72],[111,93],[119,99],[143,109]]){
   lift(a*s,b,s,a>103?9.3:15.7,11,true);
  }
 }
 return locks;
}
