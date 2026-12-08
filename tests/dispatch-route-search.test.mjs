import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const read=(run,code)=>JSON.parse(run('JSON.stringify('+code+')'));

test('the Hearth ring and Huntsville station produce distinct reachable objectives via original lane endpoints',()=>{
 const {run}=game();
 run("p=newPilot('classic');p.chapter=13;p.system='New York';p.port='Manhattan'");
 const summarize=()=>read(run,`(()=>{
  const dock=dispatchSourceDocks[p.port][1],sites=dispatchReachableSites('Liberty Police, Inc.');
  return [dock,sites.length,sites.filter(s=>dist(s.pos,dock)<24000+s.radius).length,
   Math.round(Math.max(...sites.map(s=>dist(s.pos,dock)))),new Set(sites.map(s=>s.id)).size];
 })()`);
 assert.deepEqual(summarize(),[[-33267,0,-28810],19,7,89430,19]);
 run("p.system='Texas';p.port='LPI Huntsville'");
 assert.deepEqual(summarize(),[[42208,0,-21538],11,3,108661,11]);
 assert.deepEqual(read(run,'[Object.keys(dispatchSourceDocks).length,Object.values(dispatchSourceLanes).flat().length]'),[165,124]);
 run("p.port='Manhattan'");
 assert.deepEqual(read(run,"dispatchReachableSites('Liberty Police, Inc.')"),[]);
});

test('source jumps use the employer’s preference and the exact remote mouth',()=>{
 const {run}=game();
 run("p=newPilot('free');p.system='Edinburgh';p.port='Aberdeen Border Station'");
 assert.deepEqual(read(run,"dispatchReachableSites('Bretonia Police').map(s=>s.system).sort()"),
  [...Array(6).fill('Edinburgh'),'Leeds']);
 assert.ok(run("dispatchReachableSites('Mollys').every(s=>s.system==='Edinburgh')"));
 assert.deepEqual(read(run,`dispatchSourcePassages('Frankfurt').filter(g=>g.destination==='Hamburg')
   .map(g=>[g.id,dispatchReturnPassage('Frankfurt',g).id])`),
  [['Rh04_to_Rh02_hole','Rh02_to_Rh04_hole'],['Rh04_to_Rh02_holeb','Rh02_to_Rh04_holeb']]);
 assert.deepEqual(read(run,"['Nomads','Zoners','Blood Dragons','Bounty Hunters Guild'].map(dispatchJumpPreference)"),
  ['gate','any','hole','any']);
});

test('a pilot without the customs key cannot receive the same cross-gate objective as a free pilot',()=>{
 const {run}=game();
 // None of the surveyed Hearth desks has a Texas objective inside its budget.
 // Put just the issuing dock 100 m short of the actual Texas gate. All gate,
 // lane, and objective coordinates and the player clearance code remain live.
 run(`p=newPilot('classic');p.chapter=0;p.storyWork={chapter:0};p.system='New York';p.port='Range fixture';
 const gate=dispatchSourcePassages('New York').find(e=>e.kind==='gate'&&e.destination==='Texas');
 dispatchSourceDocks[p.port]=[p.system,V.add(gate.pos,[100,0,0])];
 const across=()=>dispatchReachableSites('Liberty Police, Inc.').filter(s=>s.system==='Texas').map(s=>s.id);`);
 assert.deepEqual(read(run,'across()'),[]);
 run("p.slot='free'");
 assert.deepEqual(read(run,'across()'),['zone_li04_destroy_vignette_4','zone_li04_destroy_vignette_5']);
 run("p.slot='classic';p.concordClearance=true");
 assert.deepEqual(read(run,'across()'),['zone_li04_destroy_vignette_4','zone_li04_destroy_vignette_5']);
 run('dispatchSourceDocks[p.port][1]=gate.pos');
 assert.deepEqual(read(run,'across()'),[]); // Strictly positive gate approach distance.
});

test('open flight keeps genuinely separate holes and gates available while the pilot’s locked next hop is honored',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=0;p.storyWork=null;p.system='New York';p.port='Range fixture';
 const mouth=dispatchSourcePassages(p.system).find(e=>e.kind==='hole'&&e.destination==='Texas');
 dispatchSourceDocks[p.port]=[p.system,V.add(mouth.pos,[100,0,0])];
 const texas=()=>dispatchReachableSites('Liberty Rogues').filter(s=>s.system==='Texas').map(s=>s.id);`);
 assert.ok(run("!concordGateRestriction(mouth)"));
 assert.deepEqual(read(run,'texas()'),[]);
 run("p.slot='free'");
 assert.ok(read(run,"dispatchReachableSites('Bounty Hunters Guild').some(s=>s.passage?.id===mouth.id&&s.passage.backId==='Li04_to_Li01_hole')"));
});
