import {digest} from './reference-set.mjs';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {kezArt} from './kez-measure.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
import {pigmentAt,pigmentIsland} from './cast-islands.mjs';

export const patches={
 rightKnuckle:['body',899,398,29,8],leftKnuckle:['body',1536,399,27,7],
 rightWrist:['rear',416,716,25,20],leftWrist:['rear',646,720,20,19],
 rightPad:['rear',415,768,11,12],leftPad:['rear',647,768,10,10],
 rightNail:['body',169,415,3,4],leftNail:['body',320,415,4,4],
 throat:['face',235,396,84,41],chest:['face',266,470,40,20]
};

export function skinCharts(){
 const hashes=JSON.parse(readFileSync(join(kezArt,'reference.json'))).hashes;
 const sheets=readShirtArt(kezArt,['body','rear','face']);
 const maps={},mean={},source={};
 for(const name of Object.keys(sheets)){
  source[name]=digest(readFileSync(join(kezArt,name+'.png')));
  if(source[name]!==hashes[name])throw Error('Expected Kez 01 '+name+' painting');
 }
 for(const [name,[key,x,y,w,h]] of Object.entries(patches)){
  const map=pigmentIsland(sheets[key],[x,y,w,h],[[[0,0],[w,0],[w,h],[0,h]]]);
  maps[name]=map;
  const total=[0,0,0];
  for(let i=0;i<map.rgb.length;i++)total[i%3]+=map.rgb[i];
  mean[name]=total.map(v=>+(v/map.count).toFixed(2));
 }
 const rgb=[0,0,0];
 function texture(side,x,y,z){
  const mirror=(v,w)=>Math.abs(Math.abs(v)%(2*w)-w);
  const sample=(key,u,v)=>{
   const map=maps[key];
   pigmentAt(map,mirror(u,map.w-1),mirror(v,map.h-1),rgb);
   return rgb[0]-mean[key][0];
  };
  return sample(side+'Wrist',x*.41+z*.33+1.85*Math.sin(.14*y),y*.54+z*.09+.64*Math.sin(.2*z))*.24+
   sample(side+'Knuckle',z*.34-y*.13+1.4*Math.sin(x*.23),x*.49+y*.51+.73*Math.cos(.23*z))*.22+
   sample('throat',x*1.41+z*1.06+.37*Math.sin(.88*y),y*1.49+z*.6+.5*Math.sin(.61*x))*.38+
   sample('throat',z*1.6-.39*y+1.5*Math.cos(.62*y),x*1.61+.4*z+2*Math.sin(.46*y))*.27;
 }
 return {sheets,maps,source,mean,texture};
}
