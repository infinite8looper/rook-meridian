import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run("arrive('Texas');const zone=name=>activePoliticalZones().find(z=>z.key.endsWith(name));");
 return run;
}

test('the Texas physical chart has the 23 original non-path populations and uses the declared shape',()=>{
 const run=visit();
 assert.deepEqual(JSON.parse(run("JSON.stringify(['sphere','ellipsoid','box'].map(shape=>activePoliticalZones().filter(z=>z.shape===shape).length))")),[12,8,3]);
 run(`const sphere=zone('brazos_planet'),lane=zone('Tradelane_1'),bg=zone('ambient_nw');
  const local=(z,u,y,v)=>[z.pos[0]+z.cos*u+z.sin*v,z.pos[1]+y,z.pos[2]-z.sin*u+z.cos*v];`);
 assert.ok(run('insidePoliticalZone(sphere,local(sphere,0,0,3999.99))&&!insidePoliticalZone(sphere,local(sphere,0,0,4000))'));
 assert.ok(run('insidePoliticalZone(lane,local(lane,798.99,798.99,38298.99))&&!insidePoliticalZone(lane,local(lane,799.01,0,0))&&!insidePoliticalZone(lane,local(lane,0,799.01,0))&&!insidePoliticalZone(lane,local(lane,0,0,38299.01))'));
 assert.ok(run('insidePoliticalZone(bg,local(bg,0,0,90839.99))&&!insidePoliticalZone(bg,local(bg,0,0,90840.01))&&!insidePoliticalZone(bg,local(bg,46146.01,0,0))'));
 run("delete p.texasFieldSurvey;p.loc={pos:flight.pos.slice()};spawnLocal(true);p.charted={Texas:true}");
 assert.equal(run('knownPoliticalZones().length'),0);
 run("arrive('Texas');arrive('Colorado')");
 assert.equal(run('activePoliticalZones().length'),0);
});

test('the chart weights every native faction entry, including repeated factions, independently of chance to spawn',()=>{
 const run=visit();
 assert.deepEqual(JSON.parse(run("JSON.stringify(zone('brazos_planet').weights)")),[['Liberty Police, Inc.',200]]);
 assert.deepEqual(JSON.parse(run("JSON.stringify(zone('North_Dallas_debris_field').weights)")),[['Liberty Rogues',100],['Bounty Hunters Guild',100],['Junkers',100]]);
 run(`p.rep.Junkers=0;p.rep['Liberty Rogues']=90;p.rep['Bounty Hunters Guild']=90`);
 assert.equal(run("chartAffiliation(zone('North_Dallas_debris_field').weights)"),'friendly');
 run("p.rep['Liberty Rogues']=-89;p.rep['Bounty Hunters Guild']=-90");
 assert.equal(run("chartAffiliation(zone('North_Dallas_debris_field').weights)"),'neutral');
 run("p.rep['Liberty Rogues']=-90");
 assert.equal(run("chartAffiliation(zone('North_Dallas_debris_field').weights)"),'hostile');
 const houston=JSON.parse(run("JSON.stringify(Object.fromEntries(zone('houston_planet').weights))"));
 assert.equal(houston['Deep Space Engineering'],150);
 assert.equal(houston['Universal Shipping'],150);
 assert.equal(houston['Orbital Spa and Cruise'],100);
});

test('entering a three-dimensional population records it independently of route segments and saves overlapping areas',()=>{
 const run=visit();
 run(`p.charted={};const north=zone('North_Dallas_debris_field'),knows=z=>knownPoliticalZones().includes(z);
  flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  flight.pos=V.add(north.pos,[0,10000.01,0]);updateFlight(.01);`);
 assert.equal(run('knows(north)'),false);
 run('flight.pos=V.add(north.pos,[0,9999,0]);updateFlight(.01)');
 assert.equal(run('knows(north)&&!knownPatrolSegments().length'),true);
 run("startPilot('free');const savedCount=knownPoliticalZones().length;flight.pos=zone('brazos_planet').pos.slice();updateDiscoveries();");
 assert.ok(run("knows(zone('brazos_planet'))&&knows(zone('brazos_police'))&&knownPoliticalZones().length>=savedCount+2"));
 run("startPilot('free')");
 assert.ok(run("knows(north)&&knows(zone('brazos_planet'))&&knows(zone('brazos_police'))"));
});

