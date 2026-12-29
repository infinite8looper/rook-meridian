import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {earMaps08,iris08} from '../scripts/play/marr-portrait.mjs';
import {shadeConstruction} from '../scripts/play/tailor-render.mjs';
import {marrPalette,marrVersion} from '../scripts/play/review-marr.mjs';

test('Each Marr revision supplies its own material dependencies and previous renderer',()=>{
 let prev;
 for(let i=3;i<=8;i++){
  const v=marrVersion('0'+i);
  assert.equal(v.priorFinish,prev);
  assert.equal(new Set(v.helpers).size,v.helpers.length);
  if(prev)assert.ok(v.helpers.includes(prev));
  prev=v.finish;
 }
 assert.throws(()=>marrVersion('09'),/Unknown/);
});

test('A grey hair crossing an ear or a warm pixel off the traced edge cannot tint a padded sample',()=>{
 const cell=[0,0,512,512],face={w:512,pixels:new Uint8Array(512*512*4)};
 for(let i=0;i<512*512;i++)face.pixels.set([181,126,103,255],4*i);
 for(const x of [224,289])face.pixels.set([77,74,71,255],4*(214*512+x));
 face.pixels.set([255,67,35,255],4*(181*512+273));
 const charts=earMaps08({face},{'face-3':{cell},'face-5':{cell}});
 for(const [i,{distance,atlas}] of charts.entries()){
  const hair=214*512+[224,289][i];
  assert.equal(distance[hair-1],0);
  assert.equal(distance[hair],1);
  assert.ok(distance[181*512+273]>0);
  for(const j of [hair,181*512+273])assert.deepEqual([...atlas.slice(3*j,3*j+3)],[181,126,103]);
 }
});

test('Both eyes retain a dark pupil, brown iris and lighter sclera under varying incidence',()=>{
 for(const side of [-1,1]){
  const red=(u,v=0,theta=0)=>{
   const p=[];
   iris08(p,u,v,u*side,99.89,Math.sin(theta),Math.cos(theta),2.4,-5);
   assert.ok(p.every(c=>Number.isFinite(c)&&c>=0&&c<=255));
   return p[0];
  };
  assert.ok(red(0)<red(4)&&red(4)<red(7));
  for(let t=-90;t<=90;t+=5)for(let u=-12;u<=12;u++)red(u,1,t*Math.PI/180);
 }
});

const html=process.env.MARR_REVIEW&&readFileSync(join(process.env.MARR_REVIEW,'index.html'),'utf8');
const skip=!html?.includes('Olin Marr · Neutral study 08');
test('Marr 08 has two seated globes, open in profile and hidden behind the head',{skip},t=>{
 const study=JSON.parse(html.match(/joints\}=(.+);\n/)[1]);
 const parts=study.model.filter(m=>['skin','eye'].includes(m.kind));
 assert.deepEqual(parts.map(m=>m.kind),['skin','eye','eye']);
 for(const [i,[x,y,z]] of parts[0].eyes.entries()){
  const [u,v,w]=parts[i+1].vertices[0];
  assert.ok(Math.hypot(x-u,y-v)<.002);
  assert.ok(Math.abs(w-z-17.08)<.002);
 }
 const counts=[];
 for(let yaw=-165;yaw<=180;yaw+=15){
  const s=Math.sin(yaw*Math.PI/180),c=Math.cos(yaw*Math.PI/180);
  const eyes=[0,0];
  shadeConstruction(parts,([x,y,z])=>[288+2.5*(s*z-c*x),2.5*(1637-y),s*x+c*z],
   marrPalette,576,118,s,c,(_,pixels,ids,xyz,depth)=>{
    for(let i=0;i<ids.length;i++){
     if(!depth[i]||!ids[i])continue;
     const y=xyz[i*3+1];
     assert.ok(y>1607&&y<1619,'Unexpected exposed globe at '+yaw+'° and y='+y);
     eyes[ids[i]-1]++;
    }
   });
  counts.push(eyes);
  const [near,far]=yaw>=0?eyes:[eyes[1],eyes[0]];
  if(Math.abs(yaw)<=90)assert.ok(near>85,'Lost near eye at '+yaw);
  if(Math.abs(yaw)<=45)assert.ok(far>200,'Lost far eye at '+yaw);
  if(Math.abs(yaw)>=90)assert.equal(far,0);
  if(Math.abs(yaw)>=135)assert.equal(near,0);
 }
 t.diagnostic('Right/left openings from -165° every 15° in pixels '+JSON.stringify(counts));
});
