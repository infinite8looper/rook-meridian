import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();run("arrive('Manchester');flight.pos=ironmereIce.pos.slice();flight.direction=V.basis();updateIronmereIce(.05)");
 return run;
}
test('Pale Harbor keeps its 50 km ice ellipsoid and four passable surveyed corridors',()=>{
 const run=visit();
 assert.ok(run(`const site=hazardZones.find(e=>e.mineableGood==='Hydrocarbons');
 [24999,25001].every((x,i)=>inIronmereIce(V.add(ironmereIce.pos,[-x,0,0]))===!i)&&
 [14999,15001].every((h,i)=>inIronmereIce(V.add(ironmereIce.pos,[0,h,0]))===!i)&&
 chartMiningFields().find(f=>f.field===site.name).voids.length===4&&
 ironmereIceVoids.every(v=>zoneDepth(site,v.pos)===0)&&
 world.filter(e=>e.ironRig).every(e=>ironmereIceClear(e.pos))&&ironmereIceClear(laneRoutePort('hole:Leeds').pos)`));
 assert.ok(run(`ironmereIceVoids.every(v=>{
 if(v.r)return insideIronmereClearing(v,V.add(v.pos,[0,v.r-.01,0]))&&!insideIronmereClearing(v,V.add(v.pos,[0,v.r+.01,0]));
 const cross=n=>V.add(v.pos,[n*Math.cos(v.angle),0,-n*Math.sin(v.angle)]);
 return insideIronmereClearing(v,cross(v.half[0]-.01))&&!insideIronmereClearing(v,cross(v.half[0]+.01))})`));
});
test('fixed carbon slabs use all six original seats, source bounds, individual surfaces and physical collision',()=>{
 const run=visit();
 assert.ok(run(`const occupied=[...flight.ironCells.values()].find(group=>group.length===6),cube=rift41Cube(occupied[0].ironCube,.4);
 occupied.every((e,i)=>e.ironCarbon===ironmereIceStencil[i].size&&e.ore===0&&e.hp===Infinity&&
 dist(e.pos,mountToWorld(ironmereIceStencil[i].offset,e.ironCube,cube.basis,200))<.001)&&
 new Set(world.filter(e=>e.ironCube).map(e=>e.model)).size===8`));
 assert.ok(run(`const slab=occupied[0],axis=slab.riftAxes[0],from=V.add(slab.pos,V.mul(axis,120));
 const hit=weaponRayContact(from,V.mul(axis,-1),slab,250);
 hit&&hit.distance>80&&hit.distance<130&&!weaponRayContact(V.add(from,V.mul(slab.riftAxes[1],48)),V.mul(axis,-1),slab,250)&&
 world.filter(e=>e.ironCube).every(e=>!ironmereIceClear(e.pos,e.r))`));
 assert.ok(run(`Object.keys(ironmereIceBounds).every(size=>[true,false].every(far=>{
 const f=ironmereIceSurface(size,3,far),[lo,hi]=ironmereIceBounds[size];
 return lo.every((v,k)=>{const a=f.mesh.p.filter((_,i)=>i%3===k).map(n=>n*f.r);return Math.abs(Math.min(...a)-v)<1e-6&&Math.abs(Math.max(...a)-hi[k])<1e-6})}))`));
});
test('the fourteen fragments retain drift, grade and spin on a cold pilot reload and yield exactly one unit from a rich chip',()=>{
 const run=visit();assert.ok(run(`const states=()=>JSON.stringify(flight.ironDrift.map(e=>[e.pos,e.vel,e.turn,e.turnAxis,e.turnRate,e.model,e.ore]));
 updateIronmereIce(.5);const live=flight.ironDrift.filter(e=>e&&!e.dead),sample=states();
 live.length===14&&live.some(e=>e.ore===0)&&live.some(e=>e.ore===1)&&live.every(e=>e.vel.every(v=>Math.abs(v)<=15)&&e.turnAxis.every(v=>Math.abs(v*e.turnRate)<=3.000001))`));
 assert.ok(run(`save();startPilot('free');states()===sample`));
 assert.ok(run(`const count=()=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good==='Hydrocarbons').length;
 const rich=flight.ironDrift.find(e=>e.ore),poor=flight.ironDrift.find(e=>!e.ore),prior=count();
 const shot=e=>resolveProjectileContact({who:'player',damage:22},{entity:e,point:e.pos});
 shot(poor);const barren=count();shot(rich);const after=count();shot(rich);poor.dead&&rich.dead&&prior===barren&&after===prior+1&&count()===after`));
});
test('old airborne and story pilots keep their original chart until a new eligible visit',()=>{
 const run=visit();
 assert.ok(run(`delete p.ironmereCarbonSurvey;save();startPilot('free');!chartedIronmereCarbon()&&!world.some(e=>e.ironCarbon)`));
 assert.ok(run(`arrive('Leeds');arrive('Manchester');chartedIronmereCarbon()&&flight.ironCells instanceof Map`));
 assert.ok(run(`p.slot='classic';p.chapter=3;p.mission={source:'story'};!chartedIronmereCarbon()`));
});
test('the field fades physical fragments, shades the belt from the system sun and keeps background cards out of the cleared box',()=>{
 const run=visit();
 assert.ok(run(`const camera={eye:ironmereIce.pos.slice(),basis:V.basis()},rock=flight.ironDrift[0],center=V.add(camera.eye,[0,0,105]);
 const fades=[125,150,155].map(n=>plasmaRockOpacity({...rock,pos:V.add(center,[n,0,0])},camera));
 fades[0]===1&&Math.abs(fades[1]-1/7)<1e-9&&fades[2]===0&&ironmereBands[0].height===4000&&ironmereBands[0].sections.length===6&&
 ironmereCardRegions[0].worldContains(ironmereIceVoids[1].pos)&&!ironmereCardRegions[0].worldContains(ironmereIceVoids[2].pos)&&
 ironmereRockLight({},camera).rays[0].rgb.every(v=>v>0&&v<210/255)`));
});
