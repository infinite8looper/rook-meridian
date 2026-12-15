import assert from 'node:assert/strict';
import test from 'node:test';
import { game } from '../scripts/play/seed-chapter.mjs';

function verdantFlight() {
  const {run}=game();
  run("arrive('Tau-23');const routes=activePatrolRoutes(),crews=()=>world.filter(e=>e.saffronPatrol&&!e.cedarHaul&&!e.dead)");
  return run;
}

test('escorts coast out of cruise, hold their slots and face forward as the patrol stops',()=>{
 const run=verdantFlight();
 for(const hz of [20,60,120]){
  const result=run(`(()=>{
   const route=routes[1],dt=1/${hz},offset=saffronWingOffset(1,route);
   const lead={id:31,saffronPatrol:route.key,patrolGroup:321,patrolPlace:0,pos:[0,0,0],vel:[0,0,565],yaw:0,pitch:0,roll:0};
   const wing={...lead,id:32,patrolPlace:1,pos:offset.slice(),cruise:true,vel:lead.vel.slice()};
   world=[lead,wing];
   let maxBrake=0,maxError=0;
   for(let i=0;i<10*${hz};i++){
    const prev=wing.vel;
    lead.vel=V.mul(lead.vel,Math.exp(-dt*2.4));
    lead.pos=V.add(lead.pos,V.mul(lead.vel,dt));
    flySaffronPatrol(wing,dt);
    maxBrake=Math.max(maxBrake,dist(prev,wing.vel)/dt);
    maxError=Math.max(maxError,dist(wing.pos,V.add(lead.pos,offset)));
   }
   return {maxBrake,maxError,error:dist(wing.pos,V.add(lead.pos,offset)),yaw:wing.yaw,cruise:wing.cruise};
  })()`);
  assert.ok(result.maxBrake<2150&&result.maxError<100,JSON.stringify(result));
  assert.ok(!result.cruise&&result.error<.01&&Math.abs(result.yaw)<.01,JSON.stringify(result));
 }
});

test('patrol leaders distinguish a tracking escort from a real crossing or a detached ship',()=>{
 const run=verdantFlight();
 run(`const guide={id:31,pos:[0,0,0],vel:[0,0,100],r:6,saffronPatrol:routes[0].key,patrolGroup:321};
 const escort={...guide,id:32,pos:[45,0,0],slotLeader:31,slotTime:simTime};
 const conflict=()=>trafficConflict(escort,guide,[1,0,0],100,600);`);
 assert.equal(run('conflict()'),null);
 assert.ok(run('escort.vel=[-100,0,100];conflict()'));
 assert.ok(run('escort.vel=[0,0,0];escort.slotTime-=1;conflict()'));
 assert.ok(run('escort.slotTime=simTime;escort.patrolGroup++;conflict()'));
});

test('Drift-23 chart joins seventeen flat-ended cylinders on four patrol paths',()=>{
  const run=verdantFlight();
  assert.equal(run("routes.map(r=>r.key+':'+r.order.join(',')).join(' ')"),
    'bw08/bounty1:1,2,3,4,5,6 bw08/outcasts3:1,2 bw08/outcasts4:1,2,3,4,-1 bw08/outcasts5:1,2,3,4,5,-2,-1');
  assert.equal(run('routes.reduce((sum,r)=>sum+r.zones.length,0)'),17);
  assert.ok(run(`routes.every(r=>r.legs.every((line,i)=>{
    const [x,z,,length]=r.zones[Math.abs(r.order[i])-1],center=[x,0,z],axis=V.unit(V.sub(line[1],line[0]));
    return dist(center,V.mix(...line,.5))<.001&&Math.abs(dist(...line)-length)<.001
      &&insideSaffronLeg(line,V.add(center,[0,749,0]))&&!insideSaffronLeg(line,V.add(center,[0,751,0]))
      &&!insideSaffronLeg(line,V.sub(line[0],axis))&&(!i||dist(r.legs[i-1][1],line[0])<128);
  }))`));
  assert.ok(run("routes.filter(r=>r.closed).every(r=>dist(r.legs[0][0],r.legs.at(-1)[1])<55)"));
  assert.ok(run(`dist(routes[1].legs[0][0],laneRoutePort('Cali Base').pos)<2200
    &&dist(routes[1].legs.at(-1)[1],laneRoutePort('Java Station').pos)<2200`));
});

for(const [routeIndex,leg,expectedHull,crewCount,mounts] of [
  [0,0,'Barracuda',2,'Winchester Mk II/Winchester Mk II/Winchester Mk II/Winchester Mk II/Winchester Mk II/Winchester Mk I/Gunslinger Mk I Turret'],
  [1,1,'Stiletto',3,'Dragoon Type 3/Dragoon Type 3/Dragoon Type 3/Dragoon Type 2/Dragoon Type 2/Dragoon Type 1 Turret'],
  [2,2,'Stiletto',3,null],[3,4,'Stiletto',3,null]
]) {
  test(`Drift-23 ${['eastern hunters','Java approach','construction beat','mining beat'][routeIndex]} arrive through the flight encounter timer`,()=>{
    const run=verdantFlight();
    run(`const r=routes[${routeIndex}],line=r.legs[${leg}],timer=r.key+'/'+Math.abs(r.order[${leg}]);
      flight.pos=V.mix(...line,.5);Math.random=()=>.1;updateSaffronPatrols(89.99);`);
    assert.equal(run('crews().length'),0);
    run(`updateFlight(.02);const group=crews(),lead=group[0],basis=V.basis(lead.yaw);
      const hulls=group.map(e=>U.ships[e.hullIndex].registry);
      const roster=group.map(e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry).join('/'));
      const formation=group.every((e,i)=>dist(e.pos,mountToWorld(r.wingOffsets[i],lead.pos,basis,1))<.001);
      flight.pos=V.add(lead.pos,[0,30,0]);scanShip(lead);`);
    assert.equal(run('group.length'),crewCount);
    assert.ok(run(`hulls.every(h=>h==='${expectedHull}')&&group.every(e=>e.patrolLeg===${leg}&&e.cruise&&Math.abs(V.len(e.vel)-565)<.001)&&formation`));
    assert.equal(run('p.saffronPatrols.wait[timer]'),90);
    if(mounts)assert.ok(run(`roster.every(guns=>guns==='${mounts}')`));
    const hunter=routeIndex===0;
    assert.ok(run(`group.every(e=>e.maxHealth===${hunter?270:229}&&e.maxShield===433&&e.shieldType==='${hunter?'Molecular':'Positron'}'&&e.mineStock===${hunter?5:20}&&e.missileStock===${hunter?0:8}&&e.disruptorStock===5&&e.cmStock===20)`));
    assert.ok(run(`lead.scanReport.destination.includes('leg ${leg+1}/')&&lead.scanReport.weapons.length===${hunter?7:6}`));
  });
}

