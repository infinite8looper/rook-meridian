import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

function aster(){
 const {run}=game();run("arrive('Kepler');const port=laneRoutePort,at=(x,y,z)=>[10255+x,50+y,3225+z];");
 return run;
}
const json=(run,code)=>JSON.parse(run('JSON.stringify('+code+')'));

test('Aster connects four reciprocal jump openings and both working freight chains at the freeport',()=>{
 const run=aster();
 assert.ok(run("!world.some(e=>e.kind==='planet')&&!frontierPrimary()"));
 assert.equal(run("DisplayNames.text(DisplayNames.text('Kepler · Marta Aster · Aster Chain'))"),'Aster · Marta Yarrow · Aster Chain');
 const locations=[['Ames Research Station',-10429,-2605,90],['Nome Base',-34716,20248,0],
  ['gate:Colorado',-165,37369,14],['gate:Shikoku',-5976,-35617,173],['hole:Colorado',-33388,23553,0],['hole:Galileo',34067,-7611,90]];
 for(const [name,x,z,yaw] of locations)assert.ok(run(`dist(port('${name}').pos,at(${x},0,${z}))===0&&port('${name}').yaw===${yaw}*Math.PI/180`),name);
 const chains=[[[-775,34771],[-2566,27488],[-4357,20205],[-6147,12922],[-7938,5639],[-9729,-1644]],
  [[-6384,-33299],[-7242,-25848],[-8100,-18397],[-8958,-10946],[-9816,-3496]]];
 assert.deepEqual(json(run,'world.filter(e=>e.laneForward).map(e=>e.gridRings.map(id=>getE(id).pos))'),chains.map(chain=>chain.map(([x,z])=>[10255+x,50,3225+z])));
 assert.ok(run(`world.filter(e=>e.laneForward).every(e=>[e,getE(e.mate)].every(start=>{
  flight.pos=start.pos.slice();interact(start);if(!transit)return false;const end=transit.end.slice();
  for(let i=0;i<3000&&transit;i++)updateTransit(.08);return !transit&&dist(flight.pos,end)<1;
 }))`));
 for(const [name] of locations.slice(2)){
  const [kind,system]=name.split(':');
  run(`arrive('${system}');{const from=port('${kind}:Kepler');
   flight.pos=from.kind==='gate'?builtGatePoint(from,builtGateDockMount):holeDockMount(from);
   maneuver('dock',from);while(transit)updateTransit(.12)}`);
  assert.equal(run('p.system'),'Kepler');
  const offset=json(run,`localWeaponAxis(V.sub(flight.pos,port('${name}').pos),V.basis(port('${name}').yaw))`);
  assert.ok(Math.abs(Math.hypot(offset[0],offset[1])-500)<1e-7,name);
  assert.ok(Math.abs(offset[2]+350)<1e-7,name);
  assert.equal(run('flight.speed'),0,name);
 }
});

test('the two debris trails retain their physical frames, broken sections and open non-targetable bores',()=>{
 const run=aster();
 const rows=json(run,`world.filter(e=>e.kind==='brokenRelay').map(e=>{
  const basis=V.basis(e.yaw,e.pitch,e.roll),mesh=navigationFrameMesh(e),down=basis[2];
  const from=(x,y)=>mountToWorld([x,y,-4],e.pos,basis,e.scale);
  const rim=Array.from({length:32},(_,i)=>{const a=(i+.5)*Math.PI/16;return !!weaponRayContact(from(1.87*Math.sin(a),1.87*Math.cos(a)),down,e,8*e.scale)});
  return [e.pos,e.brokenVariant,!e.mate&&!e.destination&&!sensorVisible(e)&&!chartContactVisible(e),
   Math.round(contactTree(mesh).radius*e.scale*1000),!!weaponRayContact(from(0,0),down,e,8*e.scale),rim.join()];
 })`);
 assert.deepEqual(rows.map(r=>r[0]),[[20567,-13839],[17719,-20777],[14870,-27715],[12021,-34653],[24834,31942],[24069,23950],[23305,16489],[22541,9028],[21777,1567]].map(([x,z])=>[10255+x,50,3225+z]));
 assert.deepEqual(rows.map(r=>r[1]),[false,false,false,false,true,true,true,true,true]);
 assert.ok(rows.every(r=>r[2]&&r[3]===102443&&!r[4]&&r[5].includes('true')&&r[5].includes('false')));
 assert.notEqual(rows[0][5],rows[4][5]);
});

