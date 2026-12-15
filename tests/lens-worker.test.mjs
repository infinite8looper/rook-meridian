import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {game} from '../scripts/play/seed-chapter.mjs';

function build(type){
 let received;
 const worker=vm.createContext({
  self:{postMessage(parts,transfer){
   assert.equal(transfer.length,13);
   received=structuredClone(parts,{transfer});
   assert.ok(transfer.every(buffer=>buffer.byteLength===0));
  }},
  importScripts(...files){
   for(const file of files)vm.runInContext(fs.readFileSync('src/'+file,'utf8'),worker,{filename:file});
  }
 });
 worker.importScripts('lens-worker.js');
 worker.self.onmessage({data:type});
 return received;
}

function sameBytes(a,b,key){
 assert.equal(Buffer.compare(Buffer.from(a.buffer),Buffer.from(b.buffer)),0,key);
}

for(const type of ['A','B'])test('worker matches the flight and contact geometry of Lens '+type,()=>{
 const {run,context}=game();
 context.variant=type;
 const original=run('[Landmarks.lensFragment(variant),Landmarks.lensQuarter(variant),Landmarks.lensFoundations(variant)]');
 const parts=build(type);
 for(const [i,m] of parts.entries()){
  const a={...original[i]},b={...m};
  for(const key of ['p','n','c','e']){
   sameBytes(new Float64Array(a[key]),b[key],key);
   delete a[key];delete b[key];
  }
  assert.equal(JSON.stringify(a)===JSON.stringify(b),true,'deck fittings, panel mapping, lights and rooms');
 }
 for(const key of ['lensDeckUV(built[1])','coreMaterialUV(built[0])']){
  context.built=original;
  const expected=run(key);
  context.built=parts;
  sameBytes(expected,run(key),key);
 }
 for(const [i,part] of parts.entries()){
  context.cold=original[i];context.hot=part;
  assert.ok(run('contactTree(cold).radius===contactTree(hot).radius'));
 }
});

function prepare(){
 const {run}=game();
 run(`
 arrive('Galileo');
 const hub=laneRoutePort('Padua Base'),uploads=[],workers=[];
 globalThis.Worker=class{
  constructor(url){this.url=url;workers.push(this)}
  postMessage(type){this.type=type}
  terminate(){this.stopped=true}
 };
 globalThis.setTimeout=fn=>fn;globalThis.clearTimeout=()=>{};
 let stamp=0;
 globalThis.performance={now:()=>stamp+=3};
 globalThis.requestAnimationFrame=fn=>uploads.push(fn);
 renderer.gl={};renderer.cache=new Map();
 renderer.prepareMesh=(key,make)=>renderer.cache.set(key,typeof make==='function'?make():make);
 const prepare=()=>prepareLensDeparture(hub,renderer);
 prepare();prepare();
 `);
 assert.equal(run('workers.length'),1);
 assert.equal(run('workers[0].url.href'),'http://localhost/src/lens-worker.js');
 assert.equal(run('workers[0].type'),'A');
 return run;
}

test('launch before worker completion retains existing contacts and schedules each upload once',()=>{
 const run=prepare();
 run(`
 const used=Landmarks.lensFragment('A'),tree=contactTree(used);
 workers[0].onmessage({data:[{p:[0]},Landmarks.lensQuarter('A'),Landmarks.lensFoundations('A')]});
 prepare();
 `);
 assert.equal(run('uploads.length'),1);
 assert.ok(run('workers[0].stopped && Landmarks.preparedLens("A")[0]===used'));
 run('uploads.shift()()');
 assert.equal(run('renderer.cache.size'),1);
 run('while(uploads.length)uploads.shift()()');
 assert.ok(run('contactTree(renderer.cache.get("Lens fragment A"))===tree'));
 assert.ok(run('renderer.cache.get("Cobalt mooring boom").p.length>0'));
 assert.ok(run('renderer.cache.get("Veil room A0").p.length>0'));
 assert.equal(run('lensPreparation.size'),0);
 run('prepare()');
 assert.equal(run('uploads.length'),0);
});

test('a blocked station worker leaves synchronous mesh generation available',()=>{
 const run=prepare();
 run('workers[0].onerror({preventDefault(){}})');
 assert.ok(run('!lensPreparation.size && !uploads.length && workers[0].stopped'));
 assert.ok(run('Landmarks.lensFragment("A").p.length>0'));
});

test('changing systems before the next frame drops pending station uploads',()=>{
 const run=prepare();
 run(`
 const data=Landmarks.preparedLens('A',[{p:[1]},{p:[2],rooms:[]},{p:[3]}]);
 workers[0].onmessage({data});
 world=world.filter(e=>e!==hub);
 uploads.shift()();
 `);
 assert.ok(run('!uploads.length&&!lensPreparation.size&&!renderer.cache.size'));
});