test('earlier mining visits reveal the same population, while patrol entries and old sector visits keep their own discoveries',()=>{
 const run=visit();
 run(`p.charted={};delete p.politicalDiscoveries;const east=zone('East_Dallas_debris_field');
  p.miningDiscoveries={Texas:{[east.key]:true}};p.patrolDiscoveries={Texas:{'li04/bounty3/1':true}};
  save();startPilot('free');`);
 assert.equal(run('knownPoliticalZones().length'),1);
 assert.equal(run('knownPoliticalZones()[0].key'),run('east.key'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(knownPatrolSegments().map(s=>s.key))')),['li04/bounty3/1']);
 run('p.charted.Texas=true');
 assert.deepEqual(JSON.parse(run('JSON.stringify([knownPoliticalZones().length,knownPatrolSegments().length,knownMiningFields().length])')),[23,72,6]);
 // The source marks each physical cylinder once even when a patrol reverses along it.
 const cylinders={bounty1:4,bounty2:6,bounty3:4,bounty4:8,bounty5:6,bounty6:6,bounty7:6,bounty8:6,
  navy1:1,xenos4:6,republican1:1,xenos2:5,xenos1:9,xenos3:4};
 const expectedKeys=Object.entries(cylinders).flatMap(([path,count])=>Array.from({length:count},(_,i)=>'li04/'+path+'/'+(i+1)));
 assert.deepEqual(Array.from(run('knownPatrolSegments().map(s=>s.key)')).sort(),expectedKeys.sort());
 for(const [survey,expected] of [['texasXenoAssaultSurvey',59],['texasXenoFieldSurvey',54],['texasBeringSurvey',47]]){
  run(`delete p.${survey};save();startPilot('free')`);
  assert.equal(run('knownPatrolSegments().length'),expected,survey);
 }
});

test('selected affiliation is shared between patrol and political layers while each filters its own discoveries',()=>{
 const run=visit();
 run(`p.charted={Texas:true};p.rep={};for(const z of activePoliticalZones())for(const [f] of z.weights)p.rep[f]=-60;
  let outlines=0,boxes=0,vertices=0;const plot={save(){},restore(){},translate(){},rotate(){},beginPath(){},lineTo(){vertices++},moveTo(){vertices++},
   closePath(){},rect(){boxes++},fill(){outlines++},stroke(){}};
  paintChart=()=>{};navigationAction('navpolitical');navigationAction('navaffiliation','hostile');
  drawChartPolitics(plot,o=>[o.pos[0],-o.pos[2]],1);`);
 assert.ok(run("chart.political&&!chart.patrol&&!chart.mining&&outlines===23&&boxes===3&&vertices===20*16&&chartAffiliationStatus(true)==='23 hostile of 23 surveyed population areas'"));
 run("navigationAction('navpatrol')");
 assert.ok(run("chart.patrol&&!chart.political&&chartAffiliationStatus(false)==='72 hostile of 72 surveyed patrol segments'"));
 run("navigationAction('navmining');navigationAction('navpolitical');navigationAction('navpolitical')");
 assert.ok(run('!chart.mining&&!chart.patrol&&!chart.political'));
});

test('political overview fits the long ambient populations while a zoomed or panned view holds its position',()=>{
 const run=visit();
 run(`chart.level='local';p.charted={Texas:true};paintChart=()=>{};chart.offset=[0,0];chart.zoom=chartOverviewZoom();
  const original=chart.zoom;navigationAction('navpolitical');const fitted=chart.zoom;
  chart.zoom=.7;chart.offset=[30,-40];navigationAction('navpatrol');navigationAction('navpolitical');`);
 assert.ok(run("fitted<original&&chart.zoom===.7&&chart.offset.join()==='30,-40'"));
});
