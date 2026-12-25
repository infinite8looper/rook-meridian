import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {game} from '../scripts/game-vm.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const open=bytes=>bytes[0]===0x1f&&bytes[1]===0x8b?gunzipSync(bytes):bytes;
const run=game(),light=run('castLight'),motor=run('motorCast'),story=run('storyCast'),seated=run('hearthSeated');
const name=path=>path.replace('assets/cast/','').replace('.bin','');
const people=new Map();
for(const role of Array.from(motor.roles))if(light.lists.has(name(motor.path(role))))people.set(name(motor.path(role)),motor.install(role,read(motor.path(role))));
for(const role of Array.from(story.roles))if(light.lists.has(name(story.path(role))))people.set(name(story.path(role)),story.install(role,open(read(story.path(role)))));
const take=seated.install(open(read(seated.path)),head=>new TextDecoder().decode(head));
for(const role of ['rook','kade'])people.set(seated.lightName(role),take.cast[role]);
const list=file=>gunzipSync(read(light.file('assets/cast/'+file+'.bin')));

test('every light figure fits the current study of its person and is much smaller',()=>{
 assert.deepEqual(readdirSync(new URL('../assets/cast/light/',import.meta.url)).filter(f=>f.endsWith('.bin')).map(f=>f.slice(0,-4)).sort(),Array.from(light.lists).sort());
 assert.deepEqual([...people.keys()].sort(),Array.from(light.lists).sort());
 for(const [file,data] of people){
  light.install(data,list(file));
  const small=light.figure(data),full=data.mesh.castIndex.length/3,count=small.mesh.castIndex.length/3;
  assert.ok(count<=100000&&count<full*.42,file+' has '+count+' of '+full);
  assert.ok(small.first.length<65536&&small.first.length===small.finish.length&&small.xyz.length===3*small.first.length,file);
  assert.equal(small.mesh.uv?.length,data.mesh.uv?.length&&2*small.first.length,file);
 }
});

test('a light point keeps the place, joints and pigment of the same point on the full figure',()=>{
 for(const [file,data] of people){
  const small=light.figure(data),{points}=data.light;
  for(let i=0;i<points.length;i+=97){
   const j=points[i];
   assert.deepEqual([small.first[i],small.second[i],small.weight[i],small.mouth[i],small.finish[i]],[data.first[j],data.second[j],data.weight[j],data.mouth[j],data.finish[j]],file);
   for(let k=0;k<3;k++){assert.equal(small.xyz[3*i+k],data.xyz[3*j+k]);assert.equal(small.albedo[3*i+k],data.albedo[3*j+k])}
  }
  if(data.press)assert.equal(small.press.side,data.press.side);
  assert.ok(small.shadowPoints===data.shadowPoints||small.shadowPoints.length>0);
 }
});

test('a list made for another study is refused',()=>{
 assert.throws(()=>light.install(people.get('kade-19'),list('rook-17')),/does not fit/);
});

test('Canvas always draws the light figure, and a graphics card only a small one until the camera cuts',()=>{
 const rook=people.get('rook-17'),small=light.figure(rook),actor={role:'rook',pos:[0,0,0]};
 assert.equal(light.pick(rook,actor,{gl:null}),small);
 const V=run('V'),lookAt=run('lookAt');
 const view=z=>Object.assign(lookAt([0,1,-z],[0,1,0],.8));
 const card=z=>({gl:{},softwareGL:false,cam:view(z),lens:[.68,.42]});
 const r=card(14);
 assert.equal(light.pick(rook,actor,r),small,'far off');
 // The camera creeps in. The figure holds, then is full before it is close.
 let changes=0,last=small,size;
 for(let z=14;z>2;z-=.05){
  r.cam=view(z);const now=light.pick(rook,actor,r);
  if(now!==last){changes++;last=now;size=1.75/(2*z*.42)}
 }
 assert.equal(changes,1);assert.equal(last,rook);assert.ok(size<.92,'full by '+size);
 // Backing off again in the same shot does not change it back.
 for(let z=2;z<14;z+=.05){r.cam=view(z);assert.equal(light.pick(rook,actor,r),rook)}
 r.cam=view(20);assert.equal(light.pick(rook,actor,r),small,'after a cut');
 assert.equal(light.pick(rook,actor,card(2)),rook,'a close shot');
});

test('a posed light figure stays on the surface of the full one',()=>{
 const canvas={gl:null,mesh(){},cam:run('lookAt')([0,1.4,3],[0,1.2,0],.8),lens:[.6,.4]};
 const rook=motor.standing('rook'),actor={role:'rook',pos:[0,0,0],yaw:0,look:[1,1.6,4],phase:0,along:0,distance:1,eye:[0,1.4,3],jaw:.4,fitted:rook};
 const list=rook.light;assert.ok(list,'the standing figure shares the list');
 rook.light=null;motor.draw(actor,1,canvas);const full=rook.mesh.p.slice();
 rook.light=list;motor.draw(actor,1,canvas);const small=light.figure(rook);
 let most=0;
 for(let i=0;i<list.points.length;i++)for(let k=0;k<3;k++)most=Math.max(most,Math.abs(small.mesh.p[3*i+k]-full[3*list.points[i]+k]));
 assert.equal(most,0);assert.equal(rook.frames,small.frames);
 for(let i=0;i<small.mesh.n.length;i+=3)assert.ok(Math.abs(Math.hypot(small.mesh.n[i],small.mesh.n[i+1],small.mesh.n[i+2])-1)<1e-5);
});
