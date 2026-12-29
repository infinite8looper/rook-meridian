import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {neckMaps,marrPosture} from '../scripts/play/marr-collar.mjs';
import {marrWardrobe} from '../scripts/play/marr-wardrobe.mjs';
import {necklineError} from '../scripts/play/marr-audit.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

test('Collar comparisons penalize missing art and extra triangles equally',()=>{
 const mask=[1,1,0,0];
 const pixels=Uint8Array.of(0,0,0,255,5,10,15,255,0,0,0,255,0,0,0,255);
 const frame=Uint8Array.of(30,0,0,255,0,0,0,0,0,0,0,255,0,0,0,0);
 const result=necklineError({width:2,cell:[0,0]},{pixels,w:2},frame,mask,0,0,2,2);
 assert.deepEqual(result,{shared:1,missing:1,extra:1,sharedRGB:10,unionRGB:520/3});
});

test('Neck sampling rejects fabric, hair and background before filtering',()=>{
 const pixels=new Uint8Array(512*512*4);
 for(let i=0;i<pixels.length;i+=4)pixels.set(i%68===0?[137,132,125,255]:[155,104,89,255],i);
 const v={cell:[0,0,512,512]};
 const maps=neckMaps({face:{pixels,w:512}},{'face-1':v,'face-3':v,'face-5':v});
 assert.equal(maps.length,3);
 for(const {atlas,distance} of maps){
  assert.ok(distance.includes(0)&&distance[0]>0);
  assert.ok(atlas.every((c,i)=>c===[155,104,89][i%3]));
 }
});

test('Working shirt has a separate stand, rolled points, running stitch and two fastenings',()=>{
 const meshes=marrWardrobe({meta:{role:'marr'}},{vertices:[],areas:[],triangles:[]},true);
 const byName=new Map(meshes.map(m=>[m.name,m]));
 assert.equal(byName.size,meshes.length);
 for(const side of ['Right','Left']){
  for(const name of ['collar','collar stand','inner collar','collar return','collar stitches','placket lip'])
   assert.equal(byName.get(side+' '+name).layer,'shirt');
  const panel=byName.get(side+' collar');
  const [x,y,z]=panel.vertices[0];
  assert.ok(Math.abs(x)>46&&Math.abs(x)<53&&z>67&&y<1438);
  assert.ok(panel.vertices.at(-1)[1]-y>79);
 }
 for(const name of ['Shirt placket button','Shirt collar button']){
  assert.equal(byName.get(name).layer,'band');
  assert.equal(byName.get(name+' slit').layer,'shirt');
  assert.equal(meshes.filter(m=>m.name.startsWith(name+' socket')).length,4);
 }
 for(const p of [[20,1555,35],[21,1690,27],[30,1261,80]])assert.deepEqual(marrPosture(p),p);
});

const site=process.env.MARR_REVIEW;
test('Fitted neckline stays closed in a full turn with and without the waistcoat',
 {skip:!site||!/Olin Marr · Neutral study 0[5678]/.test(readFileSync(join(site,'index.html'),'utf8'))},()=>{
 const html=readFileSync(join(site,'index.html'),'utf8');
 const {model}=JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);
 const parts=model.filter(m=>m.layer==='shirt'||m.kind==='skin'||m.kind==='vest'||m.kind==='thread')
  .map(m=>({...m,triangles:m.triangles.filter(t=>t.some(i=>m.vertices[i][1]>1340))})).filter(m=>m.triangles.length);
 const palette=Object.fromEntries(parts.map(m=>[m.kind,'#999999']));
 for(const m of parts)for(const [i,j,k] of m.triangles){
  const p=m.vertices[i],[x,y,z]=m.vertices[j].map((v,t)=>v-p[t]),[u,v,w]=m.vertices[k].map((v,t)=>v-p[t]);
  assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-7,m.name);
 }
 for(const jacket of [false,true])for(let angle=0;angle<360;angle+=5){
  const S=Math.sin(angle*Math.PI/180),C=Math.cos(angle*Math.PI/180);
  const show=([x,y,z])=>[320+2*(z*S-x*C),2*(1550-y),x*S+z*C];
  const label=angle+'° '+(jacket?'with vest':'in shirt');
  const garments=parts.filter(m=>jacket||m.layer!=='jacket');
  shadeConstruction(garments,show,palette,640,370,S,C,(ms,px,ids,xyz,depth)=>{
   let leaks=0,holes=0;
   for(let i=0;i<depth.length;i++){
    if(!depth[i]){
     if(Math.abs(i%640-320)<71)holes++;
     continue;
    }
    const a=Math.abs(xyz[i*3]),y=xyz[i*3+1],z=xyz[i*3+2];
    if(ms[ids[i]].kind==='skin'&&(y<1424||y<1450&&a>52||y<1484&&z<0))leaks++;
   }
   assert.equal(holes,0,label+' gaps');
   assert.equal(leaks,0,label+' exposed skin');
  });
 }
});
