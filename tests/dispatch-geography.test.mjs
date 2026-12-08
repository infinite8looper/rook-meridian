import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const read=(run,expression)=>JSON.parse(run('JSON.stringify('+expression+')'));

test('the release charts supply 760 distinct source objective spheres with three vignette types',()=>{
 const {run}=game();
 const sites=read(run,'Object.keys(dispatchObjectiveRows).flatMap(system=>dispatchObjectiveSites(system))');
 assert.equal(run('Object.keys(dispatchObjectiveRows).length'),43);
 assert.equal(sites.length,760);
 assert.equal(new Set(sites.map(site=>site.id.toLowerCase())).size,760);
 for(const [key,counts] of Object.entries({
  radius:{600:68,1000:4,10000:688},type:{open:409,field:233,exclusion:118},
  legality:{lawful:468,unlawful:83,both:209}
 })){
  for(const [value,count] of Object.entries(counts))
   assert.equal(sites.filter(site=>String(site[key])===value).length,count,value);
 }
 assert.ok(sites.every(s=>s.pos.length===3&&s.pos.every(Number.isFinite)&&new Set(s.factions).size===s.factions.length));
 assert.deepEqual(read(run,"dispatchObjectiveSites('Unknown Gamma','Corsairs')"),[]);
});

test('a small Texas clearing has its own lawful default and the enclosing unlawful objective stays distinct',()=>{
 const {run}=game();
 const matching=(employer)=>read(run,`dispatchObjectiveSites('Texas',${JSON.stringify(employer)})
  .filter(site=>site.id==='ZONE_Li04_vignette10_exclusion'||site.id==='zone_li04_destroy_vignette_10')`);
 const [legal]=matching('Liberty Police, Inc.'),[illegal]=matching('Liberty Rogues');
 assert.deepEqual([legal.id,legal.pos,legal.radius,legal.type],
  ['ZONE_Li04_vignette10_exclusion',[-10362,0,-38027],600,'open']);
 assert.deepEqual([illegal.id,illegal.pos,illegal.radius,illegal.type],
  ['zone_li04_destroy_vignette_10',[-10359,0,-38030],10000,'exclusion']);
 assert.deepEqual(matching('Zoners'),[legal]);
 assert.deepEqual(matching('The Order'),[illegal]);
 assert.deepEqual(matching('Unknown employer'),[]);
});

test('local candidate sets exclude distant populations behind oriented cylinders, boxes and ellipsoids',()=>{
 const {run}=game();
 const fetch=n=>read(run,`dispatchObjectiveSites('New York').find(s=>s.id==='zone_li01_destroy_vignette_${n}').factions`);
 // The bounding spheres of Tradelane_21 and pop_ambient_badlands overlap sites 1 and 3;
 // their oriented box and radial ellipsoid surfaces are outside the 7,500 m query.
 const northwest=['Liberty Police, Inc.','Junkers','Liberty Rogues','Xenos','Bounty Hunters Guild'];
 assert.deepEqual(fetch(1),northwest);
 assert.deepEqual(fetch(3),northwest);
 // The Xeno patrol xenos2_3's midpoint is only 13,053 m from site 8. Its
 // 17,833 m rotated cylinder misses that query; using its bounding sphere would add Xenos.
 assert.deepEqual(fetch(8),['Liberty Police, Inc.','Junkers','Liberty Rogues','Bounty Hunters Guild']);
});

test('opponents come from the employer’s local hostility, with an empty result handed to sector fallback',()=>{
 const {run}=game();
 run("const alpha=dispatchObjectiveSites('Omicron Alpha','Outcasts'),lone=alpha.find(s=>s.id==='zone_Hi01_destroy_vignette_4')");
 assert.deepEqual(read(run,'lone.factions'),['Outcasts']);
 assert.deepEqual(read(run,"dispatchLocalRivals(lone,'Outcasts')"),[]);
 assert.ok(read(run,"dispatchRivals('Outcasts','Omicron Alpha')").includes('Bounty Hunters Guild'));
 assert.deepEqual(read(run,"dispatchLocalRivals(lone,'Bounty Hunters Guild')"),['Outcasts']);
 assert.deepEqual(read(run,"dispatchLocalRivals({factions:['Nomads','Outcasts']},'Liberty Navy')"),['Outcasts']);
});

test('the active physical Kepler chart applies its survey translation exactly once at placement',()=>{
 const {run}=game();
 run(`arrive('Kepler');
 const site=dispatchObjectiveSites('Kepler','Liberty Navy').find(s=>s.id==='zone_iw05_destroy_vignette_1');
 const mapped=chartJumpHolePoint(site.pos);`);
 assert.deepEqual(read(run,'site.pos'),[-36364,0,5579]);
 assert.deepEqual(read(run,'mapped'),[-26109,50,8804]);
 assert.deepEqual(read(run,'site.factions'),['Xenos','Bounty Hunters Guild']);
 assert.deepEqual(read(run,"dispatchLocalRivals(site,'Liberty Navy')"),['Xenos']);
});
