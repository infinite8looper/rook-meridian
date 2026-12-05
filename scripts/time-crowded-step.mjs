#!/usr/bin/env node
// CPU time of a crowded flight step: the spawned home system, 24 hostile fighters
// (half with shields down), 4 unshielded cruisers and about 240 live shots, advanced
// with the real updateFlight at 1/120 s. Everything is created with the game's own
// spawn and launch functions. Reports CPU milliseconds per step (process CPU time,
// so a busy machine distorts it less than wall time) for the best of several runs.
// It also counts, per step, the shot tests, sphere tests, mesh ray casts (and the
// triangles in the meshes they were cast at) and hull sweeps: these are deterministic.
//
//   node scripts/time-crowded-step.mjs [--steps 240] [--runs 5]
//   GAME_ROOT=/path/to/another/checkout node scripts/time-crowded-step.mjs
import {game} from './game-vm.mjs';

const args=process.argv.slice(2),value=(name,fallback)=>args.includes(name)?Number(args[args.indexOf(name)+1]):fallback;
const steps=value('--steps',240),runs=value('--runs',5);
function once(){
 const run=game();
 run(`{let seed=24681357;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
 flight.pos=[0,0,0];flight.vel=[0,0,0];spawnClock=1e9;
 globalThis.crowd=[];
 for(let i=0;i<24;i++){const a=i/24*Math.PI*2,e=makeEnemy([Math.cos(a)*(160+i*9),(i%5-2)*30,Math.sin(a)*(160+i*9)],false,i);e.retaliating=true;if(i%2)e.shield=0;crowd.push(e)}
 for(let i=0;i<4;i++){const e=makeEnemy([(i-1.5)*220,60,520],true,i,{text:'Destroy the cruiser'});e.shield=0;crowd.push(e)}
 globalThis.volley=n=>{for(let i=0;i<n;i++){const target=crowd[(i*7+n)%crowd.length],from=[Math.random()*600-300,Math.random()*200-100,Math.random()*600-300];
  const aim=V.add(target.pos,[Math.random()*16-8,Math.random()*8-4,Math.random()*16-8]);
  launchBolt(from,V.mul(V.unit(V.sub(aim,from)),600),{ttl:1,damage:1,shieldDamage:1,weaponKind:'laser',radius:1.55})}};
 volley(240);for(let i=0;i<30;i++){updateFlight(1/120)}`);
 // Deterministic cost counters: the scripted step is seeded, so these counts are
 // the same on any machine and can be compared between two checkouts.
 run(`globalThis.cost={shotTests:0,sphereTests:0,meshRays:0,meshRayTriangles:0,hullSweeps:0};
 {const ray=weaponRayContact,sphere=raySphere,mesh=meshContact,sweep=sweepHullMesh;
  weaponRayContact=function(){cost.shotTests++;return ray.apply(this,arguments)};
  raySphere=function(){cost.sphereTests++;return sphere.apply(this,arguments)};
  meshContact=function(m){cost.meshRays++;cost.meshRayTriangles+=m.p.length/9;return mesh.apply(this,arguments)};
  sweepHullMesh=function(){cost.hullSweeps++;return sweep.apply(this,arguments)}}`);
 const before=process.cpuUsage();
 const info=run(`(()=>{let shots=0,hits=0;for(let i=0;i<${steps};i++){
  p.hull=ship().hull;p.shield=maxShield();spawnClock=1e9;for(const e of crowd){e.health=e.maxHealth;e.dead=false}
  const live=bolts.length;if(live<240)volley(240-live);shots+=bolts.length;const was=bolts.length;updateFlight(1/120);hits+=was-bolts.length}
  return {cost,meanShots:shots/${steps},removed:hits,vessels:world.filter(e=>isFlightVessel(e)).length,entities:world.length}})()`);
 const used=process.cpuUsage(before);
 return {ms:(used.user+used.system)/1000/steps,...info};
}
const results=[];for(let i=0;i<runs;i++)results.push(once());
results.sort((a,b)=>a.ms-b.ms);
console.log(JSON.stringify({bestMsPerStep:+results[0].ms.toFixed(3),medianMsPerStep:+results[runs>>1].ms.toFixed(3),allMs:results.map(r=>+r.ms.toFixed(3)),steps,perStep:Object.fromEntries(Object.entries(results[0].cost).map(([k,v])=>[k,+(v/steps).toFixed(1)])),meanLiveShots:Math.round(results[0].meanShots),shotsRemoved:results[0].removed,vessels:results[0].vessels,entities:results[0].entities}));
