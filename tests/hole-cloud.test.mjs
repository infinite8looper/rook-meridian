import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function fixture(){
 const {run}=game();
 run(`const hole={kind:'hole',id:3,scale:25,name:'Surveyed fold',pos:[800,400,-500]};
  const f={pos:[801,400,-558],basis:V.basis(.61,-.2,.42),holeVariant:'standard',phase:81.25,charge:0};
  function capture(gl=true,offset=V.mul(f.basis[2],850)){
   const r={gl,faces:[],cam:lookAt(V.add(f.pos,offset),f.pos),lens:[.9,.7],project(p){return {x:.5,y:.5,z:V.dot(V.sub(p,this.cam.eye),this.cam.basis[2])}}};
   renderHoleCloud(r,hole,f);return gl?r.holeCloudQuads||[]:r.faces;
  }`);
 return run;
}

test('both renderers receive the same live radial layers on the translated, banked socket',()=>{
 const run=fixture();
 assert.ok(run(`const gpu=capture(),cpu=capture(false);
  JSON.stringify(gpu)===JSON.stringify(cpu)&&new Set(gpu.map(q=>q.tile)).size>=3&&
  gpu.every(q=>Math.abs(V.dot(V.sub(q.pos,f.pos),f.basis[2]))<1e-7&&
    Math.abs(V.dot(q.across,q.along))<1e-7&&V.dot(q.along,V.sub(q.pos,f.pos))>0)`));
 assert.ok(run(`const oblique=capture(true,V.mul(f.basis[0],850));
  oblique.some((q,i)=>V.len(q.across)<.3*V.len(gpu[i].across))&&
  oblique.every((q,i)=>dist(gpu[i].pos,q.pos)<1e-7)`));
});

test('five endpoint palettes share the timed physical emission pattern, retain their resting brightness during activation and stop beyond sight',()=>{
 const run=fixture();
 assert.ok(run(`const poses=new Set(),colors=new Set();
  for(const kind of Object.keys(holeCloudMaterials)){
   f.holeVariant=kind; const cards=capture();poses.add(JSON.stringify(cards.map(q=>[q.pos,q.tile])));colors.add(JSON.stringify(cards.map(q=>[q.hue,q.alpha])));
  }
  poses.size===1&&colors.size===5`));
 assert.ok(run(`const a=capture();f.charge=.5;const b=capture();
  const same=JSON.stringify(b)===JSON.stringify(a);
  f.phase+=.025;const c=capture();
  same&&JSON.stringify(a.map(q=>q.pos))!==JSON.stringify(c.map(q=>q.pos))&&
   !capture(true,[0,0,20001]).length`));
});

test('a near card extending across the viewing frustum remains visible with its center and long axis behind the eye',()=>{
 const run=fixture();
 const counts=run(`let draws=0;const screen=[];
  const ctx={save(){},restore(){},beginPath(){},lineTo(x,y){screen.push([x,y])},moveTo(x,y){screen.push([x,y])},
   drawImage(){draws++},setTransform(){},clip(){},closePath(){}};
  holeTintedTiles.set(0xff0000,{});
  const sink={ctx,cam:{eye:[0,0,0],basis:[[1,0,0],[0,1,0],[0,0,1]]},lens:[.8,.6],canvas:{width:720,height:480}};
  const sprite={pos:[-10,0,-4],proj:{z:-4},across:[14,0,20],along:[0,3,0],tile:0,alpha:.5,hue:{first:0xff0000,second:0,mix:0}};
  paintCanvasHoleCloud(sink,sprite);const visible=draws;
  sprite.across=[14,0,0];paintCanvasHoleCloud(sink,sprite);
  [visible,draws,screen.every(([x,y])=>x>=-.001&&x<=720.001&&y>=-.001&&y<=480.001)]`);
 assert.ok(counts[0]>0);assert.equal(counts[0],counts[1]);assert.ok(counts[2]);
});

test('the close passage follows the physical crossing plane through a bank, fading before the camera passes through it',()=>{
 const run=fixture();
 run(`function eyeAt(range,kind='light',charge=0){
   let eye=null;
   const r={cam:{eye:V.add(hole.pos,V.mul(f.basis[2],range))},field:q=>eye=q};
   renderHoleEye(r,hole,{...f,holeVariant:kind,charge});return eye;
 }`);
 assert.ok(run(`const hold=eyeAt(110);
  hold.kind==='holeEye'&&hold.pos===hole.pos&&hold.basis===f.basis&&
  eyeAt(-110).charge===hold.charge&&hold.radius<eyeAt(110,'light',1).radius`));
 assert.ok(run('new Set(Object.keys(holeCloudMaterials).map(k=>eyeAt(110,k).tint.join())).size===5'));
 assert.ok(run('!eyeAt(1)&&!eyeAt(1400)&&eyeAt(16).charge<hold.charge&&eyeAt(1000).charge<hold.charge'));
});
