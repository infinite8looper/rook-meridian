import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {applyVolume,coarse,fine,modelPoint} from '../scripts/play/studio-volume.mjs';
import {fitCameras,solveFit} from '../scripts/play/solve-neutral.mjs';
import {conflictRows,oppositeBox,parallelBox,portraitConflicts,study} from '../scripts/play/studio-opposites.mjs';
import {portraitRig} from '../scripts/play/rook-facing.mjs';
const {count,displacement,hasPrevious,node,position,readGrid,spacing,stencil,strides}=coarse;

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
 // Under a quarter roll, the same screen displacement is vertical in 3D.
 const rolled=solveFit([draw],ref,{test:[[0,64,.9,.128,0,90]]},dir,{steps:3});
 const shift=displacement(readGrid(rolled));
 for(const y of [868,932])assert.ok(Math.abs(shift(0,y,0,[])[1]-y-6)<1);
 const limited=solveFit([draw],ref,camera,dir,{steps:1,band:[1100,1400]});
 assert.deepEqual(limited,[]);
 // An inset layer can still extend beyond the art. Visible edge
 // observations alone do not reach it across 120 mm of separation.
 const layer=p.map((v,i)=>i%3===2?-.12:i%3===0?v*.96:v);
 const folded={...draw,obj:{m:{p:[...p,...layer]}}};
 const drift=hull=>{
  const fit=solveFit([folded],ref,camera,dir,{steps:1,hull});
  return 30.72-displacement(readGrid(fit))(30.72,868,-120,[])[0];
 };
 assert.ok(Math.abs(drift())<1e-6);
 assert.ok(drift({'test-1':2})>1);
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

test('opposite views reflect the entire pixel and allow cropping and perspective',()=>{
 const a={cell:[0,0,32,32],camera:[0,16,.9,.32],mask:new Uint8Array(1024)};
 const b={...a,camera:[180,16,.9,.32],mask:new Uint8Array(1024)};
 assert.deepEqual(oppositeBox(5,8,a,b,0),[26,8,27,9]);
 a.mask[8*32+5]=1;
 assert.equal(conflictRows(a,b,.24).conflicts,1);
 b.mask[8*32+27]=1;
 assert.equal(conflictRows(a,b,0).conflicts,1);
 assert.equal(conflictRows(a,b,.24).conflicts,0);
 b.mask.fill(0);
 b.camera[1]=28;
 assert.equal(conflictRows(a,b,.24).conflicts,0);
 assert.throws(()=>oppositeBox(5,8,a,a,0),/opposite/);
});

test('parallel coverage includes every camera depth, scale and crop offset',()=>{
 const a={cell:[0,0,32,32],camera:[90,16,.875,.5]};
 const b={cell:[0,0,64,64],camera:[90,35,1,.5]};
 assert.deepEqual(parallelBox(4,6,a,b,0),[11,28,13,30]);
 assert.deepEqual(parallelBox(4,6,a,b,.25),[10,27,14,31]);
 assert.throws(()=>parallelBox(0,0,a,b,8),/depth/);
 assert.throws(()=>parallelBox(0,0,a,{...b,camera:[-90,35,1,.5]},0),/parallel/);
});

test('one translation for all portrait cameras reduces the two profile conflicts',()=>{
 const folder='docs/art-reference/hearth/rook-01';
 const before=portraitConflicts(folder),after=portraitConflicts(folder,portraitRig);
 assert.deepEqual(before.map(p=>p.conflicts),[0,1723,71,4706,25,647,340,4997]);
 assert.deepEqual(after.map(p=>p.conflicts),[0,820,0,834,38,682,2,393]);
 assert.deepEqual(before.map(p=>p.foreground),after.map(p=>p.foreground));
});

test('the rear camera correction resolves shoulder conflicts on the original art',()=>{
 const folder='docs/art-reference/hearth/rook-01';
 const before=study(folder,false),after=study(folder,true);
 assert.deepEqual(before.map(p=>p.conflicts),[4,0,0,184,2201,227,40,185]);
 assert.deepEqual(after.map(p=>p.conflicts),[4,0,0,184,127,36,40,185]);
 assert.deepEqual(before.map(p=>p.foreground),after.map(p=>p.foreground));
});

