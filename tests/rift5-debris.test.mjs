import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the two Rift-5 image fields use their own fill, source width, quality and 35 percent fade',()=>{
 const {run}=game();run(`arrive('Omega-5');const q=riftDebrisQuality(1,{ice:true}),medium=riftDebrisQuality(.8,{ice:true}),low=riftDebrisQuality(.6,{ice:true});
 const cam={eye:rift5Point([27000,0,12000]),basis:V.basis()},pools=new Map();
 const sample=()=>visitRiftCards(pools,cam,q,()=>{});sample();const pool=pools.get(rift5DebrisRegions[0]);
 const still=pool.cards.map(c=>c.pos.slice());sample();`);
 assert.ok(run('q.count===600&&medium.count===375&&low.count===150&&Math.abs(q.offset-q.radius-1000)<1e-7'));
 assert.ok(run('pool.cards.length===600&&pool.cards.every((c,i)=>dist(c.pos,still[i])===0&&c.width>=90&&c.width<=110)'));
 assert.ok(run('riftCardAlpha(1600,0,q,1300)===.6&&riftCardAlpha(1600,0,q,1400)===.4'));
 assert.ok(run('Math.abs(riftCardAlpha(q.offset,q.radius**2*(1-.35*.35*.5),q)-.5)<1e-10'));
 run(`cam.eye=rift5Point(rift5MineCenter);sample();`);
 assert.ok(run('pools.get(rift5DebrisRegions[1]).cards.length===600'));
 run(`cam.eye=V.add(rift5Point(rift5MineCenter),V.mul(rift5MineAxes[2],17000));sample();`);
 assert.ok(run('!pools.has(rift5DebrisRegions[1])&&pools.has(rift5DebrisRegions[0])'));
});

test('the silent front clearing and eight main exclusions suppress imagery while the four physical vignette clearings do not',()=>{
 const {run}=game();run(`arrive('Omega-5');const [ice,mines]=rift5DebrisRegions;
 const has=(r,p)=>inRiftDebrisRegion(r,rift5Point(p));`);
 assert.ok(run('rift5IcePockets.every((p,i)=>has(ice,p.slice(0,3))===(i>=6))'));
 assert.ok(run('!has(ice,[-7863,100,10593])&&!has(ice,rift5MineCenter)&&!has(mines,rift5Clearing)'));
 assert.ok(run('!has(ice,[90466,0,-346])&&has(ice,[90465.99,0,-346])'));
 assert.ok(run('has(mines,V.add(rift5Clearing,[0,5999,0]))===false&&has(mines,V.add(rift5Clearing,[0,6001,0]))'));
});

test('the native belt builder caps render parts, wraps two spokes per tile and fades distance squared, facing and exclusion-field reach',()=>{
 const {run}=game();run(`arrive('Omega-5');const [outer,inner]=rift5IceBands;
 const at=(belt,d,side=1)=>rift5SpokeAppearance(belt,belt.spokes[0],V.add(belt.spokes[0].pos,[side*d,0,0]),1);
 const mount=rift5Point(rift5MineCenter),long=rift5MineAxes[0];`);
 assert.ok(run('outer.sections.length===16&&outer.spokes.length===98&&inner.sections.length===11&&inner.spokes.length===22'));
 assert.ok(run('dist(outer.spokes[0].pos,outer.pos)===85000&&dist(inner.spokes[0].pos,inner.pos)===6500'));
 assert.ok(run('outer.height===10000&&inner.height===3000&&outer.sections.at(-1)[1]===98&&inner.sections.at(-1)[1]===22'));
 assert.ok(run('at(inner,3000).alpha===0&&at(inner,4500).alpha===1&&at(inner,45000).alpha===1&&at(inner,54000).alpha===0'));
 assert.ok(run('Math.abs(at(inner,Math.sqrt((3000**2+4500**2)/2)).alpha-.5)<1e-10&&at(outer,100000,-1).alpha===1'));
 assert.ok(run(`rift5SpokeAppearance(outer,outer.spokes[0],V.add(outer.spokes[0].pos,[0,0,20000]),1).alpha===0&&
  rift5MineBandFraction(mount)===1&&Math.abs(rift5MineBandFraction(V.add(mount,V.mul(long,16500)))-.5)<1e-8&&rift5MineBandFraction(V.add(mount,V.mul(long,17100)))===0`));
});

test('outer visual ice cubes match the physical stencil and never enter the pilot save or legacy route',()=>{
 const {run}=game();run(`p=newPilot('free');p.system='Omega-5';p.outerWreckSurveys={'Omega-5':true};p.loc={pos:[550,240,760]};p.port=null;spawnLocal(true);
 const wasLegacy=!chartedRift5();arrive('Omega-11');arrive('Omega-5');
 const cam={eye:rift5Point([26200,0,14100]),basis:V.basis()},q=riftDebrisQuality(1,{ice:true});
 flight.pos=cam.eye.slice();updateEnvironment(0);const contactCount=world.length,r={lens:[1.2,.7]},found=[];
 const draw=drawRiftFixedRock;drawRiftFixedRock=e=>found.push(e);drawRiftCubeShell(r,cam,q);drawRiftFixedRock=draw;
 const outer=found[0],local=outer.riftCubeKey.split('/').map(Number),cube=rift41Cube(local);
 save();`);
 assert.ok(run('wasLegacy&&chartedRift5()&&found.length>10&&world.length===contactCount'));
 assert.ok(run('found.every(e=>e.rift5Field&&e.ice&&!world.includes(e)&&!flight.riftCells.has(e.riftCubeKey))'));
 assert.ok(run('rift5Fields[0].sizes.some((_,i)=>dist(riftFixedPiece(rift5Fields[0],cube,outer.riftCubeCenter,outer.riftCubeKey,i).pos,outer.pos)<1e-9)'));
 assert.ok(run("!JSON.stringify(p).includes('riftTile')&&!JSON.stringify(p).includes('riftBands')"));
});
