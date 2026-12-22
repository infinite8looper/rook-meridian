import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the exchange has one bounded physical mesh for columns, reflector, mast and armour',()=>{
 const run=game(),m=run("Landmarks.auctionExchange('body')");
 assert.equal(m,run("Landmarks.auctionExchange('body')"));
 assert.equal(m.canvasDepth,true);
 assert.equal(m.n.length,m.p.length);
 assert.equal(m.c.length,m.p.length);
 assert.equal(m.e.length*3,m.p.length);
 for(const v of [m.p,m.n,m.c,m.e])assert.ok(v.every(Number.isFinite));
 let radius=0,width=0;
 for(let i=0;i<m.p.length;i+=3){
  radius=Math.max(radius,Math.hypot(m.p[i],m.p[i+1],m.p[i+2]));
  width=Math.max(width,Math.abs(m.p[i]));
  assert.ok(Math.abs(Math.hypot(m.n[i],m.n[i+1],m.n[i+2])-1)<1e-6);
 }
 assert.ok(radius<16&&width>13&&width<15);
 run(`const site=[36,17,-9],b=V.basis(.51,-.69,.72),face=Landmarks.auctionExchange('body');
 const hit=(x,y)=>orientedMeshContact(face,site,b,1,mountToWorld([x,y,-12],site,b,1),b[2],26)?.distance;
 const seen=[],lights=[];
 const display={cam:{eye:mountToWorld([0,0,-24],site,b,1)},
  mesh:(key,build,p,s,axes)=>seen.push(build()===face&&p===site&&s===1&&axes===b),
  glow:(at,c,size)=>lights.push({at,c,size})
 };
 for(const gl of [true,false]){
  display.gl=gl;drawAuctionExchange(display,site,b,.7,false);
  drawAuctionExchange(display,site,b,.7,true);
 }`);
 assert.ok(run('seen.length===4&&seen.every(Boolean)'));
 assert.ok(run('lights.some(e=>e.c==="#71eda5"&&dist(e.at,mountToWorld([0,.645,-5],site,b,1))<1e-6)'));
 assert.ok(run('Math.abs(hit(0,.645)-7.001)<1e-6'));
 assert.ok(run('hit(2,.645)<hit(.8,.645)'));
 for(const x of [-11,11]){
  for(const y of [-1,1])assert.ok(run('hit('+x+','+y+')>14'));
  assert.equal(run('hit('+x+',4)'),undefined);
 }
});

test('the outgoing courier fits the throat and all four rubber feet rest on tracks',()=>{
 const run=game();
 run(`const hull=Landmarks.auctionExchange('body'),courier=Landmarks.auctionReceipt('case');
 const at=[0,-3.46,-3.65],down=[0,-1,0],axis=[0,0,1];
 const railAt=(x,z)=>-3-meshContact(hull,[x,-3,z],down)?.distance;
 const bottom=(x,z)=>-1+meshContact(courier,[x,-1,z],[0,1,0])?.distance;`);
 for(const x of [-.949,.949])for(const z of [-.631,.631]){
  const caseY=run('bottom('+x+','+z+')+at[1]');
  assert.ok(Math.abs(caseY+3.76)<1e-6);
  assert.ok(run('Math.abs(railAt('+x+',at[2]+'+z+')+3.76)<1e-6'));
 }
 for(const x of [-1.052,-.949,-.56,0,.56,.949,1.052])for(const y of [-3.759,-3.54,-3.161]){
  assert.equal(run('meshContact(hull,['+x+','+y+',-8],axis,8.2)'),null);
 }
});
