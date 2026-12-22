import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/game-vm.mjs';

test('the assembly buoy has a five metre mast-to-foot span and a solid footing',()=>{
 const run=game(),body=run("const buoy=Landmarks.assemblyBeacon('body');buoy");
 assert.equal(body,run("Landmarks.assemblyBeacon('body')"));
 for(const ary of [body.p,body.n,body.c,body.e])assert.ok(ary.every(Number.isFinite));
 assert.equal(body.p.length,body.n.length);
 assert.equal(body.p.length,body.c.length);
 assert.equal(body.p.length,body.e.length*3);
 const y=body.p.filter((_,i)=>i%3===1);
 assert.equal(Math.max(...y),2.5);
 assert.ok(Math.min(...y)<-3);
 // The bottom of each flange sits just inside the anchor rock.
 for(const axis of [0,2])for(const sign of [-1,1]){
  assert.ok(body.p.some((v,i)=>i%3===1&&v===-2.5&&
   Math.abs(body.p[i-1+axis]-sign*1.26)<.2));
 }
 const hit=(x,y)=>run(`meshContact(buoy,[${x},${y},-4],[0,0,1])`);
 assert.ok(Math.abs(hit(0,-.32).distance-(4-.861))<1e-6,'screen glass');
 for(const x of [-1.8,1.8])assert.ok(hit(x,-.22),'collector');
 assert.ok(hit(.93,1.57),'copper hoop');
 assert.ok(hit(0,2.43),'top light');
 assert.ok(hit(0,-2.8),'rock');
 assert.equal(hit(.4,1.78),null,'clear sky beside the mast');
});

test('the beacon shows Nell’s B3 on the front only and the scan lamp changes colour',()=>{
 const run=game();
 run(`const axes=V.basis(.5,-.23,.76),pos=[7,51,-2],at=z=>mountToWorld([0,-.32,z],pos,axes,1);
 function scan(t,done=false,view=-5){
  const meshes=[],lights=[];
  drawAssemblyBeacon({
   cam:{eye:at(view)},
   mesh:(key,build,p,size,basis)=>meshes.push({key,model:build(),p,size,basis}),
   glow:(p,colour)=>lights.push(colour)
  },pos,axes,t,done);
  return {meshes,lights};
 }`);
 const idle=run('scan(0)'),done=run('scan(.5,true)'),loop=run('scan(2)');
 const [hull,trace]=idle.meshes;
 assert.equal(hull.model,done.meshes[0].model);
 assert.equal(trace.model,loop.meshes[1].model);
 assert.notEqual(trace.model,done.meshes[1].model);
 assert.deepEqual(trace.p,run('at(-.87)'));
 assert.equal(trace.basis,run('axes'));
 assert.equal(trace.size,1);
 assert.notDeepEqual(idle.lights,done.lights);
 assert.equal(done.meshes[2].key,'assembly acquired');
 assert.equal(idle.meshes.length,2);
 assert.equal(run('scan(1,true,5).meshes.length'),1);
 // A 10.5 ms sweep contains 2.59 cycles, hence five additional
 // crossings after the first point at zero.
 const y=[];
 for(let i=0;i<trace.model.p.length;i+=18){
  const p=trace.model.p;
  y.push((p[i+1]+p[i+4])/2);
 }
 assert.equal(y.filter((v,i)=>i>0&&v*y[i-1]<0).length,5);
 assert.ok(trace.model.e.every(e=>e>0));
});
