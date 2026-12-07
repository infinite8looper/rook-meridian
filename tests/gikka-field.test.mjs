import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fieldFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('free');p.system='Honshu';p.port=null;spawnLocal();enterFlight();arrive('Sigma-19');prefs.quality='native';
 const at=(pos,yaw=0)=>{Object.assign(flight,{pos:pos.slice(),yaw,pitch:0,roll:0,throttle:0,vel:[0,0,0],speed:0,view:'cockpit'});flight.direction=V.basis(yaw,0,0)};
 const rocks=type=>world.filter(e=>e.gikkaRock&&!e.dead&&e.gikkaType===type);
 const stepField=(dt=0)=>{updateEnvironment(dt);world=world.filter(e=>!e.dead)};
 const put=(pos)=>{at(pos);stepField()};
 const origin=gikkaField.pos,light=veil19Point([0,0,0]),off=nativeWreckCharts['Sigma-19'].offset;`);
 return run;
}
test('the sloping chart footprint uses all three ellipsoid axes, and retains the unexcluded Veil-17 passage',()=>{
 const r=fieldFlight();
 assert.ok(r("chartedGikka()&&hazardZones.includes(gikkaField)"));
 assert.ok(r(`(()=>{const basis=riftRockBasis([0,30,0]);
  return [10000,2000,8000].every((limit,i)=>inGikkaField(V.add(origin,V.mul(basis[i],limit-.01)))&&
   !inGikkaField(V.add(origin,V.mul(basis[i],limit+.01))))})()`));
 r('put(origin)');
 assert.ok(r('rocks(0).length>95&&rocks(0).length<215&&rocks(1).length===30'));
 assert.ok(r(`rocks(0).every(e=>{const local=e.gikkaCube,cube=rift41Cube(local,.5),ctr=V.add(local,off);
  const expected=mountToWorld([120,40,-40],ctr,cube.basis,1);
  return dist(expected,e.pos)<1e-8&&e.riftAxes.every((v,i)=>dist(v,worldWeaponAxis(gikkaCubeSeat[i],cube.basis))<1e-8)})`));
 assert.ok(r('new Set(rocks(0).map(e=>e.model)).size===8&&new Set(rocks(0).map(e=>e.gikkaCube.join())).size===rocks(0).length'));
 r('const mouth=world.find(e=>e.kind==="hole"&&e.destination==="Sigma-17");put(mouth.pos);');
 assert.ok(r('rocks(0).some(e=>dist(e.pos,mouth.pos)<500)&&rocks(1).length===30'));
 assert.equal(r('put(V.add(origin,[0,6000,0]));rocks(0).length+rocks(1).length'),0);
});
test('fitted rays strike both rock sizes, loose targets release no ore, and fixed cubes reconstruct after Continue',()=>{
 const r=fieldFlight();
 r(`put(origin);const fixed=rocks(0)[0],drift=rocks(1)[0],coord=fixed.gikkaCube.join(),remember=fixed.pos.slice();
 const contact=e=>{const axis=V.unit([.21,.09,-1]),path=[V.sub(e.pos,V.mul(axis,e.r*2)),V.add(e.pos,V.mul(axis,e.r*2))];
   const hit=projectileImpact({who:'player'},...path);if(hit?.entity!==e)throw Error('Unexpected contact '+hit?.entity?.name);
   resolveProjectileContact({who:'player',damage:200},hit);return hit.point};
 const first=contact(fixed),second=contact(drift),loot=world.filter(e=>e.kind==='salvage'&&!e.dead).length;
 const snapshot=rocks(0).map(e=>[e.gikkaCube.join(),e.pos.join(),e.model]).sort().join('|');
 save();startPilot('free');stepField();`);
 assert.ok(r('fixed.hp===Infinity&&!fixed.dead&&drift.dead&&loot===0'));
 assert.ok(r('dist(first,fixed.pos)>2&&dist(second,drift.pos)>.6'));
 assert.ok(r('rocks(0).some(e=>e.gikkaCube.join()===coord&&dist(e.pos,remember)===0)'));
 assert.equal(r("rocks(0).map(e=>[e.gikkaCube.join(),e.pos.join(),e.model]).sort().join('|')===snapshot"),true);
});
test('drifter count, placement sphere, two shell ranges, and exterior band use the field recipe at both quality limits',()=>{
 const r=fieldFlight();
 r('put(origin);const eye=chaseCam(0),center=V.add(eye.eye,V.mul(eye.basis[2],210)),d=rocks(1)[0],a=d.pos.slice(),vel=d.vel.slice();');
 assert.ok(r('rocks(1).every(e=>Math.abs(dist(center,e.pos)-300)<1e-8&&e.vel.every(n=>Math.abs(n)<=20)&&e.r>1&&e.r<2.5)'));
 assert.ok(r('stepField(.01);dist(d.pos,V.add(a,V.mul(vel,.01)))<1e-8'));
 r(`const driftPose=e=>JSON.stringify([e.pos,e.vel,e.turnAxis,e.turnRate,e.turn,e.riftAxes]);
 const before=flight.gikkaDrift.map(driftPose);save();startPilot('free');`);
 assert.ok(r('flight.gikkaDrift.every((e,i)=>driftPose(e)===before[i]&&e.ore===0)&&flight.gikkaDrift.length===30'));
 assert.equal(r("prefs.quality=.6;stepField();rocks(1).length"),15);
 r(`const pool=new Map(),settings={regions:gikkaRegions,count:1000,widths:gikkaCardWidths,radius:1168,offset:1668,fillScale:1,fade:.2};
 visitRiftCards(pool,eye,settings,()=>{});const spans=pool.get(gikkaRegions[0]).cards.map(card=>card.width);`);
 assert.ok(r('spans.length===1000&&Math.min(...spans)>=20&&Math.min(...spans)<21&&Math.max(...spans)>59&&Math.max(...spans)<=60'));
 assert.ok(r('gikkaBands[0].sections.length===6&&gikkaBands[0].spokes.length===56&&Math.abs(dist(gikkaBands[0].spokes[0].pos,origin)-8000)<1e-8&&Math.abs(dist(gikkaBands[0].spokes[14].pos,origin)-6000)<1e-8'));
 r("at(V.add(origin,[0,6000,0]));stepField();transit={lane:true};at(origin);stepField();");assert.equal(r('rocks(1).length'),0);
});
test('a legacy airborne visit keeps its existing chart until an ordinary fresh arrival',()=>{
 const r=fieldFlight();r(`put(origin);delete p.gikkaFieldSurvey;save();startPilot('free');`);
 assert.ok(r('!chartedGikka()&&chartedVeil19Clouds()&&!hazardZones.includes(gikkaField)'));
 r("arrive('Honshu');arrive('Sigma-19');put(origin);");
 assert.ok(r('chartedGikka()&&rocks(0).length>0'));
});
