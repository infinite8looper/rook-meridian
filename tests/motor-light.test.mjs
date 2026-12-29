import test from 'node:test';
import assert from 'node:assert/strict';
import {guardShade} from '../scripts/play/motor-yoke.mjs';
import {earShadow} from '../scripts/play/motor-ear-light.mjs';
import {motorDepth} from '../scripts/play/motor-depth.mjs';
import {makeFringe,dressFringe} from '../scripts/play/motor-fringe.mjs';
import {resolveHair} from '../scripts/play/motor-fibres.mjs';
import {contactLight} from '../scripts/play/motor-contact.mjs';
import {hangarAir} from '../scripts/play/motor-lens.mjs';
import {complexion} from '../scripts/play/motor-complexion.mjs';
import {apronLight,lipRecess,rookCornea} from '../scripts/play/motor-light.mjs';

test('a strand keeps its off-centre projection and partial coverage behind a nearer object',()=>{
 const basis=[[1,0,0],[0,1,0],[0,0,1]],pos=[3.5,1.5,1];
 const draw={pos,basis,scale:[1,1,1],obj:{m:{p:[0,0,0]}}};
 const camera={basis,eye:[0,0,0]};
 let passes=0;
 const raster={width:14,height:10,sx:1,sy:1,depth:new Float32Array(140),
  frame:{data:new Uint8ClampedArray(140*4).fill(9)},
  mesh(layer,cam){
   passes++;
   assert.equal(layer,draw);
   // The original (10.5,3.5) sample stays at the centre of the
   // patch at both sample rates.
   assert.equal(this.width,this.height);
   const half=this.width/2;
   assert.equal(half+this.sx*(pos[0]+cam.basis[0][2]),half);
   assert.equal(half-this.sy*(pos[1]+cam.basis[1][2]),half);
   for(let y=0;y<this.height;y++)for(let x=0;x<half;x++){
    const pixel=y*this.width+x;
    this.depth[pixel]=1;
    this.frame.data.set([99,54,18,255],pixel*4);
   }
  }};
 const idx=14*3+10;
 raster.depth[idx+1]=1.5;
 for(const samples of [1,2]){
  raster.frame.data.fill(9);
  resolveHair(draw,camera,raster,samples);
  // Half the filter plus half the centre column is lit. A box
  // average would leave an overly bright edge in the 2x shot.
  let sum=1;
  for(let k=1;k<=4*samples;k++)sum+=2*Math.exp(-k*k/(4.5*samples*samples));
  const expected=[90,45,9].map(delta=>Math.round(9+delta*(.5+.5/sum)));
  assert.deepEqual([...raster.frame.data.slice(4*idx,4*idx+8)],[...expected,9,9,9,9,9]);
  assert.equal(raster.depth[idx+1],1.5);
 }
 resolveHair({...draw,pos:[30,1,1]},camera,raster);
 assert.equal(passes,2);
});

test('orthographic depth resolves the nearest surface and clips a rectangular map',()=>{
 const map=new Float32Array(50),x=[-1,4,2,-1,4,2],y=[2,2,10,2,2,10];
 const heights=[1,1,1,1,1,9];
 for(const faces of [[0,1,2,5,4,3],[3,4,5,2,1,0]]){
  motorDepth(null,faces,5,x,y,heights,map);
  assert.equal(map[8*5+2],7);
  assert.equal(map[4*5+1],3);
  assert.equal(map[0],-Infinity);
 }
 motorDepth(null,[],5,x,y,heights,map);
 assert.ok(map.every(q=>q===-Infinity));
});

test('ear lighting measures recessed skin on both sides and leaves hair and cheeks alone',()=>{
 // The first skin point sits 4 mm under a square flap of hair.
 // The second sits beyond it. The last point is on the jaw.
 for(const sign of [-1,1]){
  const xyz=Float32Array.from([.068,1.591,.015,.08,1.591,.015,
   .072,1.57,-.005,.072,1.57,.035,.072,1.612,.035,.072,1.612,-.005,
   .068,1.52,.015],(x,i)=>i%3?x:x*sign);
  const m={xyz,finish:[2,2,1,1,1,1,2],mesh:{castIndex:[2,3,4,4,5,2]}};
  const copy=xyz.slice(),value=earShadow(m);
  assert.ok(value[0]>.65&&value[0]<=1);
  assert.ok(value.slice(1).every(q=>q===0));
  assert.deepEqual(earShadow(m),value);
  assert.deepEqual(xyz,copy);
 }
});

