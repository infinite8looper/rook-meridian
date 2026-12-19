import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {strandAxes,strandLight,curlPigment} from '../scripts/play/marr-locks.mjs';
import {frontDepth} from '../scripts/play/tailor-features.mjs';

test('Highlights rotate with the light and follow local changes in fibre direction',()=>{
 const vertices=[[0,0,0],[1,0,0],[2,0,0],[2,1,0],[2,2,0]].flatMap(p=>[p,p,p]);
 const axes=strandAxes({vertices});
 const sample=(p,yaw)=>{
  const light=[];
  strandLight(axes,...p,Math.sin(yaw),Math.cos(yaw),light);
  return light;
 };
 const a=sample([.5,0,0],0),b=sample([.5,0,0],Math.PI/2),c=sample([2,1.5,0],Math.PI/2);
 assert.ok(a[0]>b[0]+.2);
 assert.equal(a[2],b[2]);
 assert.equal(a[2],.125);
 assert.equal(c[2],.875);
 assert.ok(c[1]>b[1]);
 assert.deepEqual(sample([.5,0,0],0),a);
});

test('Hair pigment uses only the four isolated charts and a crown patch',()=>{
 const views={},maps={};
 const patch=v=>({atlas:[v,v,v],w:1,h:1});
 for(const k of [0,2,3,4]){
  views['face-'+(k+1)]={sin:0,cos:1,center:256,scale:1,level:0,rollSin:0,rollCos:1};
  maps['hair'+k]=patch(10+k);
 }
 maps.curl=patch(19);
 for(const [x,y,z,tone] of [[0,1700,99,10],[72,1640,44,12],[-72,1640,42,14],[0,1600,-43,13],[0,1729,20,19]]){
  const c=[999,999,999];
  curlPigment(maps,views,x,y,z,c);
  assert.deepEqual(c,[tone,tone,tone]);
 }
});

const site=process.env.MARR_REVIEW;
const html=site&&readFileSync(join(site,'index.html'),'utf8');
const skip=!html?.includes('Olin Marr · Neutral study 07');
const study=skip?null:JSON.parse(html.match(/const \{model,views,detections,joints\}=(.+);\n/)[1]);

test('Exported fibres have distinct surface IDs, local nondegenerate triangles and usable axes',{skip},()=>{
 const {model}=study;
 assert.ok(model.length<65536);
 assert.equal(new Set(model.map(m=>m.name)).size,model.length);
 const hair=model.filter(m=>m.fibre);
 assert.ok(hair.length>4000);
 for(const m of hair){
  assert.equal(m.layer,'hair');
  assert.equal(m.vertices.length%3,0);
  assert.ok(strandAxes(m).every(s=>s.scale>0&&Number.isFinite(s.scale)&&Math.hypot(...s.start)>.99));
  for(const [i,j,k] of m.triangles){
   const p=m.vertices[i],[x,y,z]=m.vertices[j].map((v,d)=>v-p[d]),[a,b,c]=m.vertices[k].map((v,d)=>v-p[d]);
   assert.ok(Math.hypot(y*c-z*b,z*a-x*c,x*b-y*a)>1e-7,m.name);
  }
 }
});

test('All new forelock and temple roots sit below the corresponding surface of the hair bed',{skip},()=>{
 const {model}=study,bed=model.find(m=>m.name.endsWith('curl bed'));
 const rotations=[[0,1,2,1],[2,1,0,1],[2,1,0,-1],[0,2,1,1]];
 const maps=rotations.map(([a,b,c,s])=>({...bed,vertices:bed.vertices.map(p=>[p[a],p[b],p[c]*s])}));
 const guided=model.filter(m=>m.name.startsWith('Marr • guided curl'));
 assert.equal(guided.length,748);
 for(const m of guided){
  const p=m.vertices[1],i=p[1]>1705?3:p[2]>70?0:p[0]>0?1:2;
  const [a,b,c,s]=rotations[i];
  assert.ok(frontDepth(maps[i],p[a],p[b])>s*p[c],m.name);
 }
});

function islands(pixels,width){
 const alpha=Uint8Array.from({length:pixels.length/4},(_,i)=>pixels[i*4+3]);
 const areas=[];
 for(let seed=0;seed<alpha.length;seed++){
  if(!alpha[seed])continue;
  const stack=[seed];
  alpha[seed]=0;
  let area=0;
  while(stack.length){
   area++;
   const i=stack.pop(),x=i%width;
   for(let j=i-width;j<=i+width;j+=width){
    for(let k=j-(x>0?1:0);k<=j+(x<width-1?1:0);k++){
     if(alpha[k]){alpha[k]=0;stack.push(k)}
    }
   }
  }
  areas.push(area);
 }
 return areas.sort((a,b)=>b-a);
}

test('Compare disconnected pixel groups at single-sample resolution across 24 head turns',{skip},t=>{
 const meshes=study.model.filter(m=>m.layer==='hair'||m.layer==='base');
 const colors=Object.fromEntries(meshes.map(m=>[m.kind,'#909090']));
 let peak=0,affected=0;
 for(let i=0;i<360;i+=15){
  const S=Math.sin(i*Math.PI/180),C=Math.cos(i*Math.PI/180);
  const result=shadeConstruction(meshes,([x,y,z])=>[245+1.91*(z*S-x*C),1.91*(1748-y),x*S+z*C],colors,490,468,S,C);
  const areas=islands(result,490);
  assert.ok(areas[0]>50000);
  if(areas[1]){peak=Math.max(peak,areas[1]);affected++}
 }
 t.diagnostic('Single-sample islands in '+affected+' of 24 views, maximum '+peak+' pixels');
 // The same rig on the immediately preceding workbook measured 33.
 // This allows fine edge sampling error. Root depth is checked separately.
 assert.ok(peak<=33);
});
