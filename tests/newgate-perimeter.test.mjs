import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();run("arrive('Manchester');const custody=laneRoutePort('BPA Newgate'),out=V.add(newgatePass.pos,V.mul(newgateAxis,720)),axis=riftRockBasis([0,-30,0]),side=axis[0];");
 return run;
}
test('the prison perimeter and the connected square passage follow the native sphere and yaw',()=>{
 const run=setup();assert.ok(run(`const passEdge=n=>V.add(newgatePass.pos,V.mul(side,n));
 newgateField.contains(passEdge(501))&&!newgateField.contains(passEdge(499))&&
 !newgateField.contains(V.add(newgatePocket.pos,[-1499,0,0]))&&newgateField.contains(V.add(newgatePocket.pos,[-1501,0,0]))&&
 !newgateField.contains(V.add(newgateField.pos,[4001,0,0]))&&newgateField.contains(V.add(newgateField.pos,[3999,0,0]))&&
 Array.from({length:51},(_,i)=>V.mix(newgatePocket.pos,newgateOuter,i/50)).every(q=>!newgateField.contains(q))&&
 environmentAt(passEdge(501)).labels.includes('Golden Harbor perimeter · minefield')&&!environmentAt(newgatePass.pos).labels.includes('Golden Harbor perimeter · minefield')`));
});
test('each occupied 275m cube installs its six oriented, full-sized spikes and opposite medium fittings stay distinct',()=>{
 const run=setup();assert.ok(run(`flight.pos=out;populateRiftMineCells([flight]);const cells=[...flight.riftCells.values()];
 cells.length>20&&cells.every(row=>row.length===6&&newgateField.contains(row[0].riftCubeCenter)&&row.every(e=>e.r===60.21&&e.ore===0&&e.hp===Infinity&&e.mineField===newgateField))&&
 cells.every(row=>row.every((e,i)=>Math.abs(dist(e.pos,e.riftCubeCenter)-137.5*V.len(newgateField.stones[i].offset))<1e-7))&&
 Object.values(newgateBerths).length===4&&['A','B','C','D'].every((id,i)=>{
 const b=newgateBerth(custody,{mooring:['small','medium','medium','large'][i],harborBay:i===2?1:0});
 return b.newgateSlot===id&&Math.abs(b.mouth[1]-newgateBerths[id][1])<1e-7&&dist(b.exit,custody.pos)<1000;
 })`));
});
test('streamed cases return with their exact identities after saving between two streaming updates',()=>{
 const run=setup();assert.ok(run(`const bucket=out.map(n=>Math.floor(n/100)*100);
 flight.pos=bucket.map(n=>n+1);populateRiftMineCells([flight]);
 const ids=()=>[...flight.riftMines].map(e=>e.riftSpike).sort().join('/');
 const first=ids();flight.pos=bucket.map(n=>n+99);populateRiftMineCells([flight]);
 save();startPilot('free');first.length>100&&first===ids()`));
});
test('the six-point case survives gunfire, detects the fitted hull at 150m and retains the two-second charge on Continue',()=>{
 const run=setup();assert.ok(run(`flight.pos=out;populateRiftMineCells([flight]);const spike=[...flight.riftMines].sort((a,b)=>dist(a.pos,out)-dist(b.pos,out))[0],
 axisY=spike.riftAxes[1],id=spike.riftSpike;const start=V.add(spike.pos,V.mul(axisY,74)),aim=V.mul(axisY,-1),
 hit=weaponRayContact(start,aim,spike,85);resolveProjectileContact({who:'player',weaponKind:'laser',vel:aim,damage:9000},{entity:spike,point:V.add(start,V.mul(aim,hit.distance))});
 const detonations=[],deliver=distributeAreaBlast;
 distributeAreaBlast=(ev,...args)=>{if(ev.shot.source===spike.id)detonations.push([ev.center,ev.radius,ev.hull]);return deliver(ev,...args)};
 flight.vel=[0,0,0];flight.speed=flight.throttle=0;flight.pos=V.add(spike.pos,V.mul(V.unit(V.sub(out,spike.pos)),148));p.hull=p.shield=100000;
 const before=p.shield;updateRift41Minefields(0);simTime+=.7;save();startPilot('free');populateRiftMineCells([flight]);const restored=[...flight.riftMines].find(e=>e.riftSpike===id);
 hit.distance<15&&!spike.dead&&detonations.length===1&&detonations[0][1]===200&&detonations[0][2]===40000&&dist(detonations[0][0],spike.pos)<1e-7&&
 before>p.shield&&restored.inside.includes('pilot')&&Math.abs(restored.nextPulse-simTime-1.3)<1e-6&&riftMineTriggerRadius(restored)===150`));
});
test('a queued visitor retains their moving approach, while the old chart survives a Continue until system entry',()=>{
 const run=setup();assert.ok(run(`flight.pos=out;flight.auto=custody.id;flight.autoMode='dock';flight.vel=[20,0,116];save();startPilot('free');
 getE(flight.auto)?.name===custody.name&&flight.vel.join()==='20,0,116'&&flight.autoMode==='dock'&&
 newgateCourse(out,berthFrame(custody).exit)===newgateInner`));
 assert.ok(run(`mountViewer=()=>{};delete p.newgateFieldSurvey;p.port='BPA Newgate';p.loc=null;localStorage.setItem(slotKey('free'),JSON.stringify(p));startPilot('free');
 const kept=p.port==='BPA Newgate'&&!laneRoutePort(p.port).newgatePrison&&!hazardZones.some(z=>z.newgate);
 arrive('Leeds');arrive('Manchester');kept&&chartedNewgate()&&laneRoutePort('BPA Newgate').newgatePrison`));
});
test('four physical hatch quadrants open over ten thirds of a second and clear the visitor centreline',()=>{
 const run=setup();const out=run(`const berth=newgateBerth(custody,{mooring:'small'}),d=V.mul(berth.axis,-1),origin=V.add(V.add(berth.mouth,V.mul(berth.axis,125)),V.mul(berth.basis[0],2));
 const contacts=()=>{const hits=[];visitNewgateHatch(custody,(key,build,pos,k,b)=>{if(key==='custody hatch quadrant'){const hit=orientedMeshContact(build(),pos,b,k,origin,d,127);if(hit)hits.push(hit.distance)}});return hits};
 const closed=contacts();reserveShutters(custody,8,'B');const mediumQuiet=shutterOpening(custody)===0;
 reserveShutters(custody,8,'A');worldClock+=5/3;const half=shutterOpening(custody);worldClock+=5/3;const open=contacts();
 [closed.length,mediumQuiet,half,open.length]`);
 assert.ok(out[0]>0);assert.equal(out[1],true);assert.ok(Math.abs(out[2]-.5)<1e-8);assert.equal(out[3],0);
});
test('the original field cue spans the prison clearing and releases at the 4 km zone edge and at the concourse',()=>{
 const run=setup();assert.ok(run(`let mix;AudioDeck.tick=(dt,v)=>{mix=v};const scoreAt=pos=>{flight.pos=pos;tickSoundtrack(.1);return mix.newgateMusic};
 const near=scoreAt(newgatePocket.pos),far=scoreAt(V.add(newgateField.pos,[4000,0,0]));
 mountViewer=()=>{};p.port='BPA Newgate';stationPage('concourse');const room=scoreAt(newgatePocket.pos);near&&!far&&!room`));
});
