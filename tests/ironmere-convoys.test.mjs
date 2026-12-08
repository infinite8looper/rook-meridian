import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function corridor(){
 const {run}=game();
 run(`arrive('Manchester');const path=ironmereConvoyPath,z=ironmereConvoyZones[0],st=p.saffronPatrols={system:p.system,next:0,wait:{}};
 flight.pos=z.center.slice();const ships=()=>world.filter(e=>e.cedarHaul&&!e.dead);
 const dispatch=(kind,arrival=false)=>drawIronmereConvoy({zone:z,pos:flight.pos,arrival},[kind],st);`);
 return run;
}
test('the two transfer cylinders meet at the surveyed junction and are discovered at their own radii',()=>{
 const run=corridor();
 assert.deepEqual(Array.from(run('ironmereConvoyZones.map(z=>z.width)')),[500,750]);
 assert.ok(run(`ironmereConvoyZones.every((z,i)=>{const r=z.width;
  const beyond=V.add(z.center,[0,r+25,0]),on=V.add(z.center,[0,r-1,0]);
  return Math.abs(gikkaPopulationDistance(z,beyond)-25)<.00001&&gikkaPopulationDistance(z,on)===0
   &&!insideSaffronLeg(path.legs[i],beyond,r)&&insideSaffronLeg(path.legs[i],on,r)
   &&z.density===5&&z.repop===30&&z.battle===4&&z.relief===20&&z.encounters.map(e=>e[1]).join()==='2,11,9,10';
 })&&dist(path.guideLegs[0][1],path.guideLegs[1][0])===0
 &&dist(path.legs[0][0],laneRoutePort('BPA Newgate').pos)<1000
 &&dist(path.legs[1][1],laneRoutePort('Sheffield Station').pos)<1200`));
 assert.ok(run(`const key=path.key+'/1';flight.pos=V.add(z.center,[0,625,0]);recordPatrolDiscoveries();
 const old=!p.patrolDiscoveries?.Manchester?.[key];flight.pos=V.add(z.center,[0,490,0]);recordPatrolDiscoveries();
 old&&!!p.patrolDiscoveries.Manchester[key]`));
});
test('the armored custody transport and its two escorts arrive at cruise with distinct scanner readings',()=>{
 const run=corridor();
 assert.equal(run("dispatch('custody')"),3);
 assert.deepEqual(Array.from(run("ships().map(e=>e.pilotLevel)")),[4,4,3]);
 assert.ok(run(`const [lead,officer,wing]=ships(),r=currentPatrolRoute(lead.saffronPatrol),basis=V.basis(lead.yaw,lead.pitch);
 const scan=npcWeaponMounts(lead),guns=scan.map(m=>U.guns[m.index].registry);
 lead.maxHealth===167&&lead.maxShield===0&&lead.gunSlots===0&&lead.launcherIndex===null&&lead.disruptorIndex===null&&
 r.playerSlot.join()==='35,-30,-70'&&guns.length===9&&guns.every(n=>n==='Ripper Turret')&&new Set(scan.map(m=>m.key)).size===9&&
 dist(officer.pos,mountToWorld([25,-40,38],lead.pos,basis,1))<1e-7&&dist(wing.pos,mountToWorld([-25,-40,37],lead.pos,basis,1))<1e-7&&
 ships().every(e=>e.cruise&&Math.abs(V.len(e.vel)-565)<1e-8&&dist(e.pos,flight.pos)>2500&&Object.keys(npcCargo(e)).length===0)&&
 newgateSlot(lead)==='A'&&dispatch('freighter')===0&&dispatch('custody')===0`));
 assert.ok(run(`flight.pos=V.add(lead.pos,[0,100,0]);for(const e of ships()){focusId=e.id;keyFlight('KeyO',{})}
 const name=lead.scanReport.destination,graded=ships().every(e=>e.scanReport.activity==='Transfer route · leg 1/2 · D'+e.pilotLevel);
 wing.scanReport.role='Trade escort';wing.scanReport.activity+=' · D3';const seen=wing.scanReport.time;
 save();startPilot('free');const [loaded,,junior]=ships();
 graded&&junior.scanReport.role==='Custody escort'&&junior.scanReport.activity==='Transfer route · leg 1/2 · D3'&&junior.scanReport.time===seen&&
 loaded.custodyCarrier&&ships().length===3&&loaded.scanReport.weapons.length===9&&loaded.scanReport.destination===name&&loaded.cedarHaul.to===name`));
});
test('path arrival uses the 200 m launch clearance and respects the active contract exclusion',()=>{
 const run=corridor();
 assert.ok(run(`const r=ironmereConvoyRoute('custody',1,true),request={zone:z,pos:flight.pos,arrival:true};
 const a=hudsonPatrolArrival(request,r,3,[]),b=hudsonPatrolArrival({...request,arrival:false},r,3,[]);
 a&&b&&Math.min(...a.seats.map(at=>dist(at,flight.pos)))>200&&dist(a.seats[0],flight.pos)<1000&&
 Math.min(...b.seats.map(at=>dist(at,flight.pos)))>2500&&!hudsonPatrolArrival(request,r,3,[flight.pos])`));
});

