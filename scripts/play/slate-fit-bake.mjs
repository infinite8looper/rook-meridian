// Sample each person's own checked 08 material pass on the source mesh,
// before skinning. Omit coincident linings and covered blue guide anatomy.
import {serialize} from 'node:v8';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {wardrobe} from './slate-fit-cast.mjs';
import {medicPanels} from './slate-fit-uniform.mjs';
const [root,out,role]=process.argv.slice(2);
if(!['medic','guard','port-watch'].includes(role))throw Error('Pass reviews, output folder and medic, guard or port-watch');
const {surfaces,finish,sheets,views,model,colors,page,joints}=wardrobe(root,role);
if(role==='medic'){
 const i=surfaces.findIndex(m=>m.kind==='linen'&&m.layer==='jacket');
 if(i<0)throw Error('Missing medic uniform');
 surfaces.splice(i,1,...medicPanels());
}
let count=0,total=0;
const selected=[];
for(const [id,m] of surfaces.entries()){
 if(['form','lining','reverse','underside','inside','liningDrill'].includes(m.kind))continue;
 const hand=m.layer==='hands'||m.layer==='nails'||m.kind==='hand';
 if(hand&&role==='medic')continue; // separate gripping gloves
 const layer=m.sewn||(hand?7:m.layer==='lower'?m.kind.startsWith('boot')?4:3:
  ({base:1,hair:1,wardrobe:1,coat:2,jacket:2,trousers:3,boots:4})[m.layer]);
 if(!layer)throw Error('Unknown layer '+m.layer);
 const tris=m.kind==='skin'?m.triangles.filter(t=>t.every(i=>m.vertices[i][1]>(role==='medic'?1472:1425))):m.triangles;
 if(!tris.length)continue;
 selected.push({id,m,tris,layer,base:count});
 count+=m.vertices.length;
 total+=tris.length;
}
const w=1024,h=Math.ceil(count/w),labels=new Uint16Array(w*h),depth=new Float32Array(w*h);
const xyz=new Float32Array(3*count),layers=new Uint8Array(count),colors8=new Uint8ClampedArray(4*w*h),tri=new Uint32Array(3*total);
let t=0;
for(const {id,m,tris,layer,base} of selected){
 const col=parseInt(colors[m.kind]?.slice(1)||'534f4b',16);
 for(const face of tris)for(const v of face){
  const j=v+base;
  tri[t++]=j;
  if(depth[j])continue;
  xyz.set(m.vertices[v],j*3);labels[j]=id;depth[j]=1/8000;layers[j]=layer;
  colors8.set([col>>16,(col>>8)&255,col&255,255],j*4);
 }
}
finish(surfaces,colors8,labels,xyz,depth,w,h,sheets,views,true,1,0,1,model[0]);
for(let i=0;i<xyz.length;i++)xyz[i]*=.001;
const marks=Object.fromEntries(Object.entries(joints).filter(([k])=>/-(hip|knee|ankle|shoulder|elbow|wrist)$/.test(k)).map(([k,v])=>[k,v.xyz.map(x=>x*.001)]));
if(Object.keys(marks).length!==12||!xyz.every(Number.isFinite))throw Error('Check standing mesh');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,role+'.bin'),serialize({role,xyz,layers,colors8,tri,page,marks}));
console.log(role,count,total,page);
