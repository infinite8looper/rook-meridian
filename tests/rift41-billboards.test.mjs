import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('each original field retains its source population, view cone and handover across the four display settings',()=>{
 const {run}=game();
 const settings=JSON.parse(run('JSON.stringify([.6,.8,1,"native"].map(riftDebrisQuality))'));
 for(const [i,s] of settings.entries()){
  assert.equal(s.count,[100,250,400,400][i]);
  assert.ok(Math.abs(s.offset-s.radius-[900,975,1200,1200][i])<1e-8);
  assert.ok(Math.abs(s.near-[910,1155,1400,1400][i])<1e-8);
  assert.ok(Math.abs(s.radius/s.offset-Math.tan(35*Math.PI/180))<1e-8);
  assert.equal(s.far-s.near,500);
 }
 assert.ok(run(`(()=>{const s=riftDebrisQuality(1);return riftCardAlpha(s.near-1,0,s)===0&&
  riftCardAlpha(s.near+250,0,s)===.5&&riftCardAlpha(s.offset,0,s)===1&&riftCardAlpha(s.offset,s.radius**2,s)===0})()`));
});

test('rock portraits retain world positions through normal flight while departing points reenter invisibly at the surface',()=>{
 const {run}=game();
 run(`arrive('Omega-41');
  const camera={eye:rift41Point([28000,0,14000]),basis:V.basis()},quality=riftDebrisQuality(1),pools=new Map();
  const sample=()=>{const result=new Map();visitRiftCards(pools,camera,quality,(c,a)=>result.set(c,c.pos.slice()));return result};
  const before=sample(),still=sample();camera.eye=V.add(camera.eye,[14,0,80]);camera.basis=V.basis(.04,.01);
  const moved=sample(),rocks=pools.get(riftDebrisRegions[0]).cards;`);
 assert.ok(run('pools.size===1&&rocks.length===400&&before.size>360&&still.size===before.size'));
 assert.ok(run('[...before].every(([c,v])=>dist(v,still.get(c))===0)'));
 assert.ok(run('[...moved].filter(([c,v])=>before.has(c)&&dist(before.get(c),v)===0).length>325'));
 assert.ok(run('new Set(rocks.map(c=>c.tile)).size>55&&rocks.every(c=>c.width>=40&&c.width<=110)'));
 assert.ok(run(`(()=>{const pool=pools.get(riftDebrisRegions[0]),card=rocks[0];
  card.pos=V.add(pool.center,[0,quality.radius+10,0]);const visible=sample().has(card);
  return !visible&&Math.abs(dist(card.pos,pool.center)-quality.radius)<1e-7})()`));
});

test('the two mine-region card pools have their own boundaries and the main field has exactly nine visual clearings',()=>{
 const {run}=game();
 run(`arrive('Omega-41');const [main,northeast,west]=riftDebrisRegions;`);
 assert.ok(run('rift41Cuts.map(c=>inRiftDebrisRegion(main,c.pos)).every((v,i)=>v===(i>=9))'));
 for(const region of ['northeast','west']){
  assert.ok(run(`inRiftDebrisRegion(${region},V.add(${region}.pos,[7999.99,0,0]))&&
   !inRiftDebrisRegion(${region},V.add(${region}.pos,[8000.01,0,0]))`));
 }
 assert.ok(run(`(()=>{const camera={eye:V.add(west.pos,[0,0,-11900]),basis:V.basis()},pools=new Map();
  let inner=0,outer=0;visitRiftCards(pools,camera,riftDebrisQuality(1),card=>{
   if(inRiftDebrisRegion(west,card.pos))inner++;else outer++;
  });return inner>30&&outer>0&&pools.get(west).cards.length===400&&pools.get(main).cards.length===400})()`));
});

test('the exterior fixed cube shell reuses actual slots and leaves collision, cargo and saved survey state alone',()=>{
 const {run}=game();
 run(`arrive('Omega-41');const camera={eye:rift41Point([28000,0,14100]),basis:V.basis()},settings=riftDebrisQuality(1);
  flight.pos=camera.eye.slice();updateEnvironment(0);const contacts=world.length,core=flight.riftCells.size;
  const outside=[],drawFixed=drawRiftFixedRock;drawRiftFixedRock=e=>outside.push(e);
  const r={lens:[.9,.6]};drawRiftCubeShell(r,camera,settings);drawRiftFixedRock=drawFixed;`);
 assert.ok(run('outside.length>0&&outside.every(e=>!world.includes(e)&&!flight.riftCells.has(e.riftCubeKey))'));
 assert.ok(run(`outside.some(e=>{const depth=V.dot(V.sub(e.riftCubeCenter,camera.eye),camera.basis[2]);
   return depth>1200&&depth<1400&&dist(e.riftCubeCenter,camera.eye)>1400})&&world.length===contacts&&flight.riftCells.size===core`));
 assert.ok(run(`(()=>{const e=outside[0],center=e.riftCubeKey.split('/').map(Number),cube=rift41Cube(center,.5);
  return rift41GlobalGrid.sizes.some((_,i)=>dist(e.pos,riftFixedPiece(rift41GlobalGrid,cube,e.riftCubeCenter,e.riftCubeKey,i).pos)<1e-8)})()`));
 run(`save();startPilot('free');`);assert.ok(run("!JSON.stringify(p).includes('riftTile')&&!JSON.stringify(p).includes('riftOuterCubes')"));
});
