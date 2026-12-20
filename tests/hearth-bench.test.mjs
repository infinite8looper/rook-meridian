import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function handover(){
 const run=game();
 run(`p=newPilot('classic');spawnLocal();p.hearthConcern='lonner';
  p.recruitment={room:'outfit',outfit:hearthMeetings.outfit.length,bayView:'bench'};
  const bench=Landmarks.hearthMotorPool().bench;
  const atBench=age=>motorPoolParty(p.recruitment,{clock:6,age});`);
 return run;
}

test('motor pool worktop covers the handover plane once with upward winding',()=>{
 const run=handover();
 const {p,n,c,e,uv,surfaceAtlas,closedSolids}=run('bench');
 assert.equal(surfaceAtlas,'art/hearth-motor-pool-metals.webp');
 assert.equal(closedSolids,true);
 assert.equal(p.length%9,0);
 assert.ok(p.length/9<26000,'Check the extra draw cost of the loaner bench');
 assert.equal(n.length,p.length);
 assert.equal(c.length,p.length);
 assert.equal(e.length,p.length/3);
 for(const a of [p,n,c,e,uv])assert.ok(a.every(Number.isFinite));
 let area=0;
 for(let i=0;i<p.length;i+=9){
  const [x,y,z,u,v,w,a,b,d]=p.slice(i,i+9);
  const nx=(v-y)*(d-z)-(w-z)*(b-y),ny=(w-z)*(a-x)-(u-x)*(d-z),nz=(u-x)*(b-y)-(v-y)*(a-x);
  const length=Math.hypot(nx,ny,nz);
  assert.ok(length>0&&(n[i]*nx+n[i+1]*ny+n[i+2]*nz)/length>.99999);
  if(y===.9785&&v===y&&b===y&&ny>0)area+=ny/2;
 }
 assert.ok(Math.abs(area-.83*2.88)<1e-8,area);
 // Sweep both long and short edges of the moving tag, including the strap.
 assert.ok(run(`(()=>{
  for(let i=0;i<=12;i++)for(let j=0;j<=36;j++){
   const hit=meshContact(bench,[3.79+i*.015,1.35,2.73+j*.025],[0,-1,0]);
   if(!hit||Math.abs(hit.distance-.3715)>1e-7)return false;
  }
  return true;
 })()`));
});

test('the bench camera sees the two hanging bulbs, steel cup, open bearing and torch in their painted positions',()=>{
 const run=handover();
 const data=run(`(()=>{
  const {camera,lamps}=atBench(1.97),[right,up,fwd]=camera.basis,f=470.5/Math.tan(camera.fov/2);
  function project(q){
   const d=V.sub(q,camera.eye),scale=f/V.dot(d,fwd);
   return [836+scale*V.dot(d,right),470.5-scale*V.dot(d,up)];
  }
  const height=(x,z)=>3-meshContact(bench,[x,3,z],[0,-1,0]).distance;
  const bulbs=lamps.map(([x,y,z])=>{
   let luminous=0;
   for(let i=0;i<bench.e.length;i++){
    if(bench.e[i]>.5&&Math.hypot(bench.p[3*i]+motorPoolOrigin[0]-x,bench.p[3*i+1]-y,bench.p[3*i+2]-z)<.14)luminous++;
   }
   return {pixel:project([x,y,z]),luminous};
  });
  return {bulbs,caseTop:height(4.274,2.331),rim:height(4.079,3.849),tea:height(4.019,3.849),
   cup:project([94.019,1.115,3.849]),race:height(4.245,2.764),hole:height(4.301,2.764),
   towel:height(4.283,2.695),torchTop:height(4.21,4.027),torch:project([94.21,1.214,4.027])};
 })()`);
 const near=([u,v],x,y,limit)=>assert.ok(Math.hypot(u-x,v-y)<limit,[u,v].join(','));
 assert.equal(data.bulbs.length,2);
 assert.ok(data.bulbs.every(b=>b.luminous>100));
 near(data.bulbs[0].pixel,181,59,2);
 near(data.bulbs[1].pixel,1582,124,2);
 near(data.cup,1340,647,7);
 near(data.torch,1611,605,13);
 assert.ok(data.caseTop>1.18&&data.caseTop<1.21);
 assert.ok(data.rim>1.111&&data.rim-data.tea>.023);
 assert.ok(data.race-data.hole>.025&&Math.abs(data.hole-.9785)<1e-6);
 assert.ok(data.towel>1.02&&data.torchTop>1.30);
});

test('both pairs of posed hands clear the fixed tools during the loaner slide',()=>{
 const run=handover();
 // Check the actual submitted hand vertices, including the fingers. Use
 // their swept bounds to exclude even partially overlapping prop faces.
 const hands=run(`(()=>{
  const slots={};
  for(const age of [0,1.15,1.56,1.97,2.38,2.65,3,3.2,3.45,4]){
   for(const actor of atBench(age).cast)if(actor.restHands){
    renderer.mesh=(key,build,pos,scale,basis)=>{
     if(!key.startsWith('resting hand '))return;
     const bounds=slots[actor.role+key]??={lo:[9,9,9],hi:[-9,-9,-9],frames:0};
     bounds.frames++;
     const points=build().p;
     for(let i=0;i<points.length;i+=3){
      const q=V.sub(mountToWorld(points.slice(i,i+3),pos,basis,scale),motorPoolOrigin);
      for(let j=0;j<3;j++){
       bounds.lo[j]=Math.min(bounds.lo[j],q[j]);
       bounds.hi[j]=Math.max(bounds.hi[j],q[j]);
      }
     }
    };
    arrivalActor(actor,6);
   }
  }
  return slots;
 })()`);
 assert.equal(Object.keys(hands).length,4);
 const points=run('bench.p');
 for(const [name,{lo,hi,frames}] of Object.entries(hands)){
  assert.equal(frames,10);
  assert.ok(lo[1]>.97865,name);
  for(let i=0;i<points.length;i+=9){
   const apart=lo.some((value,j)=>{
    const a=points[i+j],b=points[i+j+3],c=points[i+j+6];
    return Math.max(a,b,c)<value||Math.min(a,b,c)>hi[j];
   });
   assert.ok(apart,name+' meets triangle '+i/9);
  }
 }
});

test('Hearth workshop connects both slabs and clears the Waylark tow lane',()=>{
 const run=handover();
 const missed=run(`(()=>{
  const apron=Landmarks.hearthArrivalHall(),deck=Landmarks.hearthMotorPool().floor;
  const missed=[];
  for(const z of [-4,-1.28,0,1.28,4]){
   for(const x of [69.78,69.82,71,72.2,74.6,77,78.92,79.402,79.43]){
    const o=[x,.4,z],d=[0,-1,0];
    if(!meshContact(apron,o,d,.46)&&!meshContact(deck,V.sub(o,motorPoolOrigin),d,.46))missed.push(o);
   }
   for(const y of [.4,1,2,2.5]){
    const start=[69,y,z];
    if(meshContact(apron,start,[1,0,0],11))missed.push(start);
   }
  }
  return missed;
 })()`);
 assert.equal(missed.length,0,JSON.stringify(missed));
});