test('both grid scales cover the actor and have independent strides and limits',()=>{
 for(const grid of [coarse,fine]){
  const position=grid.displacement(grid.readGrid([]));
  for(const p of [[0,1741,128],[284,1100,-116],[-222,2,169]]){
   assert.deepEqual(position(...p,[]),p);
  }
 }
 assert.throws(()=>fine.readGrid([[103,8,0,0]]),/stretch/);
 assert.doesNotThrow(()=>coarse.readGrid([[103,8,0,0]]));
});

test('the trouser rise extends the centre seam without reversing its surface or shifting the pocket',async()=>{
 const {finishRise}=await import('../scripts/play/rook-pockets.mjs');
 const src={p:[],n:[],uv:[]};
 for(let y=610;y<=960;y++){
  src.p.push(0,y/1000-.92,0);src.n.push(0,1,0);
 }
 src.p.push(.032,-.10,-.12,.042,-.13,.03);src.n.push(0,0,-1,0,1,0);
 const d={key:'trouser seat',pos:[0,.92,0],scale:[1,1,1],basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m:src}};
 finishRise(d);
 const {p,n,uv}=d.obj.m;
 assert.notEqual(p,src.p);
 assert.equal(uv,src.uv);
 assert.ok(Math.abs(p[(790-610)*3+1]-(.790-.92-.058))<1e-12);
 for(let i=4;i<p.length-6;i+=3)assert.ok(p[i]-p[i-3]>.00037);
 assert.deepEqual(p.slice(-6,-3),src.p.slice(-6,-3));
 assert.ok(Math.abs(Math.hypot(...n.slice(-3))-1)<1e-10);
 assert.ok(n.at(-3)<0&&n.at(-1)<0);
 assert.throws(()=>finishRise({...d,key:'sleeve'}),/standing trouser/);
 assert.throws(()=>solveFit([],{},null,'',{garments:true}),/fine lattice/);
});

test('the rear pockets follow a sloping seat with turned edges on both sides',async()=>{
 const {trouserPockets}=await import('../scripts/play/rook-pockets.mjs');
 // Two rear panel triangles. A constant shift in the backing surface
 // must also shift every pocket corner in depth.
 function panel(shift){
  const m={p:[],n:[],uv:[],c:[],e:[],panelUV:[]};
  for(const [x,y] of [[-180,790],[-180,970],[180,970],[-180,790],[180,970],[180,790]]){
   m.p.push(x/1000,y/1000,(-144+.06*x+shift)/1000);
   m.n.push(.06,0,-1);m.uv.push(.2,.1);m.c.push(.3,.4,.5);
   m.panelUV.push(.2,.1,.8);m.e.push(-1);
  }
  const d={key:'trouser seat',scale:[1,1,1],pos:[0,0,0],basis:[[1,0,0],[0,1,0],[0,0,1]],obj:{m}};
  trouserPockets(d);
  assert.equal(m.e.length,6);
  return d.obj.m;
 }
 const a=panel(0),b=panel(2);
 assert.equal(a.e.length*3,a.p.length);
 assert.equal(a.uv.length,a.e.length*2);
 for(const k of ['n','c','panelUV'])assert.equal(a[k].length,a.p.length);
 const sides=[0,0],backs=[0,0];
 for(let i=18;i<a.p.length;i+=3){
  const x=a.p[i],z=a.p[i+2],side=+(x>0);
  assert.ok(Math.abs(x)>.03&&Math.abs(x)<.16);
  assert.ok(Math.abs(b.p[i+2]-z-.002)<1e-8);
  assert.ok(Math.abs(Math.hypot(a.n[i],a.n[i+1],a.n[i+2])-1)<1e-7);
  if(z<-.144+.06*x)sides[side]++;
  else backs[side]++;
 }
 assert.ok(sides[0]>0&&sides[0]===sides[1]);
 assert.ok(backs[0]>0&&backs[0]===backs[1]);
});
