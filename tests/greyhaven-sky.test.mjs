import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function grey(){
 const {run}=game();
 run(`Math.random=seeded("Greyhaven launch");mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};arrive('Leeds');`);
 return s=>run(s,180000);
}

test('the old 48 km world alone stays safe for a pilot already at Ashwick on Continue',()=>{
 const run=grey();
 run(`delete p.ashwickSky;p.port=null;p.loc={pos:ashwick.pos.slice()};spawnLocal(true);`);
 assert.ok(run("!chartedGreyhavenSky()&&!frontierPrimary()&&!laneRoutePort('Skep')&&!environmentAt(flight.pos).stellarDamage"));
 assert.ok(run("liveMining.length===1&&liveMining[0].field==='Greywether Drift'&&!clockOpen()"));
 run("p.port='Leeds';spawnLocal(true)");
 assert.ok(run('chartedGreyhavenSky()&&frontierPrimary()===ashwick&&laneRoutePort("Skep")'));
 run("spawnLocal(true)");
 assert.equal(run('hazardZones.filter(z=>z.star).length'),4);
});

test('the outer warnings precede heat loss and every lane and port clears the four atmospheres',()=>{
 const run=grey();
 const reports=JSON.parse(run(`JSON.stringify(hazardZones.filter(z=>z.star).map(z=>{
  const e=laneRoutePort(z.name),sample=d=>environmentAt(V.add(z.pos,[0,d,0]));
  const outer=sample(z.r+1),inner=sample(z.r-1),hot=sample(z.star.lethalRadius-50);
  const rings=world.filter(q=>q.kind==='lane'&&q.gridIndex!=null);
  const clear=rings.every(q=>segmentGap(q.pos,getE(q.mate)?.pos||q.pos,z.pos)>z.r);
  const ports=greyhavenPorts.every(([name])=>dist(laneRoutePort(name).pos,z.pos)>z.r||name==='Leeds');
  return [e.name,!outer.labels.includes(z.name+' · '+z.kind),!!environmentalCall(inner.labels.join(' / ')),!inner.stellarDamage,
   hot.stellarDamage>0,!!hot.planetaryHeat===!e.ashwick,clear,ports,e.avoidRadius>=z.r];
 }))`));
 assert.equal(reports.length,4);
 for(const [name,...flags] of reports)assert.ok(flags.every(Boolean),name+' '+flags.join());
 run(`const start=p.hull;flight.pos=V.add(skep.pos,[0,6000,0]);updateEnvironment(.05)`);
 assert.ok(run('p.hull<start&&p.hull>0&&environment.planetaryHeat'));
});

test('the star and moons have separate surface maps, live models and field notes',()=>{
 const run=grey();
 run(`const calls=[],r={gl:true,mesh:(key,build,pos,scale,basis,mode,color,texture)=>calls.push({key,pos,scale,mode,texture})};
 for(const body of greyhavenSky){
  const e=laneRoutePort(body.name);
  drawContact(e,r,{eye:[0,0,0]},12);
  observeContact(e,'Visual identification');
 }
 const entries=Object.values(p.notebook).filter(e=>e.greySkyBody);
 const paths=greyhavenSky.map(b=>planetSurfacePath(laneRoutePort(b.name),p.system));`);
 assert.ok(run('new Set(paths).size===3&&ashwickMesh().surfaceAtlas===paths[0]'));
 assert.ok(run('calls.length===3&&calls[0].mode===28&&calls.slice(1).every((c,i)=>c.mode===1&&c.texture===paths[i+1])'));
 assert.ok(run('entries.length===3&&entries.every(e=>notebookNote(e).includes(greyhavenSky.find(b=>b.name===e.name).note))'));
 assert.ok(run('notebookModel(entries.find(e=>e.ashwick),r).mesh.surfaceAtlas===paths[0]'));
});

