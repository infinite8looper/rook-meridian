import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

function setup(){
 const run=game();
 run(`p=newPilot('classic');p.system='California';p.port=null;spawnLocal();enterFlight();
 const lab=world.find(e=>e.name==='Willard Research Station'),frame=berthFrame(lab),
 stone=Landmarks.researchLab(true),works=Landmarks.researchLab(false);
 const at=(x,y,z)=>mountToWorld([x,y,z],lab.pos,frame.basis,frame.scale);`);
 return run;
}

test('the only open edges on the Pale Reach asteroid meet the four sides of the hangar',()=>{
 const run=setup();
 const [stone,works,bound]=run('[stone,works,frame.body/frame.scale]');
 for(const mesh of [stone,works]){
  assert.ok(mesh.p.every(Number.isFinite)&&mesh.n.every(Number.isFinite));
  for(let i=0;i<mesh.p.length;i+=3)
   assert.ok(Math.hypot(mesh.p[i],mesh.p[i+1],mesh.p[i+2])<bound,'part outside station collision bounds');
 }
 const edges=new Map();
 for(let i=0;i<stone.p.length;i+=9)for(let j=0;j<3;j++){
  const a=i+3*j,b=i+3*((j+1)%3);
  const u=stone.p.slice(a,a+3),v=stone.p.slice(b,b+3);
  const key=[u.join(),v.join()].sort().join('|');
  if(!edges.has(key))edges.set(key,[]);
  edges.get(key).push([u,v]);
 }
 let perimeter=0;
 for(const faces of edges.values()){
  const [a,b]=faces[0];
  if(faces.length===2){
   assert.ok(a.every((x,i)=>x===faces[1][1][i]),'reversed plate');
   continue;
  }
  assert.equal(faces.length,1);
  assert.ok(a[2]===1.16&&b[2]===1.16);
  assert.ok(Math.abs(a[0])===.36&&a[0]===b[0]||[-.19,.22].includes(a[1])&&a[1]===b[1]);
  perimeter+=Math.hypot(a[0]-b[0],a[1]-b[1]);
 }
 assert.ok(Math.abs(perimeter-2*(.72+.41))<1e-7);
});

test('the fitted pilot can enter and leave the open Pale Reach berth while its jambs and doors stay solid',()=>{
 const run=setup();
 run(`const sweep=(x,leaving=false)=>{
    const a=at(x,0,2.3),b=at(x,0,.85),from=leaving?b:a,to=leaving?a:b;
    flight.direction=lookAt(from,to,.9).basis;
    return berthPilotContact(lab,from,to,dist(from,to),fittedPilotSweep(from,to),false,false);
   };`);
 assert.ok(run('sweep(0)'),'closed shutter');
 run('lab.shutterCycle={from:1,start:worldClock,until:worldClock+30}');
 assert.ok(run('!sweep(0)&&!sweep(0,true)'),'centerline');
 assert.ok(run('sweep(-.36)&&sweep(.36)'),'reinforced jambs');
});

test('Pale Reach windows, pressure vessels and receivers sit clear of the basalt from the chapter camera',()=>{
 const run=setup();
 run(`cinema={frames:[{shot:'station'}],index:0,shotIndex:5,number:3};
 const fixtures=[[-.887,.326,1.031],[-.942,.099,.94],[.986,.096,.861],[.618,.342,1.076],
   [-.56,0,1.12],[-.688,0,1.12],[.49,.719,.56],[.776,.854,.35],[.647,1.12,.313],
   ...Array.from({length:9},(_,j)=>[(j-4)*.11,.35,1.134])];
 const buried=age=>{
   cinema.shotAge=age;
   const eye=cinemaCam().eye;
   return fixtures.filter(q=>{
     const point=at(...q);
     return orientedMeshContact(stone,lab.pos,frame.basis,frame.scale,eye,V.unit(V.sub(point,eye)),dist(eye,point));
   });
 };`);
 for(const t of [0,1.2,6.6,10.8])assert.equal(run('JSON.stringify(buried('+t+'))'),'[]','camera at '+t+' seconds');
});
