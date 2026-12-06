import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function enter(){
 const {run}=game();
 run(`arrive('Omega-41');flight.speed=flight.throttle=0;flight.vel=[0,0,0];p.hull=p.shield=8000;
 const fields=()=>hazardZones.filter(z=>z.rift41Field),current=id=>[...flight.riftMines].find(e=>e.riftSpike===id);
 const flyTo=i=>{flight.pos=fields()[i].pos.slice();populateRiftMineCells();riftMobileRocks(0)};
 const loose=()=>world.filter(e=>e.riftDust&&!e.dead),rocks=()=>world.filter(e=>e.riftFixed&&!e.riftGlobalRock&&!e.dead);
 const reload=()=>{save();startPilot('free')};`);
 return run;
}
test('the source cube indexes place two or four fixed spikes among fragments in the two 8 km spheres',()=>{
 const run=enter();
 for(const [i,[center,key,slots,delta]] of [
  [[7242,0,-14193],'7000/-200/-14200',[6,7],[120,-120,-40]],
  [[-14033,0,-8740],'-14200/-200/-9000',[0,3,6,7],[120,40,-40]]
 ].entries()){
  assert.ok(run(`flyTo(${i});dist(fields()[${i}].pos,rift41Point(${JSON.stringify(center)}))===0&&fields()[${i}].r===8000`));
  const entry=JSON.parse(run(`JSON.stringify(flight.riftCells.get('${key}').flatMap((e,k)=>e.riftSpike?[[k,V.sub(e.pos,rift41Point([${key.split('/').join(',')}])).map(Math.round)]]:[]))`));
  assert.deepEqual(entry.map(row=>row[0]),slots);assert.deepEqual(entry[0][1],delta);
  assert.ok(run('loose().length===10&&loose().every(e=>dist(e.pos,flight.pos)<=150&&e.ore===0)'));
  assert.ok(run(`[...flight.riftCells.values()].every(rows=>!rows.length||rows[0].riftGlobalRock||rows.length===8&&rows.filter(e=>e.riftSpike).length===${slots.length})`));
  assert.ok(run(`rift41Fragments.excluded(fields()[${i}].pos,0)&&environmentAt(flight.pos).labels.includes(fields()[${i}].name+' · minefield')`));
 }
 assert.ok(run("flight.pos=rift41Point([24000,0,22000]);populateRiftMineCells();riftMobileRocks(0);!rocks().length&&!loose().length"));
 assert.ok(run('flyTo(0);flight.riftCells.has("7000/-200/-14200")'));
});
test('an actual spike struck with a gun survives, pulses toward the arriving pilot and resumes a partly elapsed recharge',()=>{
 const run=enter();
 run(`flyTo(0);const mine=flight.riftCells.get('7000/-200/-14200')[6],id=mine.riftSpike;
 const axis=mine.riftAxes[1],start=V.add(mine.pos,V.mul(axis,38)),aim=V.mul(axis,-1),strike=weaponRayContact(start,aim,mine,44);
 resolveProjectileContact({who:'player',weaponKind:'laser',vel:aim,damage:9000},{entity:mine,point:V.add(start,V.mul(aim,strike.distance))});
 const before=rocks().length,frames=[],show=effect3D;
 effect3D=(kind,pos,size)=>{if(kind==='detonation'&&dist(pos,mine.pos)<81)frames.push([simTime,pos.slice()]);return show(kind,pos,size)};
 flight.pos=V.add(mine.pos,[-78,0,0]);updateFlight(.01);
 const firstShield=p.shield,expected=V.add(mine.pos,[-80,0,0]),rockPos=mine.pos.slice();
 for(let i=0;i<6;i++)updateFlight(.1);const wait=mine.nextPulse-simTime,firstTime=frames[0][0];reload();
 flight.throttle=flight.speed=0;flight.vel=[0,0,0];updateFlight(.05);const restored=current(id),remaining=restored.nextPulse-simTime;
 for(let i=0;i<13;i++)updateFlight(.1);const early=frames.length;updateFlight(.05);`);
 assert.ok(run('!!strike&&!mine.dead&&before>0&&firstShield<8000&&firstShield>0'));
 assert.ok(run('dist(expected,frames[0][1])<1e-7&&dist(restored.pos,rockPos)===0&&restored.inside.includes("pilot")'));
 assert.ok(run('Math.abs(wait-1.4)<1e-8&&Math.abs(remaining-1.35)<1e-8&&early===1&&frames.length===2'));
 assert.ok(run('Math.abs(frames[1][0]-firstTime-2)<1e-8&&dist(expected,frames[1][1])<1e-7'));
});
test('another ship triggers the spike, while cargo neither enters its sensor nor relocates its blast centre',()=>{
 const run=enter();
 run(`flyTo(1);const mine=flight.riftCells.get('-14200/-200/-9000')[3],origin=mine.pos.slice();
 flight.pos=rift41Point([32000,0,23000]);const case1=add('salvage','Passing parcel',V.add(origin,[0,60,0]),{good:'Gold',r:3,scale:2});
 const traffic=world.find(e=>e.regionalSlot!=null);traffic.pos=V.add(origin,[0,280,0]);traffic.shield=0;traffic.health=1200;
 updateRift41Minefields(.01);const quiet=!mine.nextPulse;
 traffic.pos=V.add(origin,[0,-70,0]);traffic.vel=[0,0,0];const hp=traffic.health,events=[];
 const deliver=distributeAreaBlast;distributeAreaBlast=(ev,...args)=>{if(ev.shot.source===mine.id)events.push([ev.center.slice(),ev.radius,ev.hull]);return deliver(ev,...args)};
 updateRift41Minefields(.01);const damaged=traffic.health,identity=mine.damageId,receipt=traffic.damageContributors?.some(row=>row[0]===identity);
 traffic.pos=V.add(origin,[0,-220,0]);simTime+=2.1;updateRift41Minefields(.01);`);
 assert.ok(run('dist(flight.pos,origin)>20000&&current(mine.riftSpike)===mine&&quiet&&events.length===1&&dist(events[0][0],origin)===0&&events[0][1]===200&&events[0][2]===2000'));
 assert.ok(run('damaged<hp&&receipt&&mine.lastEntry[1]===-1&&!mine.inside&&!mine.dead'));
});
test('a previous in-flight pilot keeps the old geometry until a clean sector arrival',()=>{
 const {run}=game();
 assert.ok(run(`p=newPilot('free');p.system='Omega-41';p.outerWreckSurveys={'Omega-41':true};p.loc={pos:[550,240,760]};p.port=null;spawnLocal(true);
 const legacy=!flight.riftMines&&!hazardZones.some(z=>z.rift41Field);arrive('Colorado');arrive('Omega-41');
 legacy&&chartedRift41()&&hazardZones.filter(z=>z.rift41Field).length===2`));
});
test('Stellar Grave uses its six fixed fragments, signed cube id, three-axis rotations and its own 50 percent empty roll',()=>{
 const run=enter();
 const rows=JSON.parse(run(`flight.pos=rift41Point([25000,0,10000]);updateEnvironment(0);
 const center=[24600,-200,9800],selected=flight.riftCells.get(center.join('/'));
 JSON.stringify(selected.map(e=>[e.r,...V.sub(e.pos,rift41Point(center)).map(Math.round)]))`));
 assert.deepEqual(rows,[[5,40,40,-120],[30,160,-60,-40],[30,-140,40,-80],[15,-20,120,40],[15,-40,120,-100],[30,80,80,140]]);
 assert.ok(run(`selected.every(e=>e.riftGlobalRock&&e.ore===0)&&dist(selected[2].riftAxes[2],[.9659258263,0,.2588190451])<1e-8`));
 assert.ok(run(`const empty=[23800,-600,9800];flight.riftCells.get(empty.join('/')).length===0&&rift41Cube(empty,.2)&&!rift41Cube(empty,.5)`));
 assert.ok(run("world.some(e=>e.miningDrifter==='Stellar Grave fragments')&&!world.some(e=>e.miningCell)"));
 assert.ok(run(`rift41Cuts.length===11&&rift41Cuts.every(cut=>{
   flight.pos=cut.pos.slice();populateRiftMineCells();
   return world.every(e=>!e.riftGlobalRock||dist(rift41Point(e.riftCubeKey.split('/').map(Number)),cut.pos)>=cut.r);
  })`));
});
