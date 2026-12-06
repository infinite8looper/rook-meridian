import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('the Lens Reach route carries all sixteen original rings through both transfers',()=>{
 const {run}=game();
 run(`arrive('Galileo');
 const routes=nativeWreckCharts.Galileo.lanes;
 const counts=routes.map(r=>world.filter(e=>e.kind==='lane'&&e.laneRoute===r.from+' → '+r.to).length);
 const fixes=routes.every(r=>r.rings.every(([x,z])=>world.some(e=>e.kind==='lane'&&dist(e.pos,nativeWreckPoint('Galileo',[x,0,z]))<1e-7)));
 const gates=world.filter(e=>e.kind==='gate'||e.kind==='hole'),junctions=world.filter(e=>e.laneJunction);
 `);
 assert.deepEqual(JSON.parse(run('JSON.stringify(counts)')),[5,6,5]);
 assert.ok(run('fixes&&gates.length===5&&junctions.length===2'));
 assert.ok(run("dist(laneRoutePort('Leiden Base').pos,[-174,50,620])<1e-8&&!world.some(e=>e.name==='Galileo I')"));
});

test('Lens Reach wrecks open at the original fuse and the medical bays keep separate claim tickets after reload',()=>{
 const {run}=game();
 run(`arrive('Galileo');const hulls=()=>world.filter(e=>e.outerWreck&&e.kind==='wreck');
 const [fighter,transport]=hulls(),lots=dawnManifest(fighter);
 const registries=lots.map(l=>l.index!=null?U.guns[l.index].registry:l.name);
 function hit(e,damage){resolveProjectileContact({who:'player',damage,weaponKind:'laser'},{entity:e,point:e.pos})}
 hit(fighter,.7);const shut=!graveState(fighter).open;
 hit(fighter,.8);hit(transport,1.5);
 const released=id=>world.filter(e=>!e.dead&&e.outerWreck&&e.burialSerial===id&&e.kind==='salvage');
 const pods=released(2),fitted=transport.fixedTurrets;
 p.cargo={};collectDawnStore(pods[1]);const hold=p.cargo.Pharmaceuticals;
 save();startPilot('free');const left=released(2);
 `);
 assert.ok(run("Models.names[fighter.model]==='Legionnaire'&&Models.names[transport.model]==='Two-pod Transport'&&fitted===5"));
 assert.deepEqual(JSON.parse(run('JSON.stringify(registries)')),['Vassago','Badariel Turret','Artifacts']);
 assert.deepEqual(JSON.parse(run('JSON.stringify(lots.map(l=>l.count))')),[2,1,20]);
 assert.ok(run("shut&&pods.length===2&&hold===10&&left.length===1&&left[0].trainBay===0&&left[0].good==='Pharmaceuticals'&&p.cargo.Pharmaceuticals===10"));
});

test('an old Lens Reach pilot can finish a contract or launch from the retired world before switching charts',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.system='Galileo';p.port='Galileo I';spawnLocal(true);
 const stillDocked=world.some(e=>e.name===p.port)&&!chartedOuterWrecks();
 p.port=null;p.loc={pos:[330,0,550]};spawnLocal(true);const sameFlight=!chartedOuterWrecks();
 p.loc=null;p.mission={source:'job'};placeOuterWrecks(false,null);const sameJob=!chartedOuterWrecks();
 p.mission=null;arrive('Galileo');const surveyed=chartedOuterWrecks();`);
 assert.ok(run('stillDocked&&sameFlight&&sameJob&&surveyed'));
});
