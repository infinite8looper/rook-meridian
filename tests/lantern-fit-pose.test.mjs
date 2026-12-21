import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {post} from '../scripts/play/lantern-fit-reach.mjs';
import {contact} from '../scripts/play/lantern-fit-contact.mjs';
import {workshop} from '../scripts/play/lantern-fit-stage.mjs';

const {camera}=JSON.parse(readFileSync('docs/reference/lantern-fit/press.json'));

test('Lantern collar and crosspin put solid steel beneath the palm',()=>{
 assert.ok(post([.252,1.041,-.086])<0);
 assert.ok(post([.252,1.027,-.022])<0);
 assert.ok(Math.abs(post([.252,1.050,-.086])-.002)<1e-8);
 assert.ok(post([.3,1.061,-.086])>0);
});

test('Hand checks detect a crossing even when no vertex sits in the metal',()=>{
 function check(z){
  const sample=contact();
  const a=[[0,0,0],[.1,0,0],[0,.1,0]],b=[[.02,.02,-.01+z],[.02,.02,.01+z],[.06,.02,.01+z]];
  sample.insert('steel',[0,1,2],i=>a[i],0);
  assert.throws(()=>sample.result(),/Missing comparison/);
  sample.insert('skin',[0,1,2],i=>b[i],1);
  return sample.result();
 }
 assert.equal(check(0).intersections,1);
 assert.equal(check(.03).intersections,0);
});

test('The private set registers one clamp and the motor pool pair without moving the original equipment',()=>{
 const {run,draw}=workshop(128,72);
 const actors=[];
 const frame=draw({...camera,probe:true,pose:a=>actors.push(a.role)});
 assert.deepEqual(actors.sort(),['kade','rook']);
 const raw=run('Landmarks.lanternWorkshop().p');
 const count=positions=>{
  let n=0;
  for(let j=0;j<positions.length;j+=3)if(Math.abs(positions[j]-.252)<.044&&Math.abs(positions[j+1]-1.048)<.0001) n++;
  return n;
 };
 assert.equal(count(raw),0);
 assert.ok(count(frame.shopPoints)>16);
 assert.equal(frame.cam.fov,camera.fov);
});

const wardrobe=process.env.ROOK_FIT_COSTUME,mair=process.env.ROOK_FIT_MAIR;
test('Fitted press keeps all three heads registered and the working hands outside both tools',{skip:!wardrobe||!mair},()=>{
 const out=mkdtempSync(join(tmpdir(),'lantern-fit-'));
 try{
  execFileSync(process.execPath,['scripts/play/lantern-fit-study.mjs',out,wardrobe,mair,'--candidate','--draft']);
  const data=JSON.parse(readFileSync(join(out,'marks.json')));
  for(const key of ['rook','kade','mair']){
   assert.ok(data.actors[key].mean<5);
   assert.equal(data.contacts[key].intersections,0);
  }
  for(const side of data.contacts.rook.hands)assert.equal(side.intersections,0);
  assert.ok(data.clamp.pads>0&&data.clamp.nearest>0&&data.clamp.nearest<2);
  assert.ok(data.knee>3000);
  assert.ok(data.contacts.mair.nearEnvelope>0);
  assert.equal(data.contacts.mair.support.intersections,0);
  for(const part of [data.contacts.rook,data.contacts.kade,data.contacts.mair,data.contacts.mair.support])assert.ok(part.nearestMm>0&&part.nearestMm<2);
 }finally{rmSync(out,{recursive:true,force:true})}
});
