import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function inRift(storage=new Map()){
 const {run}=game({storage});
 run("p=newPilot('free');p.hullRegistry=3;arrive('Omega-3')");
 return run;
}

test('the two freight crews exchange loads and the traffic clears the sun and relay mouths',()=>{
 const run=inRift();
 const rows=JSON.parse(run(`const crew=world.filter(e=>e.riftLine);
 const rows=crew.map(e=>({name:e.name,loads:[npcCargo(e)],stops:[],contacts:[],min:Infinity}));
 for(let n=0;n<6600;n++){
  const dt=.05;worldClock+=dt;simTime+=dt;
  for(const [j,e] of crew.entries()){
   const prev=e.pos.slice(),r=rows[j],leg=e.routeLeg;
   if(e.npcLane)updateNpcLane(e,dt);else updateNpcRoute(e,dt);
   if(!e.npcPort&&!e.docked){
    const solids=world.filter(q=>q.kind!=='traffic'&&dist(q.pos,e.pos)<Math.max(175,q.r+50));
    if(sweepFlightSolids(prev,e.pos,dt,{craft:e,radius:22,solids}))r.contacts.push(n);
   }
   r.min=Math.min(r.min,V.len(e.pos));
   if(leg!==e.routeLeg){
    r.stops.push(getE(e.routeDestination)?.name);
    r.loads.push({...npcCargo(e)});
   }
  }
  if(crew.every(e=>e.routeLeg>=2))break;
 }
 JSON.stringify(rows)`,150000));
 assert.equal(rows.length,4);
 for(const r of rows){
  assert.ok(r.stops.length>=2,r.name);
  assert.deepEqual(r.contacts,[],r.name);
  assert.ok(r.min>8000,r.name);
 }
 const [,willow,pale]=rows;
 assert.deepEqual(willow.stops,['Douglas Station','Freeport 1']);
 assert.deepEqual(pale.stops,['Rugen Station','Freeport 1']);
 assert.deepEqual(willow.loads,[{'H-Fuel':32},{Beryllium:16},{'H-Fuel':32}]);
 assert.deepEqual(pale.loads,[{'H-Fuel':48},{Diamonds:12},{'H-Fuel':48}]);
});

test('a named checkpoint rejoins Half Measure in the same relay and carries formation through release',()=>{
 const storage=new Map(),run=inRift(storage);
 run(`const lead=world.find(q=>q.riftLine==='Half Measure');
 flight.pos=V.add(lead.pos,V.mul(V.unit(lead.vel),-85));flight.vel=lead.vel.slice();
 flight.yaw=lead.yaw;flight.pitch=lead.pitch;focusId=lead.id;maneuver('formation',lead);
 for(let n=0;n<980&&mode==='flight'&&!(transit?.age>1.4);n++){
  simTime+=.05;worldClock+=.05;updateFlight(.05);
 }`,120000);
 assert.ok(run("transit?.formation===lead.id&&transit.age>1.4"));
 const state="JSON.stringify([flight.pos,flight.vel,lead.pos,lead.vel,lead.cargo,transit.age,lead.npcLane.age])";
 const before=run(state);
 run("keyFlight('F1',{});doAction('saves');$('#saveName').value='Through the ice';doAction('savepilot')");
 const {run:read}=game({storage});
 read(`showHome();doAction('saves');doAction('loadpilot:'+namedPilotSaves().find(q=>q.name==='Through the ice').id);
 const lead=world.find(q=>q.riftLine==='Half Measure')`);
 assert.ok(read("mode==='flight'&&focusId===lead.id&&transit?.formation===lead.id&&transit.path===lead.npcLane"));
 assert.equal(read(state),before);
 read("for(let i=0;i<500&&transit;i++){worldClock+=.05;simTime+=.05;updateFlight(.05)}");
 assert.ok(read("!transit&&!lead.npcLane&&flight.auto===lead.id&&flight.autoMode==='formation'&&dist(flight.pos,lead.pos)<90"));
});

test('the guild wings fly separate beats and Longhand still has its through route',()=>{
 const run=inRift();
 assert.ok(run("currentPatrolRoute(longhandKey)"));
 for(const key of ['willow','pale']){
  const row=JSON.parse(run(`(()=>{
   const route=currentPatrolRoute('rift/${key}'),[a,b]=route.legs[0];
   flight.pos=V.add(V.mix(a,b,.6),[0,80,0]);flight.vel=[0,0,0];
   updateSaffronPatrols(.1);
   const pair=world.filter(q=>q.saffronPatrol===route.key&&!q.dead);
   let clearance=Infinity,hits=0,turns=0;
   for(let i=0;pair.length===2&&i<6200&&turns<route.legs.length;i++){
    const leg=pair[0].patrolLeg;
    for(const e of pair){
     const prev=e.pos.slice();
     flySaffronPatrol(e,.05);
     if(sweepFlightSolids(prev,e.pos,.05,{craft:e,radius:14}))hits++;
    }
    if(pair[0].patrolLeg!==leg)turns++;
    clearance=Math.min(clearance,dist(pair[0].pos,pair[1].pos));
   }
   return JSON.stringify({turns,clearance,hits,count:pair.length});
  })()`));
  assert.equal(row.count,2,key);assert.equal(row.turns,4,key);
  assert.equal(row.hits,0,key);assert.ok(row.clearance>60,key);
 }
});

test('Before restart preserves the scan, heading, live crew and the absence of a lost escort',()=>{
 const storage=new Map(),run=inRift(storage);
 run(`const e=world.find(q=>q.riftLine==='Pearl Diver');
 flight.pos=V.add(e.pos,V.mul(V.unit(e.vel),-115));
 focusId=e.id;scanShip(e);maneuver('formation',e);
 world=world.filter(q=>q.riftLine!=='Blue Pencil');
 doAction('pause');doAction('restart:free');doAction('confirmrestart:free')`);
 assert.ok(run("p.system!=='Omega-3'&&!p.riftShift&&namedPilotSaves()[0].name.startsWith('Before restart')"));
 const {run:read}=game({storage,startFree:false});
 read(`showHome();doAction('saves');doAction('loadpilot:'+namedPilotSaves()[0].id);
 const e=world.find(q=>q.riftLine==='Pearl Diver')`);
 assert.ok(read("mode==='flight'&&flight.auto===e.id&&focusId===e.id&&flight.autoMode==='formation'"));
 assert.ok(read("e.scanReport?.pilot==='Sella Dorn'&&e.scanReport.destination==='Douglas Station'&&e.scanReport.cargo['H-Fuel']===32"));
 assert.ok(read("!world.some(q=>q.riftLine==='Blue Pencil'&&!q.dead)"));
});
