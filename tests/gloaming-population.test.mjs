import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(){
 const run=game().run;
 run(`p=newPilot('free');p.system='Sigma-19';p.port=null;spawnLocal();enterFlight();
 Math.random=seeded('five chart comparison');
 const gate=world.find(e=>e.kind==='hole'&&e.destination==='Omicron Beta');
 finishPortalTransit({e:gate,axis:[1,0,0]});
 const snapshot=()=>world.filter(e=>e.shelfRole&&!e.dead).map(e=>[e.shelfSlot,e.shelfRole,e.shelfArea,e.shelfLeg,
 e.shelfReverse,e.raidGroup,e.pos,e.vel,e.health,e.shield,e.cruise,e.cargo]);
 const namesAt=pos=>regionalPopulationRequests(shelfPopulationZones,pos).map(r=>r.zone.area?.id);`);
 return run;
}

test('Hollow Dusk selects the southern approach and routes, drops the outer nebula, and honors Elysium’s zero-density boundary',()=>{
 const r=crossing();
 assert.equal(r('shelfPopulationZones.length'),17);
 assert.equal(r('shelfPopulationZones.filter(q=>q.axis).length'),11);
 assert.ok(r(`['south','mining','south trade','Castaway patrol','mining patrol'].every(id=>namesAt(shelfAreas[2].center).includes(id))&&
 !namesAt(shelfAreas[2].center).includes('shelf')`));
 assert.ok(r(`namesAt([-10599,0,4760+2109]).length===0&&namesAt([-10599,0,4760+2111]).includes('shelf')`));
});

test('an independent pilot resumes multiple formations, exact arrival clock, damage and cargo while signed missions retain their own population',()=>{
 const r=crossing();
 r(`const pilots=world.filter(e=>e.shelfRole&&!e.dead),onPath=pilots.find(e=>e.shelfReverse!=null);
 const registered=new Set(pilots.map(e=>e.raidGroup)).size;
 const dir=V.unit(onPath.vel),segment=shelfAreaById.get(onPath.shelfArea).segments[onPath.shelfLeg];
 const axial=V.dot(dir,V.unit(V.sub(segment[onPath.shelfReverse?0:1],onPath.pos)));
 updateShelfTraffic(.63);onPath.health-=13;const saved=JSON.stringify(snapshot());save();startPilot('free');`);
 assert.ok(r('registered>=2&&axial>.999&&onPath.cruise'));
 assert.equal(r('JSON.stringify(snapshot())'),r('saved'));
 assert.ok(r('Math.abs(p.shelfTraffic.heartbeat-2.37)<1e-8'));
 r(`const before=p.shelfTraffic.next;p.mission={source:'job'};populateShelfArrival(flight.pos);updateShelfTraffic(3)`);
 assert.ok(r('p.shelfTraffic.next===before&&Math.abs(p.shelfTraffic.heartbeat-2.37)<1e-8'));
});

test('single source weights fill the patrol draw, fail over across families, and the first successful heartbeat stops subsequent spawns',()=>{
 const r=crossing();
 r(`const south=shelfPopulationZones.find(q=>q.area?.id==='south'),state={};let attempts=[];
 Math.random=()=>.5;const only={...south,encounters:[['patrol',.29]]};
 const one=drawRegionalPopulation({zone:only},state,1,(_,row)=>{attempts.push(row[0]);return 4});
 Math.random=()=>0;const retry=drawRegionalPopulation({zone:south},state,1,(_,row)=>{attempts.push(row[0]);return row[0]==='trader'?1:0});
 state.heartbeat=3;world=world.filter(e=>!isFlightVessel(e));flight.pos=shelfAreas[2].center.slice();
 let draws=0;const draw=()=>{draws++;return 2};
 updateRegionalPopulation(shelfPopulationZones,state,'heartbeat',2.99,draw);
 const early=draws;updateRegionalPopulation(shelfPopulationZones,state,'heartbeat',.01,draw);`);
 assert.equal(r('JSON.stringify(attempts)'),'["patrol","guard","miner","trader"]');
 assert.ok(r('one===4&&retry===1&&early===0&&draws===1&&state.heartbeat===3'));
});

test('path traffic enters in either direction outside the arrival or steady-flight exclusion and flies toward its selected endpoint',()=>{
 const r=crossing();
 r(`const z=shelfPopulationZones.find(q=>q.area?.id==='mining patrol'&&q.leg===1),s=p.shelfTraffic;
 flight.pos=z.center.slice();world=world.filter(e=>!isFlightVessel(e));
 const result=[];
 for(const coin of [.1,.9]){
  Math.random=()=>coin;const first=s.next,count=drawShelfPopulation({zone:z,pos:z.center},s);
  const ship=world.find(e=>e.shelfSlot===first),d=dist(ship.pos,z.center),speed=V.len(ship.vel);
  const before=ship.pos.slice();sailShelfPilot(ship,.04);
  result.push([count,d,speed,ship.shelfReverse,dist(before,ship.pos)]);
  world=world.filter(e=>!isFlightVessel(e));
 }
 Math.random=()=>.1;const first=s.next;drawShelfPopulation({zone:z,pos:z.center,arrival:true},s);
 const initialDistance=dist(world.find(e=>e.shelfSlot===first).pos,z.center);`);
 assert.ok(r('result.every(([count,d,speed,,travel])=>count>=3&&Math.abs(d-2600)<1e-6&&Math.abs(speed-565)<1e-7&&travel>1)&&result[0][3]!==result[1][3]'));
 assert.ok(r('Math.abs(initialDistance-400)<1e-6'));
});

test('a legacy pilot keeps its old independent zone timers on Continue and adopts the shared scheduler on a new departure',()=>{
 const r=crossing();
 r(`delete p.shelfTraffic.heartbeat;p.shelfTraffic.wait={'south':5.5};
 save();startPilot('free');const before=JSON.stringify(snapshot());flight.pos=shelfAreas[2].center.slice();updateShelfTraffic(.5);
 const unchanged=p.shelfTraffic.heartbeat==null&&p.shelfTraffic.wait.south===5&&JSON.stringify(snapshot())===before;
 p.port='Ruiz Base';spawnLocal(true);finishLaunch();`);
 assert.ok(r('unchanged&&p.shelfTraffic.heartbeat===3&&p.port===null'));
});
