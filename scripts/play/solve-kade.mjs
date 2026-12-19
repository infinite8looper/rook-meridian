// Offline numerical fit. Build the unmoved, individually cut layers,
// then estimate the camera and a single field of 3D displacements.
import {execFileSync} from 'node:child_process';
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareCast} from './cast-measure.mjs';
import {intervals} from './cast-wardrobe.mjs';
import {kadeContours} from './kade-contours.mjs';
import {buildKade} from './kade-pattern.mjs';

const [donor,path]=process.argv.slice(2);
if(!path||existsSync(path))throw Error('Expected MPFB_FOLDER NEW_FIT.json');
const source=name=>fileURLToPath(new URL(name,import.meta.url));
const data=prepareCast(source('../../docs/art-reference/hearth/kade-01/'),donor);
const model=buildKade(data);
const cwd=mkdtempSync(join(tmpdir(),'rook-kade-fit-'));
try{
 const vertices=[],triangles=[],groups=[];
 for(const m of model){
  const off=vertices.length/3;
  for(const p of m.vertices)vertices.push(...p);
  for(const t of m.triangles)triangles.push(t[0]+off,t[1]+off,t[2]+off);
  groups.push([m.name,m.layer,off,vertices.length/3]);
 }
 const save=(name,arr)=>writeFileSync(join(cwd,name),Buffer.from(arr.buffer));
 save('v.bin',new Float32Array(vertices));
 save('f.bin',new Int32Array(triangles));
 for(const [key,v] of Object.entries(data.views)){
  const outline=kadeContours(key,data.detections[key].contours,v.width,v.height,intervals);
  const mask=new Uint8Array(v.width*v.height);
  for(let y=0;y<v.height;y++)for(const [l,r] of intervals(outline,y+.5))
   mask.fill(1,y*v.width+Math.ceil(l-.5),y*v.width+Math.ceil(r-.5));
  save(key+'.bin',mask);
 }
 writeFileSync(join(cwd,'data.json'),JSON.stringify({groups,views:data.views,detections:data.detections}));
 execFileSync(process.env.CXX||'c++',['-O3','-std=c++17','-fPIC','-shared',source('fit-kade.cpp'),'-o','scan.so'],{cwd});
 const env={...process.env,OPENBLAS_NUM_THREADS:'1',VECLIB_MAXIMUM_THREADS:'1'};
 execFileSync(process.env.ROOK_PYTHON||'python3',[source('fit-kade.py'),resolve(path)],{cwd,env,stdio:'inherit'});
}finally{
 rmSync(cwd,{recursive:true,force:true});
}