function fixture(){
 const actor={role:'kade',restHands:true,pos:[0,0,0],yaw:0};
 const handLight={x0:-.2,z0:-.2};
 const room={cast:[actor],tag:[0,.98,0],handLight};
 const faces=[{mode:0,deckLight:handLight},{mode:17,deckLight:handLight},{mode:17}];
 const p=new Float32Array([-.007,.989,-.009,.007,.989,-.009,0,.989,.009]);
 const actors={kade:{mesh:{p,castIndex:[0,1,2]}}};
 return {actor,actors,room,faces};
}
function sample({density,x0,z0,w,pixels},x,z){
 return pixels[Math.floor((z-z0)*density)*w+Math.floor((x-x0)*density)];
}
test('a planted pad shadows the enamel more than the lower deck and follows the key',()=>{
 const {actor,actors,room,faces}=fixture();
 const cast=()=>{
  faces[0].deckLight=faces[1].deckLight=room.handLight;
  contactLight(room,actors,faces);
  return faces.map(o=>o.deckLight);
 };
 const [plate,deck,other]=cast();
 assert.equal(other,undefined);
 const dark=sample(plate,0,0);
 assert.ok(dark<55&&dark<sample(deck,0,0));
 actor.pos[0]=room.tag[0]=.04;
 const [next,bench]=cast();
 assert.equal(sample(next,0,0),255);
 assert.equal(sample(bench,0,0),255);
 assert.equal(sample(next,.04,0),dark);
 actor.pos[1]=.36;
 assert.equal(sample(cast()[0],.04,0),255);
});

test('the prelit ignition plate keeps its shadows and the loop keeps the work lamps',()=>{
 const {actor,actors,room,faces}=fixture();
 faces[0].obj={m:{surfaceAtlas:'art/hearth-handover.webp'}};
 contactLight(room,actors,faces);
 const plate=faces[0].deckLight;
 assert.ok(sample(plate,0,0)<45);
 assert.equal(sample(plate,.09,0),148);
 assert.equal(sample(plate,.09,.105),255);
 assert.equal(sample(faces[1].deckLight,.09,0),255);
});

test('lighting is deterministic on a repeated pose and leaves normals and positions intact',()=>{
 const {room,actors,faces}=fixture();
 const m=actors.kade,{p}=m.mesh,original=p.slice();
 const n=new Float32Array([0,1,0,0,1,0,0,1,0]);
 Object.assign(m.mesh,{n,c:new Float32Array(9)});
 Object.assign(m,{role:'kade',xyz:p.slice(),finish:[2,2,2],albedo:new Float32Array(9).fill(.5),blink:[0,0,0],first:[10,10,10]});
 room.camera={eye:[1,1,0]};room.lamps=[[0,1,1],[.2,1.6,.2]];
 apronLight(room,actors,faces);
 const rgb=m.mesh.c.slice();
 assert.ok(rgb.every(v=>v>0&&Number.isFinite(v)));
 assert.equal(m.mesh.castLit,true);
 room.lamps[1][1]=2;
 apronLight(room,actors,faces);
 assert.notDeepEqual(m.mesh.c,rgb);
 room.lamps[1][1]=1.6;
 apronLight(room,actors,faces);
 assert.deepEqual(m.mesh.c,rgb);
 assert.deepEqual(p,original);
 assert.deepEqual(m.mesh.n,new Float32Array([0,1,0,0,1,0,0,1,0]));
});

test('neutral lip depth shades skin inside the mouth but spares cheek, teeth and tongue',()=>{
 const xyz=[-.02,1.53,.09, .02,1.53,.09, 0,1.57,.09, 0,1.55,.078, .001,1.55,.09,
  .001,1.55,.078, .001,1.55,.078, .022,1.55,.078];
 const mask=lipRecess({xyz,finish:new Uint8Array(8).fill(2),
  oral:[0,0,0,0,0,3,2,0],mesh:{castIndex:[0,1,2]},meta:{joints:{'face-13':[0,1.55,.09]}}});
 assert.deepEqual([...mask],[0,0,0,255,0,0,0,0]);
});

test('inner cheek stays in shadow and enamel receives light through moving lips',()=>{
 const {room,actors,faces}=fixture();
 const m=actors.kade,{p}=m.mesh;
 room.camera={eye:[1,1,0]};room.lamps=[[0,1,1],[.2,1.6,.2]];
 Object.assign(m.mesh,{n:[0,1,0,0,1,0,0,1,0],c:new Float32Array(9)});
 Object.assign(m,{role:'kade',xyz:[0,1.55,.09,0,1.54,.09,0,1.54,.084],
  meta:{joints:{'face-13':[0,1.55,.09]},lips:{upper:[0],lower:[1]}},
  frames:[null,[1,0,0,0,0,1,0,0,0,0,1,0]],oral:[1,2,3],
  finish:[2,2,2],albedo:new Float32Array(9).fill(.5),blink:[0,0,0],first:[1,1,1]});
 const sample=gap=>{
  p[1]=p[4]+gap;
  apronLight(room,actors,faces);
  return m.mesh.c.slice();
 };
 const closed=sample(0),open=sample(.009);
 assert.ok(open[6]>closed[6]+.1);
 assert.ok(open[0]<.36&&open[0]<open[6]);
 assert.deepEqual(sample(0),closed);
 m.xyz[8]=.081;
 const upper=sample(.009);
 m.oral[2]=4;
 const lower=sample(.009);
 assert.ok(lower[6]>upper[6]&&upper[6]<open[6]);
 assert.ok(lower[6]>sample(0)[6]+.1);
 m.rounding=.48;
 const rounded=sample(.009);
 assert.ok(rounded[6]<lower[6]*.55);
 assert.deepEqual(rounded.slice(0,6),lower.slice(0,6));
 m.rounding=0;
 assert.deepEqual(sample(.009),lower);
});

