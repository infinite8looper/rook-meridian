import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the twin stars occupy their native bearings and only the primary has a deadly inner sphere',()=>{
 const {run}=game();
 run(`arrive('Unknown Gamma');const primary=world.find(e=>e.gammaStar==='primary'),companion=world.find(e=>e.gammaStar==='companion');
  const at=(e,delta)=>environmentAt(V.add(e.pos,delta));`);
 assert.equal(run("dist(primary.pos,[0,0,0])+dist(companion.pos,[145000,0,-130000])"),0);
 assert.equal(run("primary.r===1000&&companion.r===2000&&world.filter(e=>e.gammaStar).length===2"),true);
 assert.equal(run("dist(laneRoutePort('hole:Omicron Gamma').pos,[3882,0,19991])"),0);
 assert.equal(run("environmentAt([7154,0,162]).stellarDamage"),10000);
 assert.equal(run("environmentAt([7154.1,0,162]).stellarDamage||0"),0);
 for(const name of ['primary','companion']){
  assert.equal(run(`at(${name},[7999.9,0,0]).labels.some(t=>t.startsWith(${name}.name))`),true);
  assert.equal(run(`at(${name},[8000.1,0,0]).labels.some(t=>t.startsWith(${name}.name))`),false);
 }
 assert.equal(run("at(companion,[2001,0,0]).stellarDamage||0"),0);
 assert.equal(run("world.filter(e=>['traffic','rock','wreck'].includes(e.kind)).every(e=>dist(e.pos,gammaStars.primary.lethalCenter)>7000+e.r)"),true);
});

test('a real orbital approach records both stars and retains the optical observations on reload',()=>{
 const {run}=game();
 run("arrive('Unknown Gamma');Math.random=()=>.99;mountViewer=()=>{}");
 for(const kind of ['primary','companion']){
  run(`var e=world.find(q=>q.gammaStar==='${kind}');flight.pos=V.add(e.pos,[0,0,12000]);flight.vel=[0,0,0];flight.yaw=Math.PI;flight.pitch=flight.roll=flight.throttle=flight.speed=0;flight.direction=V.basis(flight.yaw);
   focusId=e.id;keyFlight('F2',{});for(let frame=0;frame<2400&&flight.auto;frame++)updateFlight(.05);
   var range=dist(e.pos,flight.pos),entry=p.notebook[JSON.stringify(['planet',[p.system,e.name]])];
   var appearance=notebookModel(entry,{sphere:sphereMesh()});`);
  assert.equal(run("!flight.auto&&mode==='flight'&&range>8000&&range<=9350&&!p.port"),true);
  assert.equal(run('entry.gammaStar'),kind);assert.equal(run("appearance.mesh.surfaceAtlas===planetSurfacePath(e,p.system)"),true);
  assert.equal(run("notebookNote(entry)===gammaStars[e.gammaStar].note&&!dockingAllowed(e)"),true);
 }
 run("save();startPilot('free')");
 assert.equal(run("Object.values(p.notebook).filter(row=>row.gammaStar).length"),2);
 assert.equal(run("dist(flight.pos,world.find(e=>e.gammaStar==='companion').pos)"),run('range'));
});

test('a legacy pilot at the old sector centre keeps that visit and upgrades on the next hole crossing',()=>{
 const {run}=game();
 run(`Object.assign(p,{slot:'classic',chapter:13,system:'Unknown Gamma',port:null,mission:null,twinWorldSurvey:true,loc:{pos:[0,0,0]}});
  spawnLocal(true);enterFlight();save();startPilot('classic');`);
 assert.equal(run("!chartedGammaStars()&&!world.some(e=>e.gammaStar)&&!V.len(flight.pos)&&!environmentAt(flight.pos).stellarDamage"),true);
 run(`function cross(to){const door=world.find(e=>e.destination===to);flight.pos=door.pos.slice();focusId=door.id;keyFlight('F3',{});
   for(let i=0;i<1600&&(transit||p.system!==to);i++)updateFlight(.05);if(transit||p.system!==to)throw Error('Crossing failed: '+to)}
  cross('Omicron Gamma');cross('Unknown Gamma');`);
 assert.equal(run("chartedGammaStars()&&world.filter(e=>e.gammaStar).length===2&&!environmentAt(flight.pos).stellarDamage"),true);
 assert.equal(run("['Gammu','Primus'].every(name=>laneRoutePort(name).landingRing)&&frontierArea().radius===50000"),true);
});


test('the companion has the native green halo span and the enlarged Gammu eclipses its centre at the return hole',()=>{
 const {run}=game();
 run(`arrive('Unknown Gamma');
  const star=world.find(e=>e.gammaStar==='companion'),hole=laneRoutePort('hole:Omicron Gamma'),planet=laneRoutePort('Gammu');
  const geometry=[],cards=[],sink={card:(...args)=>cards.push(args),mesh:(...args)=>geometry.push(args)};
  drawGammaStar(sink,'companion',star.pos,star.r);
  const spec=worldMaps.get(cards[0][0]),paint=worldAtlasPainter(spec.identity,spec.kind,false,256,256);paint.row(128);
  const pixel=i=>Array.from(paint.pixels.slice((128*256+i)*4,(128*256+i)*4+4));
  const ring=pixel(158),edge=pixel(255);`);
 assert.equal(run('cards.length===1&&cards[0][2]===120000&&cards[0][6]&&geometry[0][3]===2000'),true);
 assert.equal(run('ring[0]===0&&ring[1]>ring[2]&&ring[2]>150&&ring[3]>30&&edge[3]===0'),true);
 assert.equal(run('segmentGap(hole.pos,star.pos,planet.pos)<planet.r'),true);
});
