import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {runInNewContext} from 'node:vm';
import {captureHair,groom} from '../scripts/play/tailor-hair.mjs';
import {fibres,fibreSource} from '../scripts/play/rook-fringe.mjs';
import {mannequin,prepare} from '../scripts/play/review-layers.mjs';
import {fitJaw} from '../scripts/play/rook-jaw-fit.mjs';
import {project} from '../scripts/play/reference-tailor.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';

const art='docs/art-reference/hearth/rook-01';
const {views,data,detections,joints}=prepare(art);
test('offline fibre material agrees with the calibrated studio sampler',()=>{
 const pixels=execFileSync('ffmpeg',['-v','error','-i',art+'/face.png','-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:7e6});
 const source={w:1536,pixels};
 const rig=Array.from({length:6},(_,i)=>views['face-'+(i+1)].camera);
 const offline=runInNewContext(fibreSource()+';makeFibres')(source,rig);
 const studio=fibres(source,rig);
 for(const y of [1540,1600,1680,1730])for(let k=0;k<32;k++){
  const q=[93*Math.cos(k*Math.PI/16),y,107*Math.sin(k*Math.PI/16)],a=[],b=[];
  studio(...q,a,0);offline(...q,b,0);
  assert.ok(a.length===4&&a.every(Number.isFinite));
  assert.deepEqual(a,b);
 }
});

test('independent roots and curls cover all six portraits with one stationary body',{skip:!process.env.ROOK_DONOR},()=>{
 const {body}=fitJaw(mannequin(process.env.ROOK_DONOR,joints),{views,detections});
 const before=JSON.stringify(body);
 const source=captureHair();
 assert.equal(source.locks.length,1484);
 const fitting={views:Object.fromEntries(['face-1','face-2','face-3','face-4','face-5','body-2','body-6'].map(k=>[k,data.views[k]]))};
 const hair=groom(body,source,{data:fitting});
 assert.equal(JSON.stringify(body),before);
 assert.equal(hair.filter(m=>m.name.endsWith(' locks')).reduce((n,m)=>n+9*m.triangles.length,0),source.p.length);
 assert.ok(hair.some(m=>m.name==='Hair roots'));
 assert.ok(hair.every(m=>m.layer==='hair'&&m.vertices.every(q=>q.every(Number.isFinite))));
 const colors=Object.fromEntries([body,...hair].map(m=>[m.kind,'#ffffff']));
 colors.body='#0000ff';
 for(let i=1;i<=6;i++){
  const view=data.views['face-'+i];
  const projectPoint=p=>[...project(view,p),view.sin*p[0]+view.cos*p[2]];
  const px=shadeConstruction([body,...hair],projectPoint,colors,512,512,view.sin,view.cos);
  let intersection=0,union=0;
  for(let q=0;q<512*246;q++){
   const ref=!!view.mask[q],rendered=!!px[4*q+3];
   intersection+=ref&&rendered;union+=ref||rendered;
  }
  assert.ok(intersection/union>(i===6?.90:.93),view.name+' upper silhouette '+intersection/union);
  if(i===3||i===5){
   // Check both sides in portrait pixels. The sweep should fill the
   // bare patch over the pinna and leave the ear itself visible.
   const fraction=(x,y,w,h)=>{
    let covered=0;
    for(let a=x;a<x+w;a++)for(let b=y;b<y+h;b++)if(px[4*(b*512+a)])covered++;
    return covered/(w*h);
   };
   assert.ok(fraction(i===3?266:240,204,21,23)<.08,'ear hidden '+i);
   assert.ok(fraction(i===3?294:222,185,11,16)>.65,'sideburn missing '+i);
   assert.ok(fraction(i===3?248:261,164,31,15)>.85,'bare temple '+i);
  }
 }
});
