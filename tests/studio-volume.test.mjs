import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {applyVolume,count,displacement,hasPrevious,modelPoint,node,position,readGrid,spacing,stencil,strides} from '../scripts/play/studio-volume.mjs';
import {fitCameras,solveFit} from '../scripts/play/solve-neutral.mjs';

test('cubic weights reproduce a point and preserve shared positions across cells',()=>{
 const {set,index,weight}=stencil();
 for(const x of [-1e-6,0,1e-6,162.24]){
  const p=[x,933.4,-65.5];
  set(...p);
  assert.ok(weight.every(w=>w>=0));
  assert.ok(Math.abs(weight.reduce((a,w)=>a+w,0)-1)<1e-12);
  for(const j of [0,1,2]){
   const q=weight.reduce((a,w,k)=>a+w*position(index[k]/3)[j],0);
   assert.ok(Math.abs(q-p[j])<1e-9);
  }
 }
 assert.throws(()=>set(0,9000,0),/outside/);
 assert.throws(()=>readGrid([[count,0,0,0]]),/Invalid/);
 assert.throws(()=>readGrid([[1,0,NaN,0]]),/Invalid/);
 assert.throws(()=>readGrid([[1,0,spacing,0]]),/stretch/);
 for(const step of strides)assert.equal(hasPrevious(node(0,0,2),step),step===strides[2]);
});

test('the field carries seams and inverse-transpose normals across different local frames',()=>{
 const rows=[];
 for(let i=0;i<count;i++){
  const [x,y,z]=position(i);
  if(Math.abs(x)<90&&Math.abs(y-900)<90&&Math.abs(z)<90)rows.push([i,0,.1*x,2]);
 }
 const a={pos:[0,.9,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],
  obj:{m:{p:[.01,0,0],n:[0,1,0],uv:[.5,.5]}}};
 const b={pos:[0,.9,0],scale:[2,3,1],basis:[[0,1,0],[-1,0,0],[0,0,1]],
  obj:{m:{p:[0,-.01/3,0],n:[1,0,0]}}};
 const before=a.obj.m;
 applyVolume([a,b],rows);
 const p=modelPoint(a,0,[]),q=modelPoint(b,0,[]);
 assert.ok(p.every((v,i)=>Math.abs(v-q[i])<1e-9&&Math.abs(v-[10,901,2][i])<1e-9));
 assert.equal(a.obj.m.uv,before.uv);
 assert.deepEqual(before.p,[.01,0,0]);
 const [x,y,z]=a.obj.m.n;
 assert.ok(Math.abs(x+.1*y)<1e-9&&Math.abs(Math.hypot(x,y,z)-1)<1e-9);
 assert.ok(Math.abs(b.obj.m.n[1]/b.obj.m.n[0]-.15)<1e-9);
});

test('two triangle edges follow a translated target with the camera locked',t=>{
 const dir=mkdtempSync(join(tmpdir(),'rook-volume-'));
 t.after(()=>rmSync(dir,{force:true,recursive:true}));
 const pixels=Buffer.alloc(128*128*4,108);
 for(let i=0;i<128*128;i++){
  if(i%128>=38&&i%128<102&&i>=32*128&&i<96*128)pixels.fill(50,4*i,4*i+3);
  pixels[i*4+3]=255;
 }
 execFileSync('ffmpeg',['-v','error','-f','rawvideo','-pix_fmt','rgba','-s','128x128','-i','pipe:0','-frames:v','1',join(dir,'test.png')],{input:pixels});
 const p=[-.032,.868,0,.032,.868,0,.032,.932,0,-.032,.868,0,.032,.932,0,-.032,.932,0];
 const draw={pos:[0,0,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m:{p}}};
 const ref={images:[{name:'test',width:128,height:128,cells:[[0,0,128,128]]}]};
 const camera={test:[[0,64,.9,.128]]};
 const rows=solveFit([draw],ref,camera,dir,{steps:3});
 const move=displacement(readGrid(rows));
 for(const x of [-32,32])assert.ok(Math.abs(move(x,900,0,[])[0]-x+6)<1);
 assert.deepEqual(camera.test,[[0,64,.9,.128]]);
 assert.deepEqual(move(0,0,0,[]),[0,0,0]);
});

test('camera control only turns the four standing obliques',()=>{
 const {camera}=JSON.parse(readFileSync('docs/art-reference/hearth/rook-01/reference.json'));
 const revised=fitCameras(structuredClone(camera));
 const changed=[];
 for(const name of Object.keys(camera))camera[name].forEach(([yaw,...fixed],i)=>{
  const [turn,...frame]=revised[name][i];
  assert.deepEqual(frame,fixed);
  if(yaw!==turn)changed.push(name+'-'+(i+1));
 });
 assert.deepEqual(changed,['body-2','body-6','rear-1','rear-2']);
});