test('the three dark-matter clouds enclose their native barren fields with separate fog and radiation shelters',()=>{
 const run=aster();
 const fields=json(run,`liveMining.map(site=>{
  flight.pos=site.pos.slice();updateEnvironment(.01);const current=environmentAt(flight.pos);
  const rocks=world.filter(e=>!e.dead&&(e.miningCell||e.miningDrifter));
  return [site.field,current.sensorRange,current.radiation,current.color,rocks.filter(e=>e.miningDrifter).length,rocks.filter(e=>e.miningCell).length,rocks.every(e=>!e.ore)];
 })`);
 assert.deepEqual(fields.map(r=>r[0]),['Denko Cloud fragments','Matsuo Cloud fragments','Kuryo Cloud fragments']);
 assert.ok(fields.every(r=>Math.abs(r[1]-750)<1e-7&&r[2]===.6&&r[3]==='#1e1e1e'&&r[4]>0&&r[5]>100&&r[6]));
 assert.ok(run(`(()=>{const base=environmentAt(at(-34552,0,19906)),hole=environmentAt(at(-33431,0,23553));
  return !base.density&&base.radiation===.0012&&!hole.density&&hole.radiation>0&&base.sensorRange<800;
 })()`));
 assert.ok(run(`liveMining[0].excluded(at(-36379,0,5584),0)&&liveMining[2].excluded(at(8354,0,22849),0)`));
});

test('wrecks release the fitted freight manifests from physical sockets and preserve partial, full and untouched claims',()=>{
 const run=aster();
 run(`const wrecks=()=>world.filter(e=>e.kind==='wreck'),loose=(id)=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.burialSerial===id);
  const source=[[16937,0,-24593],[8899,-200,-32744],[22719,0,20314]];`);
 assert.ok(run('wrecks().every((e,i)=>dist(e.pos,at(...source[i]))===0)'));
 assert.deepEqual(json(run,'wrecks().map(w=>dawnManifest(w).map(l=>[l.index==null?l.name:U.guns[l.index].registry,l.count]))'),
  [[['Niobium',10],['Niobium',10]],[['Starbeam Turret',6],['Luxury Consumer Goods',8]],
   [['Superconductors',5],['Superconductors',3],['Superconductors',2],['Superconductors',10]]]);
 run(`p.ship=U.ships.findIndex(h=>h.registry==='Humpback');p.cargo={'Water':holdSize()-1};
  const sealed= wrecks().map(w=>wreckContactMesh(w).p.length);
  for(const w of wrecks()){
   const b=V.basis(w.yaw,w.pitch,w.roll),from=mountToWorld([0,0,8],w.pos,b,w.scale),to=mountToWorld([0,0,-8],w.pos,b,w.scale);
   const shot={who:'player',damage:4,vel:V.sub(to,from)},hit=projectileImpact(shot,from,to);
   if(hit?.entity!==w)throw Error('Cannot hit '+w.name);applyProjectileImpact(shot,hit);
  }
  const seats=loose(3).map(e=>e.pos.slice());updateTransportPods(.52);
  const pod=loose(3)[3];flight.pos=V.sub(pod.pos,[0,0,160]);interact(pod);updateSalvageTractor(2);
  const saved=loose(3).map(e=>e.pos.slice());save();startPilot('free');`);
 assert.ok(run(`wrecks().every((w,i)=>w.podPaint?sealed[i]>wreckContactMesh(w).p.length:true)&&
  loose(3).every((pod,i)=>dist(saved[i],pod.pos)<1e-6&&dist(seats[i],pod.pos)>0)&&
  p.cargo.Superconductors===1&&loose(3)[3].name==='Superconductors × 9'`));
 run(`p.cargo.Water=0;for(const id of [1,3])for(const pod of loose(id)){flight.pos=pod.pos.slice();interact(pod);updateSalvageTractor(2)}
  save();startPilot('free');`);
 assert.ok(run(`!loose(1).length&&!loose(3).length&&p.cargo.Niobium===20&&p.cargo.Superconductors===20&&loose(2).length===2
  &&wrecks()[0].salvaged&&!wrecks()[1].salvaged&&wrecks()[2].salvaged`));
});

