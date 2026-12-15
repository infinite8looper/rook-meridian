import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('distant assemblies clear each side plane with margin for the entire projected hull',()=>{
 const {run}=game();
 run(`const camera={eye:[0,0,0],basis:V.basis()},lens=[2,.5];
  const outside=(x,y,z,r=10)=>beyondFlightView(camera,lens,[x,y,z],r);
  const rig={walkerRig:132,kind:'traffic',pos:[0,0,-5000]};
  const near={...rig,pos:[0,0,-1400]};`);
 assert.ok(run('outside(0,0,-11)&&!outside(0,0,-9)'));
 assert.ok(run('!outside(2627,0,1000)&&outside(-2628,0,1000)'));
 assert.ok(run('!outside(0,661,1000)&&outside(0,-662,1000)'));
 assert.ok(run('distantContactOutside(rig,camera,lens)&&!distantContactOutside(near,camera,lens)'));
 assert.ok(run('!distantContactOutside({...rig,mission:true},camera,lens)'));
 assert.ok(run('!distantContactOutside({kind:"planet",pos:rig.pos},camera,lens)'));
 assert.ok(run('camera.basis=V.basis(Math.PI);!distantContactOutside(rig,camera,lens)'));
});

test('the aft camera sees the complete excavator after the forward pass skipped construction',()=>{
 const {run}=game();
 run(`arrive('Tau-29');
  const e=world.find(q=>q.walkerRig===132),b=V.basis();
  const camera={eye:V.add(e.pos,[0,0,8000]),basis:b},calls=[];
  const collector={gl:{},cam:camera,lens:[1.22,.6],mesh:key=>calls.push(key),glow(){}};
  drawContact(e,collector,camera,0);`);
 assert.equal(run('calls.length'),0);
 assert.ok(run(`camera.basis=V.basis(Math.PI);drawContact(e,collector,camera,0);
  calls.includes('walker excavator 132')&&calls.includes('miner cutter head')`));
});

test('the worker makes identical bare, stacked and process hulls, including the assay decks',()=>{
 const {run}=game();
 const ctx=vm.createContext({});
 const load=name=>vm.runInContext(readFileSync(new URL('../src/'+name,import.meta.url),'utf8'),ctx,{filename:name});
 ctx.importScripts=(...files)=>files.forEach(load);
 let returned;
 ctx.self={postMessage:(data,buffers)=>{returned=structuredClone(data,{transfer:buffers})}};
 load('miner-worker.js');
 for(const [id,stacked] of [[0,false],[120,true],[132,false],[143,false],[152,false],[162,false],[181,false]]){
  const assay=run('ashenwaldMachine.get('+id+')');
  ctx.self.onmessage({data:{id,stacked,assay}});
  const warm=returned.geometry;
  assert.equal(returned.id,id);
  const live=run('Landmarks.walkerMiner('+id+','+stacked+')');
  for(const key of ['p','n','c','e']){
   assert.ok(Buffer.from(warm[key].buffer).equals(Buffer.from(Float64Array.from(live[key]).buffer)),id+' '+key);
  }
 }
});

test('a stale worker or a late reply cannot overwrite a contact mesh',()=>{
 const {run}=game();
 run(`const minerJobs=[];renderer.gl={};world=[{walkerRig:132}];
  globalThis.Worker=class{
   constructor(){minerJobs.push(this)}
   postMessage(msg){this.msg=msg}
   terminate(){this.closed=true}
   reply(){this.onmessage({data:{...this.msg,geometry:{late:true}}})}
  };
  prepareDistantMiners();prepareDistantMiners();minerJobs[0].reply();`);
 assert.ok(run('minerJobs[0].closed&&!Landmarks.preparedMiner(132,false)'));
 assert.ok(run(`const actual=Landmarks.walkerMiner(132);minerJobs[1].reply();
  minerJobs[1].closed&&Landmarks.preparedMiner(132,false)===actual&&!minerBuild`));
});

test('only the opaque receiving tunnel can defer contacts, even on a late restore',()=>{
 const {run,context}=game();
 context.performance={now:()=>1234};
 run(`const tunnel={passagePhase:'in',age:1.65},before=JSON.stringify(tunnel);
  const glPass={gl:{},drawJumpSpace(){}};
  const first=receivingWarmup(tunnel,glPass);
  first.next=19;`);
 assert.ok(run('first.until===0&&JSON.stringify(tunnel)===before'));
 assert.ok(run('const next=receivingWarmup(tunnel,glPass);next.next===19&&next.until===1237'));
 assert.ok(run('receivingWarmup(JSON.parse(before),glPass).next===0'));
 assert.ok(run(`!receivingWarmup(tunnel,{drawJumpSpace(){}})&&!receivingWarmup(tunnel,{gl:{}})&&
  !receivingWarmup({...tunnel,passagePhase:'out'},glPass)&&!receivingWarmup(null,glPass)`));
 assert.ok(run('tunnel.age=holeTunnelIn;!receivingWarmup(tunnel,glPass)'));
});

test('the viewing bay prepares only the visible gate, transfer heads and passing hulls',()=>{
 const {run}=game();
 run(`arrive('Tau-29');
  const port=laneRoutePort('Nago Station'),gate=world.find(surveyedBuiltGate);
  const rig=world.find(e=>e.walkerRig===132),craft=world.find(e=>e.kind==='traffic'&&!e.structure&&isFlightVessel(e)&&Number.isInteger(e.model));
  const camera={basis:V.basis(),eye:[0,0,0],fov:1.03,maxHorizontalLens:1.22};
  portApronCamera=()=>camera;
  const space={cache:new Map(),images:new Map()};
  const gather=()=>galleryAssets(port,{},space);
  world=[port,gate,rig,craft];
  for(const e of [gate,rig,craft])e.pos=[0,0,30000];`);
 assert.ok(run(`const first=gather(),assets=new Map(first.buffers);
  first.miners[0]===rig&&first.maps.has('art/built-gate-cladding.webp')&&
  assets.has('ore transfer head large')&&assets.has('built-jump-gate-rotor')&&
  assets.has('h'+craft.model+(skinFor(craft)||''))&&
  assets.get('built-jump-gate-body')()===Models.builtGate('body')`));
 assert.ok(run('space.cache=assets;!gather().buffers.length'));
 assert.ok(run('space.cache.clear();camera.basis=V.basis(Math.PI);const hidden=gather();!hidden.buffers.length&&!hidden.miners.length&&!hidden.maps.size'));
});
