import {test} from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the closed receipt case sits on its four feet inside the auction rail gauge',()=>{
 const run=game(),shape=run("const cargo=Landmarks.auctionReceipt('case');cargo");
 assert.equal(shape.canvasDepth,true);
 const half=[1.05,.30,.775];
 for(let axis=0;axis<3;axis++){
  const a=shape.p.filter((_,i)=>i%3===axis);
  assert.ok(Math.max(...a)<=half[axis]+1e-8&&Math.min(...a)>=-half[axis]-1e-8);
 }
 for(const x of [-.949,.949])for(const z of [-.631,.631]){
  assert.ok(run(`Math.abs(meshContact(cargo,[${x},-2,${z}],[0,1,0]).distance-1.70)<1e-6`));
 }
 assert.ok(run("meshContact(cargo,[0,1,0],[0,-1,0]).distance<.71"));
 assert.ok(run("meshContact(cargo,[-.539,.03,-2],[0,0,1]).distance<1.23"));
 assert.equal(run("meshContact(cargo,[1.07,.02,-2],[0,0,1])"),null);
 run.context.relay={mesh(key,make){assert.equal(make(),shape)},glow(){}};
 run("drawAuctionCase(relay,[0,-3.46,-3.65],V.basis(),0)");
});

test('the opened lid preserves the hinge axis and the feed margins expose the liner',()=>{
 const run=game();
 run(`const lidPose=[],skins={};
 drawAuctionReceipt({
  mesh(key,make,p,s,b){
   skins[key]=make();
   if(key==='auction-receipt-lid')lidPose.push(p,s,b);
  },glow(){}
 },1.2,0);
 const hinged=point=>mountToWorld(point,lidPose[0],lidPose[2],lidPose[1]);
 const slip=skins['auction-receipt-slip'],photo=skins['auction-receipt-photo'];
 const through=(x,z)=>meshContact(slip,[x,1,z],[0,-1,0]);
 `);
 assert.ok(run("[-.65,.65].every(x=>{const q=[x,.085,.726];return dist(hinged(q),q)<1e-7})"));
 assert.ok(run("hinged([0,.224,-.645])[1]>1.37"));
 for(const x of [-.949,.949])for(const z of [-.631,.631]){
  const seat=run(`meshContact(skins['auction-receipt-bench'],[${x},0,${z}],[0,-1,0]).distance`);
  const foot=run(`meshContact(skins['auction-receipt-base'],[${x},-1,${z}],[0,1,0]).distance`);
  assert.ok(Math.abs(seat+foot-1)<1e-6);
 }
 for(const mesh of run('[slip,photo]')){
  assert.equal(mesh.surfaceAtlas,'paper/auction-receipt');
  assert.equal(mesh.p.length*2/3,mesh.uv.length);
  assert.ok(mesh.uv.every(v=>v>0&&v<1));
  assert.ok(mesh.n.every((x,i)=>i%3!==1||x>0));
 }
 assert.ok(run("Math.max(...slip.uv.filter((_,i)=>!(i%2)))<Math.min(...photo.uv.filter((_,i)=>!(i%2)))"));
 assert.ok(run("Array.from({length:12},(_,i)=>-.588+(i+.5)*1.136/12).every(z=>[.017,.983].every(u=>!through(-.883+1.201*u,z))&&through(-.733,z))"));
});

test('the slip identifies the sold launch without printing a route or caption onto the photograph',()=>{
 const run=game(),labels=[];
 const ctx=new Proxy({
  createLinearGradient(){return {addColorStop(){}}},
  fillText(text){labels.push(text)}
 },{get:(obj,k)=>obj[k]??(()=>{})});
 run.context.document.createElement=()=>({getContext(){return ctx}});
 const sheet=run("Art.image('paper/auction-receipt')");
 assert.equal(sheet,run("Art.image('paper/auction-receipt')"));
 assert.equal(sheet.width,2048);
 assert.equal(sheet.height,2048);
 assert.deepEqual(labels,['INFIRMARY LAUNCH','SOLD']);
});
