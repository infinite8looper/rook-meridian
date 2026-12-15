import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';
import {flyEclipse} from '../scripts/play/eclipse-class.mjs';

function campus(){
 const {run}=game();
 run(`Math.random=seeded("Reach launch");mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};arrive('Cambridge');`);
 return s=>run(s,180000);
}

test('the old 44 km world alone stays safe for a pilot already at Daybell on Continue',()=>{
 const run=campus();
 run(`delete p.scholarSky;p.port=null;p.loc={pos:daybell.pos.slice()};spawnLocal(true);`);
 assert.ok(run("!chartedScholarSky()&&!frontierPrimary()&&!laneRoutePort('Chalk')&&!environmentAt(flight.pos).stellarDamage"));
 run("p.port='Cambridge';spawnLocal(true)");
 assert.ok(run('chartedScholarSky()&&frontierPrimary()===daybell&&laneRoutePort("Chalk")'));
 run("spawnLocal(true)");
 assert.equal(run('hazardZones.filter(z=>z.star).length'),4);
});

test('the outer warnings precede heat loss and every lane and port clears the four atmospheres',()=>{
 const run=campus();
 const reports=JSON.parse(run(`JSON.stringify(hazardZones.filter(z=>z.star).map(z=>{
  const e=laneRoutePort(z.name),sample=d=>environmentAt(V.add(z.pos,[0,d,0]));
  const outer=sample(z.r+1),inner=sample(z.r-1),hot=sample(z.star.lethalRadius-50);
  const rings=world.filter(q=>q.kind==='lane'&&q.gridIndex!=null);
  const clear=rings.every(q=>segmentGap(q.pos,getE(q.mate)?.pos||q.pos,z.pos)>z.r);
  const ports=scholarsReachPorts.every(([name])=>dist(laneRoutePort(name).pos,z.pos)>z.r||name==='Cambridge');
  return [e.name,!outer.labels.includes(z.name+' · '+z.kind),!!environmentalCall(inner.labels.join(' / ')),!inner.stellarDamage,
   hot.stellarDamage>0,!!hot.planetaryHeat===!e.daybell,clear,ports,e.avoidRadius>=z.r];
 }))`));
 assert.equal(reports.length,4);
 for(const [name,...flags] of reports)assert.ok(flags.every(Boolean),name+' '+flags.join());
 run(`const start=p.hull;flight.pos=V.add(chalkMoon.pos,[0,3500,0]);updateEnvironment(.05)`);
 assert.ok(run('p.hull<start&&p.hull>0&&environment.planetaryHeat'));
});

test('the star and moons have separate surface maps, live models and field notes',()=>{
 const run=campus();
 run(`const calls=[],r={gl:true,mesh:(key,build,pos,scale,basis,mode,color,texture)=>calls.push({key,pos,scale,mode,texture})};
 for(const body of scholarSky){
  const e=laneRoutePort(body.name);
  drawContact(e,r,{eye:chalkFix},12);
  observeContact(e,'Visual identification');
 }
 const entries=Object.values(p.notebook).filter(e=>e.scholarBody);
 const paths=scholarSky.map(b=>planetSurfacePath(laneRoutePort(b.name),p.system));`);
 assert.ok(run('new Set(paths).size===3&&daybellMesh().surfaceAtlas===paths[0]'));
 assert.ok(run('calls.length===3&&calls[0].mode===28&&calls.slice(1).every((c,i)=>c.mode===1&&c.texture===paths[i+1])'));
 assert.ok(run('entries.length===3&&entries.every(e=>notebookNote(e).includes(scholarSky.find(b=>b.name===e.name).note))'));
 assert.ok(run('notebookModel(entries.find(e=>e.daybell),r).mesh.surfaceAtlas===paths[0]'));
});

test('the scope switches crescent sides, hides behind the rim and holds the correct full shadow',()=>{
 const run=campus();
 run(`p.chalkClass={frames:[]};placeChalkMark();missionTarget();
 const sides=[-1,0,1].map(i=>chalkReading(V.add(chalkFix,V.mul(chalkBaseline,4300*i))));
 const strokes=[],marks=[],g={save(){},restore(){},fill(){},stroke(){},beginPath(){},clip(){},moveTo(){},lineTo(){},
  fillRect(){},arc(...args){strokes.push(args)},createRadialGradient(){return {addColorStop(){}}}};
 projectedText=()=>{};
 drawChalkFinder(844,390,g,()=>false,marks);`);
 assert.equal(run("marks.length+strokes.length"),0);
 run("flight.pos=chalkFix.slice();drawChalkFinder(844,390,g,()=>true,marks)");
 assert.ok(run("sides[0].x>0&&sides[1].phase==='Total'&&sides[2].x<0&&strokes[2][2]>strokes[1][2]&&marks.length===1"));
 run("flight.pos=target().pos.slice();flight.vel=[30,0,0];scanTarget()");
 assert.equal(run('p.chalkClass.frames.length'),0);
 run("p.mission={source:'story'};flight.vel=[0,0,0];scanTarget()");
 assert.ok(run('!chalkTarget()&&!chalkDesk()&&p.chalkClass.frames.length===0'));
});

test('the eclipse dims the warm key on flight geometry without extinguishing ambient light',()=>{
 const run=campus();
 run(`const lightAt=(distance,linear)=>scholarLighting.sample(V.add(chalkFix,V.mul(chalkBaseline,distance)),linear);
 const flux=d=>lightAt(d,true).rays[0].rgb[0];
 const levels=[0,800,1600,4300,12000,22000].map(flux);`);
 assert.ok(run("levels[0]===0&&levels.at(-1)===1&&levels.slice(1).every((v,i)=>v>levels[i])"));
 assert.ok(run("Math.abs(flux(-4300)-flux(4300))<1e-8&&flux(4300)>.4&&flux(4300)<.42"));
 assert.ok(run("daybellFraction(0,.5)===.75&&daybellFraction(0,1)===0&&daybellFraction(2,1)===1"));
 assert.ok(run("lightAt(0,true).ambient.every(v=>v>0)&&Math.abs(lightAt(1600,false).rays[0].rgb[0]**2-flux(1600))<1e-8"));
});

test('a proximity course to each new body stops outside the actual heat envelope and logs the object',()=>{
 const run=campus();
 for(const name of ['Daybell','Chalk','Inkpot']){
  const result=JSON.parse(run(`(()=>{
   const body=laneRoutePort('${name}'),axis=V.unit(V.mul(body.pos,-1));
   flight.pos=V.add(navigationPoint(body),V.mul(axis,3800));
   flight.vel=[0,0,0];flight.throttle=0;flight.speed=0;focusId=body.id;keyFlight('F2',{});
   const engaged=flight.auto===body.id;
   let near=Infinity;
   for(let i=0;i<1300&&flight.auto!=null&&mode==='flight';i++){
    gameClock+=.05;updateFlight(.05);near=Math.min(near,dist(body.pos,flight.pos)-body.avoidRadius);
   }
   return JSON.stringify({engaged,arrived:flight.auto==null,near,hull:p.hull,
    logged:Object.values(p.notebook).some(e=>e.scholarBody&&e.name===body.name)});
  })()`));
  assert.ok(result.engaged&&result.arrived&&result.logged&&result.hull===100&&result.near>0,name+' '+JSON.stringify(result));
 }
});

test('all three negatives survive the crossing, landing, lesson and Continue',()=>{
 assert.ok(flyEclipse(null,20)>60);
});