test('a patrol leader occupies its whole cylinder and each physical leg has an independent clock',()=>{
  const run=verdantFlight();
  run(`const r=routes[0],[first,second]=r.legs,legTimer=r.key+'/1';
    Math.random=()=>.1;flight.pos=V.mix(...first,.12);updateSaffronPatrols(90);
    const ships=crews().length;flight.pos=V.mix(...first,.9);const gap=dist(flight.pos,crews()[0].pos);
    updateSaffronPatrols(90);const secondTry=crews().length;
    flight.pos=V.mix(...second,.5);updateSaffronPatrols(1);
    const otherClock=p.saffronPatrols.wait[r.key+'/2'];
    const left=p.saffronPatrols.wait[legTimer];
    for(const e of crews())e.dead=true;
    flight.pos=V.mix(...first,.9);updateSaffronPatrols(90);`);
  assert.ok(run('gap>3000&&ships===2&&secondTry===2&&otherClock===89&&left===90&&crews().length===2'));
});

test('an open patrol reverses at Java, retains damage and formation on reload, and clears on departure',()=>{
  const run=verdantFlight();
  run(`const r=routes[1],line=r.legs[1];p.rep.Outcasts=70;Math.random=()=>.1;
    flight.pos=V.mix(...line,.5);updateSaffronPatrols(90);
    let [lead,wing,lost]=crews();lost.dead=true;
    lead.pos=line[1].slice();lead.patrolReverse=false;flySaffronPatrol(lead,.016);flySaffronPatrol(wing,.016);
    lead.fittingHealth={t0:0};lead.missileStock=2;lead.mineStock=7;
    flight.pos=V.add(lead.pos,[20,0,-35]);scanShip(lead);maneuver('formation',lead);save();
    const fix=lead.pos.slice(),slot=lead.patrolSlot;startPilot('free');lead=crews().find(e=>e.patrolSlot===slot);
    wing=crews().find(e=>e.patrolPlace===1);`);
  assert.ok(run(`crews().length===2&&dist(fix,lead.pos)<.001&&lead.patrolReverse&&wing.patrolReverse
    &&lead.patrolLeg===1&&wing.patrolGroup===lead.patrolGroup&&lead.missileStock===2&&lead.mineStock===7
    &&lead.fittingHealth.t0===0&&lead.scanned&&flight.auto===lead.id&&flight.autoMode==='formation'`));
  run("arrive('Tau-29')");
  assert.ok(run('!p.saffronPatrols&&crews().length===0'));
});

test('Drift-23 free and post-campaign charts exclude legacy and active mission encounters',()=>{
  const run=verdantFlight();
  run(`const fix=V.mix(...routes[0].legs[0],.5);flight.pos=fix;delete p.verdantSurvey;`);
  assert.equal(run('updateSaffronPatrols(90)'),false);
  run("p.verdantSurvey=1;p.slot='classic';p.chapter=12");
  assert.equal(run('updateSaffronPatrols(90)'),false);
  run("p.chapter=13;p.mission={source:'job'}");
  assert.equal(run('updateSaffronPatrols(90)'),false);
  run('p.mission=null;Math.random=()=>.1;updateSaffronPatrols(90)');
  assert.equal(run('crews().length'),2);
});

test('the two factions use their own encounter chances and upper wing counts',()=>{
  for(const [index,leg,chance,count] of [[0,0,.4,3],[1,1,.29,4]]){
    const run=verdantFlight();
    run(`const route=routes[${index}];flight.pos=V.mix(...route.legs[${leg}],.5);
      Math.random=()=>${chance};updateSaffronPatrols(90);`);
    assert.equal(run('crews().length'),0);
    run(`let roll=0;Math.random=()=>roll++===0?${chance-.001}:.9;updateSaffronPatrols(90);
      const leader=crews()[0];`);
    assert.equal(run('crews().length'),count);
    assert.ok(run('crews().every((e,i)=>dist(e.pos,mountToWorld(route.wingOffsets[i],leader.pos,V.basis(leader.yaw),1))<.001)'));
  }
});


test('overlapping route ends both accrue time and a repeated traversal accrues once',()=>{
  const run=verdantFlight();
  run(`const hunter=routes[0],mining=routes[3];flight.pos=[14523,0,3023];
    updateSaffronPatrols(5);const wait=p.saffronPatrols.wait;
    flight.pos=V.mix(...mining.legs[0],.5);updateSaffronPatrols(5);`);
  assert.ok(run("wait[hunter.key+'/1']===85&&wait[hunter.key+'/2']===85&&wait[mining.key+'/1']===85"));
});