test('Skep casts an eclipse only where it lies between a hull and Ashwick',()=>{
 const run=grey();
 run(`const axis=V.unit(V.sub(skep.pos,ashwick.pos)), sample=angle=>ashwickLight.sample(
   V.add(skep.pos,V.add(V.mul(axis,12000),[0,angle,0])),true).rays[0].rgb[0]`);
 assert.equal(run('sample(0)'),0);
 assert.equal(run('sample(16000)'),1);
 assert.ok(run('sample(6100)>0&&sample(6100)<1'));
});

test('watch pairs complete the Greyhaven ring and field circuits with clearance',()=>{
 const run=grey();
 for(const key of ['bank','shelf','moors','ring']){
  const result=JSON.parse(run(`(()=>{
   const route=currentPatrolRoute('grey/${key}'),[a,b]=route.legs[0];
   flight.pos=V.add(V.mix(a,b,.6),[0,80,0]);flight.vel=[0,0,0];
   updateSaffronPatrols(.1);
   const pair=world.filter(q=>q.saffronPatrol===route.key&&!q.dead);
   if(pair.length!==2)return JSON.stringify({count:pair.length});
   let clearance=Infinity,hits=0,turns=0;
   for(let i=0;i<15000&&turns<route.legs.length;i++){
    const leg=pair[0].patrolLeg;
    for(const e of pair){
     const prev=e.pos;
     flySaffronPatrol(e,.05);
     if(sweepFlightSolids(prev,e.pos,.05,{craft:e,radius:14}))hits++;
    }
    if(pair[0].patrolLeg!==leg)turns++;
    clearance=Math.min(clearance,dist(pair[0].pos,pair[1].pos));
   }
   return JSON.stringify({turns,clearance,hits});
  })()`));
  assert.equal(result.turns,4,key);assert.equal(result.hits,0,key);assert.ok(result.clearance>60,key);
 }
});

test('a visit to Greyhaven does not move the Greywether works into the next system',()=>{
 const run=grey();
 assert.equal(run("world.filter(e=>e.greyRig!=null).length"),2);
 run("arrive('Omega-7')");
 assert.ok(run("p.ashwickSky&&!chartedGreyhavenSky()&&!world.some(e=>e.greySkyBody||e.greyRig!=null)"));
});

test('only a matching local sample counts, once, even after duplicate pulls',()=>{
 const run=grey();
 run(`p.cargo.Niobium=4;
 const ore={good:'Niobium',assaySource:'Greywether Drift'};
 clockSample(ore);`);
 assert.ok(run("!p.shiftClock"));
 run(`dockAt(laneRoutePort('Stokes Mining Station'));doAction('clock:take');
 clockSample({good:'Niobium'});clockSample({...ore,good:'Water'});clockSample({...ore,assaySource:'Lampblack Bank'});
 const before=p.credits;doAction('clock:wall')`);
 assert.ok(run("!p.shiftClock.samples.length&&p.credits===before&&!p.shiftClock.choice"));
 run("clockSample(ore);clockSample(ore)");
 assert.ok(run("p.shiftClock.samples.join()==='Greywether Drift'&&clockPending().length===2"));
 run("routeEnd='Cambridge'");
 assert.ok(run("!clockMark()&&!clockLog().includes('clock:1')"));
});

test('the planetary desk pays exactly once and remembers each outcome after Continue',()=>{
 for(const choice of ['crew','wall']){
  const run=grey();
  run(`dockAt(laneRoutePort('Leeds'));doAction('clock:take');
   for(const f of clockFields.slice().reverse())clockSample({assaySource:f.name,good:f.good});
   const before=p.credits;doAction('clock:${choice}');doAction('slot:'+p.slot);
   doAction('clock:crew');doAction('clock:wall');doAction('clock:take')`);
  assert.ok(run(`p.shiftClock.choice==='${choice}'&&p.credits===before+5200&&!clockPending().length&&!clockMark()`));
  assert.match(run("clockNotes()"),choice==='wall'?/forty names/:/thumbprint/);
 }
});