test('each Aster wreck requires ten original hull damage and preserves an untriggered fuse on reload',()=>{
 for(const [serial,gun,hits] of [[1,'Stunpulse',3],[2,'Stunpulse Turret',3],[3,'Adv. Stunpulse',2]]){
  const run=aster();run(`const serial=${serial},spec=U.guns.find(g=>g.registry===${JSON.stringify(gun)}),w=()=>world.find(e=>e.kind==='wreck'&&e.burialSerial===serial);
   const fire=()=>{const wreck=w(),b=V.basis(wreck.yaw,wreck.pitch,wreck.roll),a=mountToWorld([0,0,8],wreck.pos,b,wreck.scale);
    const axis=V.mul(b[2],-1),to=V.add(a,V.mul(axis,spec.range));
    const shot={who:'player',damage:spec.damage,ttl:1,vel:V.mul(axis,spec.projectileSpeed)};
    const contact=projectileImpact(shot,a,to);if(contact?.entity!==wreck)throw Error('Missed wreck');applyProjectileImpact(shot,contact);
   };fire();save();startPilot('free');`);
  assert.equal(run('graveState(w()).fuseDamage'),run('spec.damage'));
  assert.ok(run('!graveState(w()).open&&!world.some(e=>e.burialSlot!=null)'));
  if(hits===3){run('fire()');assert.ok(run('!graveState(w()).open'))}
  run('fire()');assert.ok(run('graveState(w()).open&&world.some(e=>e.burialSlot!=null)'));
 }
 const run=aster();run(`const w=world.find(e=>e.burialSerial===1),b=V.basis(w.yaw,w.pitch,w.roll);
  const g=U.guns.find(g=>g.beam),a=mountToWorld([0,0,8],w.pos,b,w.scale);
  fireBeam(a,V.mul(b[2],-1),g,'0');`);
 assert.ok(run('graveState(w).open'));
});

test('original fixed wreck fittings stay on their sockets when the fuse ejects the salvageable stores',()=>{
 const run=aster();run(`const fittingCounts=w=>{
  let fixed=0,pods=0;const visitor={cam:{eye:w.pos},mesh:(key)=>{if(key==='train utility turret gun'||key.startsWith('mounted-gun-'))fixed++;
   if(key.startsWith('loose freight pod'))pods++;}};drawWreckFittings(w,visitor,V.basis(w.yaw,w.pitch,w.roll));return [fixed,pods];
 };
 const wrecks=world.filter(e=>e.kind==='wreck');const counts=wrecks.map(fittingCounts);
 for(const w of wrecks)openDawnStores(w,w.pos);const open=wrecks.map(fittingCounts);`);
 assert.deepEqual(json(run,'counts'),[[5,2],[9,0],[5,4]]);
 assert.deepEqual(json(run,'open'),[[5,0],[3,0],[5,0]]);
});