test('a nearby patrol captain uses the police restriction; ordinary escorts do not inherit the freight restriction',()=>{
 const run=corridor();
 assert.ok(run(`Math.random=seeded('Ironmere admission restrictions');
  const leader=ironmerePoliceShip(ironmereConvoyRoute('custody',1,true),V.add(flight.pos,[0,100,0]),90,0);
  Object.assign(leader,{patrolPlace:0,saffronPatrol:ironmereConvoyRoute('custody',1,true).key,cedarHaul:{job:'custody'}});
  dispatch('transport')===0&&dispatch('patrol')===3&&dispatch('patrol')===0`));
 assert.ok(run(`const wing=ironmereTradeShip(ironmereConvoyRoute('freighter',1,true),V.add(leader.pos,[50,0,0]),91,1);
  Object.assign(wing,{patrolPlace:1,saffronPatrol:ironmereConvoyRoute('freighter',1,true).key,cedarHaul:{job:'escort_leader'}});
  leader.dead=true;dispatch('transport')>0`));
});

test('previous airborne and Sheffield pilots keep their chart until return; a pilot already parked at the prison can adopt it',()=>{
 const run=corridor();
 run(`mountViewer=()=>{};const station=()=>laneRoutePort('Sheffield Station'),surveyed=station().pos.slice();
  flight.pos=[14000,400,13000];flight.throttle=0;save();
  const airborne=readStore(slotKey('free'));delete airborne.ironmereTransferSurvey;
  const openPilot=record=>{localStorage.setItem(slotKey('free'),JSON.stringify(record));startPilot('free')};openPilot(airborne)`);
 assert.ok(run(`dist(station().pos,surveyed)>20000&&dist(flight.pos,airborne.loc.pos)===0&&
  !p.ironmereTransferSurvey&&!activePatrolSegments().some(s=>s.key.startsWith('br02/bowex1/'))`));
 run(`openPilot({...airborne,port:'Sheffield Station',loc:null});`);
 assert.ok(run("p.port==='Sheffield Station'&&!p.ironmereTransferSurvey&&dist(station().pos,surveyed)>20000"));
 run(`openPilot({...airborne,port:'BPA Newgate',loc:null})`);
 assert.ok(run("p.port==='BPA Newgate'&&p.ironmereTransferSurvey===1&&dist(station().pos,surveyed)===0&&activePatrolSegments().filter(s=>s.key.startsWith('br02/bowex1/')).length===2"));
 run("openPilot(airborne);arrive('Leeds');arrive('Manchester')");
 assert.ok(run('p.ironmereTransferSurvey===1&&dist(station().pos,surveyed)===0'));
});

test('at the junction the next leg remains active across Continue and guides the crew to Verdant Harbor',()=>{
 const run=corridor();
 run(`const r=ironmereConvoyRoute('custody',1,true),inward=V.unit(V.sub(ironmereJunction,r.guideLegs[0][0]));
  const approach=V.sub(ironmereJunction,V.mul(inward,615)),dir=Math.atan2(inward[0],inward[2]);
  for(let n=0;n<3;n++){
   const seat=mountToWorld(r.wingOffsets[n],approach,V.basis(dir),1);
   const e=createSaffronPatroller(r,r.fleet,n,0,n,0,false,seat);
   Object.assign(e,{yaw:dir,vel:V.mul(inward,565),cruise:true,pilotLevel:n===2?3:4,
    cedarHaul:{from:'BPA Newgate',to:'Sheffield Station',job:['custody','escort_leader','escort'][n],final:false}});
  }
  flight.pos=V.add(ironmereJunction,[0,350,0]);
  const tick=()=>{worldClock+=.05;simTime+=.05;for(const e of ships())flySaffronPatrol(e,.05)};
  for(let n=0;n<100&&ships()[0].patrolLeg===0;n++)tick();`);
 assert.ok(run('ships().every(e=>e.patrolLeg===1&&!e.patrolReverse)&&dist(ships()[0].pos,ironmereJunction)<500'));
 run('const state=()=>JSON.stringify(ships().map(e=>[e.patrolLeg,e.pos,e.vel,e.cedarHaul]));const before=state();save();startPilot(\'free\')');
 assert.ok(run('state()===before'));
 run("for(let i=0;i<12000&&ships()[0].npcPort?.phase!=='docked';i++)tick()");
 assert.ok(run("const lead=ships()[0];lead.npcPort?.phase==='docked'&&getE(lead.npcPort.port).name==='Sheffield Station'&&lead.health===167"));
});
