import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

test('surveyed Copperfield and Ember Rest retain their own ice, water and ground vistas in live flight and the notebook',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Stuttgart';p.port='Freiburg Station';spawnLocal();
 const worlds=['Stuttgart','Baden-Baden'].map(laneRoutePort);
 const paths=worlds.map(body=>planetSurfacePath(body,p.system));
 const samples=paths.map(path=>{
  const spec=worldMaps.get(path),w=129,h=65,atlas=worldAtlasPainter(spec.identity,spec.kind,false,w,h,spec.profile);
  const rows=[0,Math.floor(h/2),h-1];for(const y of rows)atlas.row(y);
  return rows.map(y=>{const i=(y*w+Math.floor(w/2))*4;return Array.from(atlas.pixels.slice(i,i+3))});
 });
 const legacy=planetSurfacePath({name:'Baden-Baden',texture:'ocean'},p.system);
 const noted=planetSurfacePath({type:'planet',name:'Baden-Baden',texture:'ocean'},p.system);
 const both=paths.every(path=>worldMaps.get(path).profile===worldMaps.get(orbitalMaterials[path][2]).profile);
 const horizons=worlds.map(body=>portVistaPlan(sys(),body).horizon);
 `);
 assert.ok(run('samples[1].every(([r,g,b])=>b>g&&g-r>42&&g>155)'));
 assert.ok(run('samples[0][0][0]>samples[0][1][0]+40'));
 assert.ok(run("both&&paths[1]===noted&&legacy!==noted&&!worldMaps.get(legacy).profile&&orbitalMaterials[noted][0]==='art/copperfield-ocean-ripples.webp'"));
 assert.equal(run("horizons.join('|')"),'art/horizon-industrial.webp|art/horizon-ember-rest.webp');
});

test('Copperfield receives the orange source from the translated primary with its 120 km cutoff',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Stuttgart';p.port='Freiburg Station';spawnLocal();
 const primary=copperfieldPoint([0,0,0]),inside=copperfieldLighting.sample(V.add(primary,[0,0,60000]));
 const outside=copperfieldLighting.sample(V.add(primary,[120001,0,0]));
 const decks=['Stuttgart','Baden-Baden'].map(name=>{const body=laneRoutePort(name),normal=V.unit(V.sub(body.landingRing,body.pos));
  return V.dot(normal,copperfieldLighting.sample(body.landingRing).rays[0].axis)});`);
 assert.equal(run('inside.ambient.join()'),[40/255,40/255,40/255].join());
 assert.ok(run('inside.rays[0].axis[2]===-1&&inside.rays[0].rgb.every((v,i)=>Math.abs(v-[252,153,53][i]/255*.74)<1e-10)'));
 assert.ok(run('outside.rays[0].rgb.every(v=>v===0)&&decks.every(alt=>alt>.42)'));
});


test('an off-thread render matches both profiled first maps at corresponding samples',()=>{
 const {run}=game();run("p=newPilot('free');p.system='Stuttgart';p.port='Freiburg Station';spawnLocal()");
 const ctx=vm.createContext({self:{},importScripts(file){vm.runInContext(readFileSync(new URL('../src/'+file,import.meta.url),'utf8'),ctx)}});
 vm.runInContext(readFileSync(new URL('../src/world-atlas-worker.js',import.meta.url),'utf8'),ctx);
 for(const name of ['Stuttgart','Baden-Baden'])for(const weather of [false,true]){
  const spec=run(`(()=>{const path=planetSurfacePath(laneRoutePort(${JSON.stringify(name)}),p.system);return worldMaps.get(${weather}?orbitalMaterials[path][2]:path)})()`);
  const small=run(`(()=>{const o=${JSON.stringify(spec)},w=32,h=16,atlas=worldAtlasPainter(o.identity,o.kind,o.weather,w,h,o.profile);for(let j=0;j<h;j++)atlas.row(j);return atlas.pixels})()`);
  let large;ctx.self.postMessage=result=>{assert.ifError(result.error);large=result.pixels};
  ctx.self.onmessage({data:{...spec,width:96,height:48,id:1}});
  for(const y of [1,5,11,14])for(const x of [1,9,21,30])for(let i=0;i<4;i++)
   assert.equal(large[((3*y+1)*96+3*x+1)*4+i],small[(y*32+x)*4+i]);
 }
});

test('apron glazing sees the horizon ahead, the wall behind and a continuous reflection at the wrap',()=>{
 const {run}=game();
 run(`const w=128,h=64,front=new Uint8ClampedArray(w*h*4),wallPixels=front.slice(),pixels=front.slice();
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x);
  front.set([230,x,y,255],i);wallPixels.set([15,x,y,255],i);
 }
 projectApronReflection(front,wallPixels,pixels,w,h);
 const sample=(x,y)=>Array.from(pixels.slice(4*(y*w+x),4*(y*w+x)+4));`);
 assert.equal(run('sample(64,32)[0]'),230);
 assert.equal(run('sample(0,32)[0]'),15);
 assert.ok(run('sample(32,32)[1]<3&&sample(96,32)[1]>124'));
 assert.ok(run('sample(64,0)[2]<2&&sample(64,63)[2]>61'));
 assert.ok(run('sample(0,32).every((n,i)=>Math.abs(n-sample(127,32)[i])<=4)'));
 assert.ok(run('pixels.every((n,i)=>i%4!==3||n===255)'));
});

test('apron inspection follows fitted guns after refit and keeps the orbit camera outside the hull',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Stuttgart';p.port='Baden-Baden';spawnLocal();
 const craft={pos:[0,0,0],direction:V.basis(.98)},first=apronInspectionParts(craft);
 const next=U.guns.findIndex((g,i)=>i!==p.gun&&!g.turret);p.mounts=[next,next];
 const parts=apronInspectionParts(craft),cv={craft,parts,part:parts[1],el:{clientWidth:390,clientHeight:650}};
 const hull=shipMesh(ship().model);
 function clearsHull(){
  const eye=apronInspectionCamera(cv).eye,delta=V.sub(eye,cv.part.center),axis=V.unit(delta);
  const start=V.add(eye,V.mul(axis,200));
  return !orientedMeshContact(hull,craft.pos,craft.direction,pilotHullScale,start,V.mul(axis,-1),200.01);
 }`);
 assert.ok(run("first[1].label.startsWith('Gun 1 · ')&&parts[1].label==='Gun 1 · '+U.guns[next].name&&parts[2].label==='Gun 2 · '+U.guns[next].name"));
 assert.ok(run('dist(parts[1].center,parts[2].center)>.1'));
 assert.ok(run(`parts.every(part=>{cv.part=part;counter.zoom=1.85;return [-.9,0,.8].every(tilt=>{
  counter.tilt=tilt;return Array.from({length:12},(_,i)=>i*Math.PI/6).every(yaw=>{counter.heading=yaw;return clearsHull()})})})`));
});