test('complexion stays in the neutral head chart and is distinct between actors',()=>{
 for(const rook of [true,false]){
  assert.equal(complexion(rook,0,900,90),0);
  assert.equal(complexion(rook,0,1590,-65),0);
  const scan=()=>Array.from({length:150},(_,i)=>complexion(rook,i*.5-35,1570,83));
  const pixels=scan();
  assert.deepEqual(scan(),pixels);
  assert.ok(Math.max(...pixels)-Math.min(...pixels)>14);
 }
 assert.notEqual(complexion(true,24,1560,75),complexion(false,24,1560,75));
});

test('hangar scattering and focus stop at the foreground silhouette',()=>{
 const w=64,h=48,n=w*h,room={camera:{eye:[100.8,1.3,3.1],basis:[[0,0,1],[0,1,0],[-1,0,0]]}};
 const depth=new Float32Array(n).fill(.05),pixels=new Uint8ClampedArray(4*n);
 const k=24*w+32;
 depth[k]=1;pixels.set([237,211,188,255],4*k);
 const raster={width:w,height:h,sx:54,depth,frame:{data:pixels}};
 hangarAir(room,raster);
 assert.deepEqual([...pixels.slice(4*k,4*k+4)],[237,211,188,255]);
 assert.ok(pixels[4*k+6]>pixels[4*k+4]);
 assert.ok(pixels[4*k+4]<80);
 const repeat=pixels.slice();
 pixels.fill(0);pixels.set([237,211,188,255],4*k);
 hangarAir(room,raster);
 assert.deepEqual(pixels,repeat);
});


for(const role of ['rook','kade']){
 test(role+' temple ribbons have finite area and stay rigid through the turn',()=>{
  const {xyz,mesh:{castIndex:idx}}=makeFringe(role);
  assert.ok(idx.length>1000);
  for(let i=0;i<idx.length;i+=3){
   const a=3*idx[i],b=3*idx[i+1],c=3*idx[i+2];
   const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2];
   const u=xyz[c]-xyz[a],v=xyz[c+1]-xyz[a+1],w=xyz[c+2]-xyz[a+2];
   assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-12,'triangle '+i/3);
  }
  const m={role,groom:true,mesh:{},frames:[]};
  function pose(A){
   m.frames[1]=A;
   const faces=[{obj:{m:m.mesh}}];
   dressFringe(m,faces,[0,1,0],[0,1,2]);
   assert.equal(faces.length,2);
   const {p,n,c}=faces[1].obj.m;
   assert.ok(c.every(Number.isFinite));
   for(let j=0;j<n.length;j+=3)assert.ok(Math.abs(Math.hypot(n[j],n[j+1],n[j+2])-1)<1e-6);
   return p.slice();
  }
  const rest=[1,0,0,0,0,1,0,0,0,0,1,0];
  assert.deepEqual(pose(rest),xyz);
  const rotated=pose([0,0,1,.2,0,1,0,0,-1,0,0,-.1]);
  for(let j=0;j<xyz.length;j+=3){
   assert.ok(Math.abs(rotated[j]-.2-xyz[j+2])<1e-6);
   assert.ok(Math.abs(rotated[j+2]+.1+xyz[j])<1e-6);
  }
  assert.deepEqual(pose(rest),xyz);
 });
}

test('Rook’s iris refracts toward an oblique viewer while the canthus and closed lid stay shaded',()=>{
 function sample(u,x,corner=0,shade=0){
  const c=[];
  rookCornea(c,0,u,0,x,0,Math.sqrt(1-x*x),0,1,.8,corner,shade);
  assert.ok(c.length===3&&c.every(v=>Number.isFinite(v)&&v>=0));
  return c;
 }
 // At a fixed point on the observer's side, iris becomes pupil.
 assert.ok(sample(.0026,.92)[0]<sample(.0026,0)[0]*.5);
 assert.deepEqual(sample(.0026,.92),sample(-.0026,-.92));
 const white=sample(.009,0);
 assert.ok(sample(.009,0,.012)[1]<white[1]*.6);
 assert.ok(sample(.009,0,0,1)[0]<white[0]*.2);
});

test('the shoulder shadow follows the plate across cell boundaries and leaves the shell alone',()=>{
 const shade=guardShade([0],[3,6,9]);
 const p=[.031,1.3,0, .029,1.3,0, .044,1.3,-.002, .106,1.3,0];
 const c=Array(p.length).fill(1);
 shade(p,c);
 assert.deepEqual(c.slice(0,3),[1,1,1]);
 assert.ok(c[3]>0&&c[3]<c[6]&&c[6]<1);
 assert.equal(c[9],1);
 p[0]=.108;
 shade(p,c.fill(1));
 assert.equal(c[3],1);
 assert.equal(c[6],1);
 assert.ok(c[9]<.5);
});
