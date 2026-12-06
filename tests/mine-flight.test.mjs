import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(){
 const {run}=game();
 run(`world=[];mode='flight';p.port=null;flight.pos=[2000,0,0];flight.vel=[0,0,0];
 const mooring=Hardware.mine.find(m=>m.id==='mooring'),wirefin=Hardware.mine.find(m=>m.id==='wirefin');
 const at=()=>add('mine','Laid round',[0,0,0],{mineSpec:mooring,owner:'player',safeUntil:4,vel:[0,0,0],life:10});
 const vessel=(pos,r)=>{const e=makeEnemy(pos,false,0);e.shield=100;e.r=r;e.scale=.015;return e};
 const close=(a,b)=>Math.abs(a-b)<1e-8;`);
 return run;
}

test('an ejected cartridge damps transverse carrier motion and adds speed along the nearest surface',()=>{
 const run=sector();
 for(const speed of [60,80]){
  const read=JSON.parse(run(`JSON.stringify((()=>{const spec=${speed}===60?mooring:wirefin,m={pos:[0,0,0],vel:[3,20,0]},dt=1/66;
   beginRetailMineStep(m,spec,[100,0,0]);advanceMinePosition(m,dt);const accelerated=[...m.vel];
   m.vel=[spec.speed+2,20,0];beginRetailMineStep(m,spec,V.add(m.pos,[100,0,0]));advanceMinePosition(m,dt);return [accelerated,m.pos,m.vel]})())`));
  const dt=1/66,damping=1-4*dt,gain=200*dt,targetSpeed=(3+(3+gain)*4*dt+gain)*damping;
  assert.ok(Math.abs(read[0][0]-targetSpeed)<1e-8&&Math.abs(read[0][1]-20*damping)<1e-8);
  assert.ok(Math.abs(read[2][0]-(speed+2)*damping)<1e-8&&Math.abs(read[2][1]-20*damping)<1e-8);
  assert.ok(Math.abs(read[1][0]-(targetSpeed+read[2][0])*dt)<1e-8);
 }
 assert.ok(run(`const a=at(),b=at();a.vel=[40,10,-5];b.vel=a.vel.slice();
  coastRetailMine(a,mooring,1);guideRetailMine(b,mooring,1);
  close(a.vel[0],40*(1-4/66)**66)&&dist(a.vel,b.vel)<1e-9&&dist(a.pos,b.pos)<1e-9`));
});

test('the 400 m seeker compares surface distance and ignores rocks, loot, phantoms and ordinary waypoints',()=>{
 const run=sector();
 assert.ok(run(`const m=at(),wide=vessel([410,0,0],20),small=vessel([0,395,0],1);
  for(const kind of ['rock','salvage','decoy','mine','waypoint','hole'])add(kind,'Clutter',[0,0,3],{r:2,scale:1});
  const first=nearestMineSurface(retailMineBodies(m,mooring,.02),m,400,1,1);
  close(first.distance,390)&&dist(first.point,[390,0,0])<1e-9`));
 assert.ok(run(`small.dead=true;wide.pos=[420,0,0];const edge=nearestMineSurface(retailMineBodies(m,mooring,.02),m,400,1,1);
  wide.pos[0]+=.001;edge?.distance===400&&!nearestMineSurface(retailMineBodies(m,mooring,.02),m,400,1,1)`));
});

test('solid triangle faces, edges and tips preserve the open lane bore and the physical planetary dock ring',()=>{
 const run=sector();
 assert.ok(run(`const face=[[0,0,0],[8,0,0],[0,8,0]];
  [[[2,3,4],[2,3,0]],[[5,5,3],[4,4,0]],[[9,-1,3],[8,0,0]]].every(([query,expected])=>dist(closestMineTriangle(query,face),expected)<1e-8)`));
 assert.ok(run(`arrive('Kepler');const lane=world.find(e=>e.kind==='lane'),m=at();m.pos=lane.pos.slice();
  const frame=retailMineBodies(m,mooring,1/66).filter(c=>c.entity===lane),rim=nearestMineSurface(frame,m,400,1,1);
  rim.distance>mooring.trigger&&rim.distance<400&&dist(rim.point,lane.pos)>mooring.trigger`));
 assert.ok(run(`arrive('New York');const planet=world.find(e=>e.kind==='planet'&&hasFixedBerth(e));
  const port=berthFrame(planet),body=retailMineBodies({...m,pos:port.mouth},mooring,.02).find(c=>c.entity===planet);
  body.parts.some(part=>part.mesh)&&body.parts.every(part=>part.radius===undefined)`));
});

test('only the owner is protected for four seconds and a moving crossing has the correct flight-step time',()=>{
 const run=sector();
 run(`let event=null;detonateMine=(mine,contact)=>{mine.dead=true;event=contact};`);
 assert.ok(run(`flight.pos=[0,0,0];p.shield=100;const mine=at();simTime=4.03;updateMine(mine,.08);
  mine.dead&&close(event.time,4)&&close(event.fraction,.05/.08)`));
 assert.ok(run(`event=null;flight.pos=[2000,0,0];const other=at(),crossing=vessel([20,0,0],2);
  vesselStepOrigins=new Map([[crossing,[-20,0,0]]]);simTime=.1;other.mineSpec={...mooring,speed:0};
  updateMine(other,.1);other.dead&&close(event.fraction,14/40)&&close(event.time,.035)`));
});

test('a retail mine that reaches the end of its life coasts only during its remaining time and disappears quietly',()=>{
 const run=sector();
 assert.ok(run(`const m=at();m.life=.005;m.vel=[20,0,0];let bursts=0;
  detonateMine=()=>bursts++;simTime=10.1;updateMine(m,.1);
  m.dead&&bursts===0&&close(m.pos[0],20*(1-4/66)*.005)`));
});


test('coasting and seeking retain the 66 Hz controller interval across different display rates',()=>{
 const run=sector();
 for(const target of [false,true]){
  const paths=JSON.parse(run(`JSON.stringify((()=>{const out=[];
   for(const hz of [30,66,144]){
    world=[];const m=at();m.vel=[2,12,-20];if(${target})vessel([50,10,-100],2);
    for(let i=1;i<=hz;i++){simTime=i/hz;guideRetailMine(m,mooring,1/hz)}
    out.push([...m.pos,...m.vel]);
   }return out})())`));
  for(const state of paths)state.forEach((v,i)=>assert.ok(Math.abs(v-paths[1][i])<1e-8));
 }
});

test('a patrol dropper ejects its cartridge at the rack speed while retaining the carrier velocity',()=>{
 const run=sector();
 assert.ok(run(`p.system='Omicron Alpha';p.dawnWorldSurvey=1;
  const scout=buildSiltPilot('scout',0,[800,5,900]);scout.aggressed=true;
  scout.yaw=.43;scout.pitch=-.12;scout.roll=.17;scout.vel=[70,-9,6];scout.mineDelay=0;scout.mineStock=1;
  const axis=V.basis(scout.yaw,scout.pitch,scout.roll)[2];
  flight.pos=V.sub(scout.pos,V.mul(axis,100));layPatrolMine(scout,.1,'wirefin');
  const laid=world.find(e=>e.siltMine);laid?.ownerId===scout.id&&scout.mineStock===0&&
  dist(laid.vel,V.sub(scout.vel,V.mul(axis,20)))<1e-8&&laid.mineSpec.speed===80`));
});
