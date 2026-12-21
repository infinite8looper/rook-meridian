import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';

const path='docs/reference/motor-pool/';
const read=name=>JSON.parse(readFileSync(path+name));
test('the opening fit uses the current actor skeletons, with one lens and no stretched arms',()=>{
 const {skeletons}=JSON.parse(execFileSync(process.execPath,['scripts/play/motor-blocking.mjs','--measure']));
 const {camera,...fit}=read('fit.json');
 assert.ok(camera.focal>0&&camera.eye[1]>1);
 const gap=(a,b)=>Math.hypot(...a.map((x,k)=>x-b[k]));
 const sub=(a,b)=>a.map((x,i)=>x-b[i]);
 for(const [id,m] of Object.entries(skeletons)){
  const {chest:[a,b,c],belt,left,right}=fit[id];
  const [sa,sb,sc]=[a,b,c].map(Math.sin),[ca,cb,cc]=[a,b,c].map(Math.cos);
  for(const [index,{s,e,w}] of m.bones.entries()){
   const [x,y,z]=sub(s,[0,.93,0]),u=x*cc-y*sc,v=x*sc+y*cc;
   const shoulder=[ca*u-sa*sb*v+sa*cb*z,cb*v+sb*z,-sa*u-ca*sb*v+ca*cb*z].map((n,i)=>n+belt[i]);
   const {elbow,wrist}=[left,right][index];
   assert.ok(Math.abs(gap(shoulder,elbow)-gap(s,e))<.001,id+' upper arm');
   assert.ok(Math.abs(gap(wrist,elbow)-gap(e,w))<.001,id+' forearm');
  }
 }
});

test('the opening comparison measures the posed vertices and keeps artwork out of the 3D render',
 {skip:process.env.ROOK_FIT_ART!=='1'},t=>{
 const out=mkdtempSync(join(tmpdir(),'rook-frame-'));
 t.after(()=>rmSync(out,{recursive:true,force:true}));
 execFileSync(process.execPath,['scripts/play/motor-blocking.mjs',out]);
 const {measured,contacts}=JSON.parse(readFileSync(join(out,'marks.json')));
 assert.deepEqual(Object.keys(measured).sort(),Object.keys(read('targets.json')).sort());
 for(const id of ['light0','light1','cup','torch','bearing','case','plate'])assert.ok(measured[id].error<15,id);
 for(const id of ['rook','kade'])for(const feature of ['eyeR','eyeL','nose','lip'])assert.ok(measured[id+feature].error<28,id+feature);
 assert.equal(Object.keys(contacts).length,4);
 for(const [id,low] of Object.entries(contacts))for(const mm of low)assert.ok(Number.isFinite(mm)&&mm>=0,id);
 const second=JSON.parse(readFileSync(join(out,'attention','marks.json')));
 assert.equal(second.time,1.06);
 assert.deepEqual(second.contacts,contacts);
 for(const id of ['plate','cup','hook','rookRwrist','kadeRwrist'])assert.deepEqual(second.measured[id],measured[id]);
 for(const id of ['rook','kade']){
  const lip=id+'lip';
  assert.ok(second.measured[lip].actual[1]>measured[lip].actual[1]+20);
  assert.ok(second.measured[lip].error<20);
 }
 const actual=readFileSync(join(out,'render.png')),reference=readFileSync(join(out,'reference.png'));
 assert.equal(actual.equals(reference),false);
 for(const image of [actual,reference])assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1672,941]);
});
