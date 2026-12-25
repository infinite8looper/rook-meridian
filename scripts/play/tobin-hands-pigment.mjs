import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tobinArt} from './tobin-measure.mjs';
import {digest} from './reference-set.mjs';
import {pigmentIsland,pigmentAt} from './cast-islands.mjs';

// Tobin 01, pixel boundaries measured from the top left of each cell.
// Leave the dark apron, finger gaps, denim roll and its shadow outside.
// Arm quads run from the outer cuff to the wrist on the two rear views.
export const handPatches={
 rightArm:['rear-1',[[348,537],[403,519],[426,646],[397,654]]],
 leftArm:['rear-2',[[139,519],[193,537],[145,654],[115,646]]],
 rightWrist:['rear-1',[[399,655],[428,647],[433,683],[403,691]]],
 leftWrist:['rear-2',[[115,647],[140,655],[136,691],[110,683]]],
 rightHand:['rear-1',[[402,691],[432,684],[446,725],[415,731],[404,713]]],
 leftHand:['rear-2',[[110,684],[140,691],[138,713],[127,731],[96,725]]],
 rightKnuckles:['body-3',[[200,386],[231,387],[232,400],[202,402]]],
 leftKnuckles:['body-5',[[109,387],[139,386],[138,401],[104,400]]],
 rightPad:['rear-1',[[412,748],[420,748],[418,759],[412,764],[410,761]]],
 leftPad:['rear-2',[[120,749],[129,749],[131,761],[124,763],[121,759]]],
 rightNail:['body-1',[[152,414],[155,413],[157,418],[153,418]]],
 leftNail:['body-1',[[310,414],[313,413],[315,415],[313,418],[309,418]]],
 throat:['face-1',[[199,377],[313,375],[305,424],[276,462],[241,455],[208,422]]],
 chest:['face-1',[[239,456],[283,456],[263,490]]],
 nape:['face-4',[[197,310],[311,311],[323,331],[196,331]]]
};

export function verifyHandArt(){
 const reference=JSON.parse(readFileSync(join(tobinArt,'reference.json')));
 const hashes={};
 for(const key of ['body','rear','face']){
  hashes[key]=digest(readFileSync(join(tobinArt,key+'.png')));
  if(reference.hashes[key]!==hashes[key])throw Error('Unexpected Tobin 01 '+key+' sheet');
 }
 return hashes;
}

export function handMaps(sheets,views){
 const result={};
 for(const [key,[id,polygon]] of Object.entries(handPatches)){
  const [u,v]=views[id].cell;
  const axis=k=>polygon.map(p=>p[k]);
  const l=Math.min(...axis(0)),t=Math.min(...axis(1));
  const region=polygon.map(([x,y])=>[x-l,y-t]);
  const patch=pigmentIsland(sheets[id.split('-')[0]],
   [u+l,v+t,Math.max(...axis(0))-l,Math.max(...axis(1))-t],[region]);
  const mean=[0,0,0];
  for(let i=0;i<patch.distance.length;i++)if(!patch.distance[i])
   for(let k=0;k<3;k++)mean[k]+=patch.rgb[i*3+k];
  result[key]={...patch,region,mean:mean.map(c=>c/patch.count)};
 }
 return result;
}

export function armSample(map,u,v,out){
 const [a,b,c,d]=map.region;
 const at=k=>((1-u)*a[k]+u*b[k])*(1-v)+((1-u)*d[k]+u*c[k])*v-.5;
 pigmentAt(map,at(0),at(1),out);
}

export function skinGrain(maps,side,x,y,z,tmp){
 // Mix different directions and scales in rest space. Only contrast
 // transfers from the fine throat grain to the arms and fingers.
 const mirror=(q,n)=>n-Math.abs(Math.abs(q)%(2*n)-n);
 const take=(map,u,v)=>{
  pigmentAt(map,mirror(u,map.w-1),mirror(v,map.h-1),tmp);
  return tmp[0]-map.mean[0];
 };
 const wave=1.7*Math.sin(.07*y+.09*x)+Math.cos(.14*z+.13*y);
 const grain=Math.sin(51.4*Math.floor(x*2.9)+17.2*Math.floor(y*2.7)+77.4*Math.floor(z*3.2))*5192;
 return take(maps[side+'Hand'],.46*z-.3*x+wave,.62*y+.15*z)*.28+
  take(maps[side+'Wrist'],.67*x+.71*z-.16*y,1.41*y-.41*z+wave)*.23+
  take(maps.throat,1.73*z-.29*x+.77*y+wave,1.5*y+.37*z)*.15+
  (grain-Math.floor(grain)-.5)*16;
}
