import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('five surveyed patrol systems expose only their distinct native cylinders, including translated Furnace routes',()=>{
 const {run}=game();
 for(const [system,count] of [['Texas',59],['Omega-7',50],['Omega-11',51],['Tau-23',17],['Omicron Gamma',3]]){
  run(`arrive('${system}')`);
  assert.equal(run('new Set(activePatrolSegments().map(s=>s.key)).size'),count);
  assert.equal(run('activePatrolSegments().length'),count);
  assert.ok(run('activePatrolSegments().every(s=>activePatrolRoutes().some(r=>r.legs.includes(s.line)))'));
 }
 run("arrive('Omega-11');const leg=activePatrolSegments()[0].line;");
 assert.ok(run('dist(V.mix(...leg,.5),furnacePoint([-25612,0,3783]))<1e-8'));
 run("arrive('Texas');delete p.texasFieldSurvey;p.loc={pos:flight.pos.slice()};spawnLocal(true);p.charted={Texas:true}");
 assert.equal(run('knownPatrolSegments().length'),0);
});

test('physical discovery tests both cylinder ends and altitude, writes once and restores through the pilot slot',()=>{
 const {run}=game();
 run(`arrive('Texas');const s=activePatrolSegments()[0],[a,b]=s.line,dir=V.unit(V.sub(b,a)),mid=V.mix(a,b,.5);
  const known=()=>knownPatrolSegments().some(q=>q.key===s.key);
  for(const outside of [V.sub(a,V.mul(dir,.01)),V.add(b,V.mul(dir,.01)),V.add(mid,[0,750.01,0])]){
   flight.pos=outside;updateDiscoveries();if(known())throw Error('discovery outside the volume');
  }
  flight.pos=V.add(mid,[0,750,0]);flight.vel=[0,0,0];flight.speed=flight.throttle=0;updateFlight(.01);
 `);
 assert.ok(run('known()&&!recordPatrolDiscoveries()'));
 run("startPilot('free')");
 assert.ok(run('known()&&p.patrolDiscoveries.Texas[s.key]'));
 assert.ok(run('knownPatrolSegments().length<46'));
 run("p=newPilot('classic');p.system='Texas';p.texasFieldSurvey=1;");
 assert.equal(run('knownPatrolSegments().length'),0);
});

test('a purchased system survey reveals corridors, keeping field and route knowledge on their original chart',()=>{
 const {run}=game();
 run("mountViewer=()=>{};p.port='Planet Manhattan';p.credits=10000;mode='station';var bought=buyChart('Texas');arrive('Texas');");
 assert.equal(run('bought'),true);
 assert.equal(run('knownPatrolSegments().length'),59);
 assert.equal(run('knownMiningFields().length'),6);
 run("startPilot('free')");
 assert.equal(run('knownPatrolSegments().length'),59);
 run("p.mission={source:'story'}");
 assert.equal(run('knownPatrolSegments().length'),0);
});

test('mixed population uses the two zone weights even when only one faction spawned',()=>{
 const {run}=game();
 run("arrive('Omega-7');p.charted={'Omega-7':true};const mixed=knownPatrolSegments().filter(s=>s.key.startsWith('bw03/hessians3/'));");
 assert.equal(run('mixed.length'),5);
 for(const [red,corsair,band] of [[-100,-20,'hostile'],[-100,-19,'neutral'],[100,19,'neutral'],[100,20,'friendly']]){
  run(`p.rep['Red Hessians']=${red};p.rep.Corsairs=${corsair}`);
  assert.equal(run('chartAffiliation(mixed[0].weights)'),band);
 }
 assert.equal(run("chartAffiliation([['Red Hessians',1],['Corsairs',3]])"),'neutral');
});

test('patrol and mining modes switch independently of labels; the selected band draws one footprint per known volume',()=>{
 const {run}=game();
 run(`arrive('Texas');p.charted={Texas:true};var drawn=[],xy=[],inkLog={save(){},restore(){},beginPath(){xy=[]},moveTo(x,y){xy.push([x,y])},
 lineTo(x,y){xy.push([x,y])},closePath(){},fill(){drawn.push(xy)},stroke(){}};
 const chartProject=o=>[o.pos[0],-o.pos[2]];
 paintChart=()=>{};navigationAction('navpatrol');drawChartPatrols(inkLog,chartProject,1);`);
 assert.ok(run("chart.patrol&&!chart.mining&&drawn.length===177&&drawn.every((path,i)=>path.length===(i%3?16:4))&&Math.abs(Math.hypot(drawn[0][3][0]-drawn[0][0][0],drawn[0][3][1]-drawn[0][0][1])-1500)<1e-6"));
 run("navigationAction('navaffiliation','hostile');drawn=[];drawChartPatrols(inkLog,chartProject,1)");
 assert.equal(run('drawn.length'),0);
 run("p.rep['Bounty Hunters Guild']=-60;drawChartPatrols(inkLog,chartProject,1);navigationAction('navmining');");
 assert.ok(run('drawn.length===138&&!chart.patrol&&chart.mining&&chart.labels'));
 run("navigationAction('navpatrol');navigationAction('navlabels');navigationAction('navpatrol')");
 assert.ok(run("!chart.patrol&&!chart.mining&&!chart.labels&&chart.affiliationBand==='hostile'"));
});
