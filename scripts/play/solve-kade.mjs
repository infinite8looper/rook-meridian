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
import {kadeLandmarks} from './kade-portrait.mjs';
import {browColumns,fittingMask,shoulderClass} from './kade-edges.mjs';
import {buildKade} from './kade-pattern.mjs';
import {registerKade} from './kade-registration.mjs';

const [donor,path,option]=process.argv.slice(2);
if(!path||existsSync(path)||(option&&option!=='--crop'))throw Error('Expected MPFB_FOLDER NEW_FIT.json [--crop]');
const crop=option==='--crop';
const source=name=>fileURLToPath(new URL(name,import.meta.url));
const data=prepareCast(source('../../docs/art-reference/hearth/kade-01/'),donor);
const base=buildKade(data);
// The crown fit starts after calibration. Never feed its own output
// back into the input, or refit cameras while changing the haircut.
const model=crop?registerKade(data,base,{fitHair:false}).filter(m=>m.vertices.some(p=>p[1]>1450)):base;
const cwd=mkdtempSync(join(tmpdir(),'rook-kade-fit-'));
try{
 const vertices=[],triangles=[],groups=[],surface=[];
 for(const m of model){
  const off=vertices.length/3;
  for(const p of m.vertices)vertices.push(...p);
  for(const t of m.triangles)triangles.push(t[0]+off,t[1]+off,t[2]+off);
  const material=m.kind==='body'||m.kind==='eye'?3:crop&&m.layer==='hair'?4:shoulderClass(m);
  for(const t of m.triangles)surface.push(material);
  groups.push([m.name,m.layer,off,vertices.length/3]);
 }
 const save=(name,arr)=>writeFileSync(join(cwd,name),Buffer.from(arr.buffer));
 save('surface.bin',new Uint8Array(surface));
 save('v.bin',new Float32Array(vertices));
 save('f.bin',new Int32Array(triangles));
 for(const [key,v] of Object.entries(data.views)){
  const outline=crop?data.detections[key].contours:kadeContours(key,data.detections[key].contours,v.width,v.height,intervals);
  const mask=new Uint8Array(v.width*v.height);
  for(let y=0;y<v.height;y++)for(const [l,r] of intervals(outline,y+.5))
   mask.fill(1,y*v.width+Math.ceil(l-.5),y*v.width+Math.ceil(r-.5));
  save(key+'.bin',mask);
  // The sixth portrait only contributes to the final hairline pass.
  const regions=fittingMask(key,v.width,v.height);
  if(regions)save(key+'.regions',regions);
 }
 // Camera constraints follow the sculpt. Use only central landmarks
 // when the opposite eye is occluded in a profile.
 const anchors=[
  [1,2.3,1570,129],[13,2.8,1547,120],[152,2.4,1509,106],
  [468,31.2,1608.5,108],[473,-26,1608.5,110],[168,2,1608,116],
  [61,23,1545,109],[291,-18,1545,111],[17,2.7,1537,120],
  [176,24,1513,98],[400,-20,1513,98],[6,2,1601,119]
 ].map(([id,...p])=>[id,kadeLandmarks(p)]);
 writeFileSync(join(cwd,'data.json'),JSON.stringify({groups,anchors,browColumns,views:data.views,detections:data.detections,crop}));
 execFileSync(process.env.CXX||'c++',['-O3','-std=c++17','-fPIC','-shared',source('fit-kade.cpp'),'-o','scan.so'],{cwd});
 const env={...process.env,OPENBLAS_NUM_THREADS:'1',VECLIB_MAXIMUM_THREADS:'1'};
 execFileSync(process.env.ROOK_PYTHON||'python3',[source('fit-kade.py'),resolve(path)],{cwd,env,stdio:'inherit'});
}finally{
 rmSync(cwd,{recursive:true,force:true});
}