test('the freeport, mining berth and both pickets use their own operational fits and standings',()=>{
 const run=aster();
 for(const [name,faction,marks] of [['Ames Research Station','Zoners',[3,3,3,3,3,3]],['Nome Base','Xenos',[2,3,2,3]]]){
  const rows=json(run,`(()=>{const e=port('${name}');p.rep[e.faction]=70;flight.pos=V.add(e.pos,[0,620,0]);flight.vel=[0,0,0];
   if(!scanShip(e)||!dockingAllowed(e)||asterStationOpponent(e)===flight)throw Error('Friendly station');
   p.rep[e.faction]=-70;
   if(dockingAllowed(e)||asterStationOpponent(e)!==flight)throw Error('Hostile station');
   const fired=new Map();
   for(let i=0;i<defenseGunCount(e);i++){
    const {anchor}=defenseMount(e,i),axis=V.unit(V.sub(anchor,e.pos));
    const victim={pos:V.add(anchor,V.mul(axis,350)),vel:[0,0,0]};
    for(let t=0;t<80;t++)updateDefenseBattery(e,victim,.04);
    for(const b of bolts.filter(b=>b.source===e.id))fired.set(b.mount,[b.damage,Math.round(V.len(b.vel)),b.ttl]);
   }
   return [e.faction,e.scanReport.weapons.map(g=>g.name),Array.from({length:defenseGunCount(e)},(_,i)=>fired.get('t'+i))];
  })()`);
  assert.equal(rows[0],faction);assert.ok(rows[1].every((label,i)=>label.endsWith(marks[i]===2?' II':' III')));
  assert.deepEqual(rows[2],marks.map(m=>[m===2?15.8:26.35,1000,1.2]));
 }
 run(`const guards=world.filter(e=>e.picket);hurt(guards[0],39,0,'energy',false);hurt(guards[1],9999,0,'energy',false);
  const hp=guards[0].health;save();startPilot('free');`);
 assert.ok(run(`world.filter(e=>e.picket).length===1&&world.find(e=>e.picket).health===hp&&guards.every(e=>e.picket===1&&Math.abs(e.maxHealth-657.344)<1e-8&&e.faction==='Xenos')`));
 run(`p.rep.Zoners=70;const free=port('Ames Research Station');
  applyProjectileImpact({who:'player',damage:1,vel:[0,0,1]},{entity:free,point:free.pos});save();startPilot('free');`);
 assert.ok(run("isHostile(port('Ames Research Station'))&&!dockingAllowed(port('Ames Research Station'))"));
 assert.ok(run("arrive('Colorado');arrive('Kepler');!isHostile(port('Ames Research Station'))&&dockingAllowed(port('Ames Research Station'))"));
});

test('legacy flights, ongoing contracts and the old planetary berth keep their chart until eligible',()=>{
 const {run}=game();run(`p.system='Kepler';p.port=null;p.loc={pos:[123,40,24]};spawnLocal(true);
  const old=!chartedOuterWrecks()&&flight.pos.join()==='123,40,24';
  p.mission={source:'board',def:{system:'Kepler',steps:[{kind:'visit',target:'Nome Base'}]},step:0};p.port='Nome Base';spawnLocal(true);
  const contract=!chartedOuterWrecks();p.mission=null;p.port='Kepler I';spawnLocal(true);
  const landed=!chartedOuterWrecks()&&!!laneRoutePort('Kepler I');
  p.port='Ames Research Station';spawnLocal(true);p.port=null;enterFlight();flight.pos=[-11082,24,-3031];save();startPilot('free');`);
 assert.ok(run("old&&contract&&landed&&chartedAster()&&flight.pos.join()==='-11082,24,-3031'&&world.filter(e=>e.burialSerial).length===3&&!laneRoutePort('Kepler I')"));
});

