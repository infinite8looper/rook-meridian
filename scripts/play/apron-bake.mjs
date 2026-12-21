import {orderlyPanels} from './apron-jacket.mjs';
// Convert a checked standing export to a private, local rehearsal cache.
// Retain the indexed clothing, seams, laces, soles and individual fibres.
// The walking study receives a new gripping glove instead of a hanging hand.
import {serialize} from 'node:v8';
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {loadStanding} from './porter-standing-audit.mjs';
import {porterStandingFinish} from './porter-standing.mjs';
import {readStanding} from './orderly-standing-render.mjs';
import {orderlyDisplay,standingHelpers,finishOrderlyStanding} from './orderly-standing-material.mjs';
import {readShirtArt} from './cast-garment-sheet.mjs';
const [reviews,out,role]=process.argv.slice(2);
if(!['porter','orderly'].includes(role))throw Error('Pass review root, output and porter or orderly');
const porter=role==='porter';
const site=join(reviews,role+'-standing-08');
const {model,views,colors,joints,page,...study}=porter?loadStanding(site):readStanding(site);
const display=study.display||orderlyDisplay(model);
const sheets=study.sheets||readShirtArt(site,['body','rear','face']);
const finish=porter?porterStandingFinish:
 Function("'use strict';\n"+[...standingHelpers,finishOrderlyStanding].join('\n')+'\nreturn finishOrderlyStanding;')();
const surfaces=display(()=>true,()=>[1,1],2,2);
if(!porter){
 const i=surfaces.findIndex(m=>m.kind==='linen'&&m.layer==='jacket');
 if(i<0)throw Error('Missing linen jacket');
 surfaces.splice(i,1,...orderlyPanels());
}
const groups=[];
let size=0,count=0;
for(const [i,m]of surfaces.entries()){
 if(['form','nail','hand','reverse','lining','underside'].includes(m.kind)||m.layer==='hands')continue;
 const layer=m.sewn==='arm'?5:m.sewn==='trunk'?6:({base:1,hair:1,jacket:2,coat:2,trousers:3,boots:4})[m.layer];
 if(!layer)throw Error('Unskinned layer '+m.layer);
 const tris=m.kind==='skin'?m.triangles.filter(t=>t.every(j=>m.vertices[j][1]>=1450)):m.triangles;
 if(!tris.length)continue;
 groups.push({i,m,tris,base:size,layer});
 size+=m.vertices.length;
 count+=tris.length;
}
const w=1024,h=Math.ceil(size/w);
const xyz=new Float32Array(3*size),depth=new Float32Array(w*h),labels=new Uint16Array(w*h);
const colors8=new Uint8ClampedArray(4*w*h),layers=new Uint8Array(size),tri=new Uint32Array(3*count);
let k=0;
for(const {i,m,tris,base,layer}of groups){
 const col=Number.parseInt(colors[m.kind]?.slice(1)||'776655',16);
 for(const face of tris)for(const j of face){
  const v=base+j;tri[k++]=v;
  if(depth[v])continue;
  xyz.set(m.vertices[j],3*v);layers[v]=layer;
  labels[v]=i;depth[v]=1/8000;
  colors8.set([col>>16,(col>>8)&255,col&255,255],4*v);
 }
}
finish(surfaces,colors8,labels,xyz,depth,w,h,sheets,views,true,1,0,1,model[0]);
for(let i=0;i<xyz.length;i++)xyz[i]*=.001;
const marks=Object.fromEntries(Object.entries(joints).filter(([name])=>/-(shoulder|elbow|wrist|hip|knee|ankle)$/.test(name))
 .map(([name,p])=>[name,p.xyz.map(x=>x*.001)]));
if(Object.keys(marks).length!==12)throw Error('Incomplete joint map');
mkdirSync(out,{recursive:true});
writeFileSync(join(out,role+'.bin'),serialize({role,page,xyz,layers,colors8,tri,marks}));
console.log(role,size,count,page);