test('Aster clouds drift independently and light the visible gas between the receiver and its target',()=>{
 const run=aster();
 const observations=json(run,`asterClouds.map(({name,center})=>{
  const eye=asterPoint(center),w=environmentAt(eye).shelfWeather,profile=shelfProfiles.get(name);
  const time=6.15-profile.offset,lit=asterCloudWeather(time,1,name),dark=asterCloudWeather(time+.25,1,name);
  const backwards=V.mul(lit.axis,-1),later=asterCloudWeather(time+1,1,name);
  const drifted=V.add(eye,[1,0,0]),quiet={...lit,power:0,puff:0,background:0};
  const quietLater={...quiet,drift:later.drift};
  return [w.key,Array.from({length:64},(_,i)=>shelfVolume(name).values[i*509]).join(),lit.power,dark.power,
   shelfScatter(lit,eye,lit.axis,125),shelfScatter(lit,eye,lit.axis,300),shelfScatter(lit,eye,lit.axis),
   dist(shelfScatter(quiet,eye,backwards),shelfScatter(quietLater,drifted,backwards))];
 })`);
 assert.deepEqual(observations.map(row=>row[0]),['Denko Cloud','Matsuo Cloud','Kuryo Cloud']);
 assert.equal(new Set(observations.map(row=>row[1])).size,3);
 for(const [, ,flash,quiet,near,limit,sky,drift] of observations){
  assert.ok(flash>.32&&quiet===0);
  assert.deepEqual(near,[0,0,0]);assert.deepEqual(limit,sky);assert.ok(drift<1e-10);
 }
 assert.ok(run('!environmentAt(at(-34552,0,19906)).shelfWeather&&!environmentAt(at(-33431,0,23553)).shelfWeather'));
 const rim=json(run,`[440,450,475,500].map(x=>environmentAt(at(-33431+x,0,23553)).shelfWeather?.strength||0)`);
 assert.equal(rim[0],0);assert.equal(rim[1],0);assert.ok(rim[2]>0&&rim[3]>rim[2]);
 assert.ok(run(`(()=>{const fog=environmentAt(asterPoint(asterClouds[0].center)),grains=[];
  drawPassageIce({fog,glow:(pos,color)=>grains.push(color)},{eye:[0,0,0]},0);
  return grains.length>0&&grains.length<=50&&grains.every(([r,g,b])=>r<g&&g<b);
 })()`));
});

test('Aster’s exterior banks follow the three original field sizes and stay attached to the chart through camera roll',()=>{
 const run=aster();
 const rows=json(run,`hazardZones.filter(z=>z.banks).map(z=>{
  const b=z.banks,profile=asterClouds.find(c=>c.name===z.name),repeat=asterCloudBanks(profile,z);
  return [b.length,profile.bitRadius,b.every(k=>k.radius>=profile.bitRadius*.8&&k.radius<=profile.bitRadius*1.2),
   new Set(b.map(k=>k.variant)).size,JSON.stringify(b)===JSON.stringify(repeat),b.some(k=>k.drift>0)];
 })`);
 assert.deepEqual(rows.map(row=>row[1]),[8000,12000,7000]);
 assert.ok(rows.every(([count,,sizes,kinds,stable,moving])=>count>=9&&count<=15&&sizes&&kinds>=2&&stable&&moving));
 const pictures=json(run,`[0,.75].map(roll=>{
  const cards=[],camera={eye:[0,0,-90000],basis:V.basis(0,0,roll)};
  drawAsterCloudBanks({fog:{density:0},card:(...args)=>cards.push(args)},camera,20);
  return cards;
 })`);
 assert.ok(pictures[0].length>=20);
 for(const [i,a] of pictures[0].entries()){
  const b=pictures[1][i];assert.deepEqual(a.slice(0,3),b.slice(0,3));
  if(a[0].endsWith('core.webp'))assert.equal(a[3],b[3]);
  else assert.ok(Math.abs(Math.cos(a[3]-b[3])-Math.cos(.75))<1e-9);
  assert.ok(a[5]>0&&a[5]<=1);
 }
 const pole=json(run,`[-.00001,.00001].map(offset=>{
  const orientations=[],camera={eye:[0,-90000,0],basis:V.basis(0,Math.PI/2+offset,0)};
  drawAsterCloudBanks({fog:{density:0},card:(path,pos,width,angle)=>orientations.push(angle)},camera,20);
  return orientations;
 })`);
 assert.ok(pole[0].length>0&&pole[0].every((a,i)=>Math.cos(a-pole[1][i])>.999));
});
