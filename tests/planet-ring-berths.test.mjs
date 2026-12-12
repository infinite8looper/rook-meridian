import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function setup(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('free');p.system='Omicron Gamma';p.rep.Corsairs=60;
 spawnLocal();enterFlight();const port=()=>laneRoutePort('Crete'),a=berthFrame(port()),b=berthFrame(port(),{harborBay:1});
 const near=(x,y)=>dist(x,y)<1e-7;
 const relative=v=>localWeaponAxis(V.sub(v,a.ringCenter),a.basis);
 const stand=()=>{flight.pos=a.exit.slice();flight.vel=[0,0,0];flight.speed=flight.throttle=0;focusId=port().id};
 const ticks=(n)=>{for(let i=0;i<n&&flight.sequence;i++)approachFrame(.025)};
 const region=slot=>world.find(e=>e.regionalSlot===slot);
 const visitor=(slot,frame)=>{const e=region(slot);e.pos=frame.exit.slice();e.vel=[0,0,0];queueNpcBerth(e,port(),true);return e};`);
 return run;
}

test('A preserves the published port position, both three-point paths fit the mesh and the fully deployed leaves clear the globe',()=>{
 const run=setup();
 assert.ok(run(`port().planetRing&&near(a.mouth,port().landingRing)&&near(a.axis,port().orbitalChart.axis)&&near(a.ringCenter,b.ringCenter)`));
 assert.ok(run(`[a,b].every((f,i)=>[f.exit,f.entry,f.mouth].every((q,j)=>near(relative(q),[i?99.547:-98.968,-1.133,[200.355,123.139,88.219][j]])))`));
 assert.ok(run('V.dot(V.sub(a.mouth,b.mouth),lookAt(a.exit,a.mouth).basis[0])>198'));
 const clearance=run(`reservePlanetRing(port(),30,0);reservePlanetRing(port(),30,1);
 let clearance=Infinity;for(let k=0;k<=16;k++){planetRingParts(port(),a,(key,make,at,basis,scale)=>{const vertices=make().p;
 for(let i=0;i<vertices.length;i+=3){const point=mountToWorld(vertices.slice(i,i+3),at,basis,scale);clearance=Math.min(clearance,dist(point,port().pos)-port().r)}});worldClock+=.25}clearance`);
 assert.ok(clearance>60,`lowest vertex clears ground by ${clearance} m`);
});

test('opposite simultaneous berths keep separate clearance clocks, physical actors, ticket priority and Continue',()=>{
 const run=setup();run(`stand();maneuver('dock',port());const npc=visitor(1,b),third=visitor(2,b);
 const active=()=>({pilot:flight.sequence.t,pos:flight.pos.slice(),vel:flight.vel.slice(),doors:[0,1].map(i=>planetRingOpening(port(),i)),npc:region(1).npcPort.age,slot:region(1).harborBay,npcPos:region(1).pos.slice(),queue:region(2).npcPort.phase,ticket:region(2).npcPort.ticket});`);
 assert.ok(run(`planetRingSlot(port())===0&&npc.harborBay===1&&npc.npcPort.phase==='approach'&&third.npcPort.phase==='queue'`));
 run('ticks(75);const snapshot=JSON.stringify(active());save();startPilot("free")');
 assert.ok(run('JSON.stringify(active())===snapshot'));
 run(`const f=flight.sequence.berthRoute;const controls=[dockingRoutePose(f,f.align.duration).pos,dockingRoutePose(f,f.align.duration+f.hold+f.receive.duration).pos,dockingRoutePose(f,f.duration).pos];
 const exact=f.frame.exit&&controls.every((pos,i)=>near(pos,[f.frame.exit,f.frame.entry,f.frame.mouth][i]));ticks(1200);`);
 assert.ok(run("exact&&p.port==='Crete'&&mode==='station'"));
});

test('launch waits for its own four-second opening, resumes on the same mount, and clears A02 with manual authority',()=>{
 const run=setup();run(`p.port='Crete';stationPage('concourse');stationTransition('launch',port(),finishLaunch);ticks(100);
 const snap={t:flight.sequence.t,pose:flight.pos.slice(),doors:[0,1].map(i=>planetRingOpening(port(),i))};save();startPilot('free');`);
 assert.ok(run(`flight.sequence.kind==='launch'&&flight.sequence.t===snap.t&&near(flight.pos,snap.pose)&&near(flight.pos,a.mouth)&&
  Math.abs(planetRingOpening(port(),0)-.625)<1e-8&&planetRingOpening(port(),1)===0`));
 run('ticks(800)');
 assert.ok(run("mode==='flight'&&!p.port&&!flight.sequence&&near(flight.pos,a.exit)&&Math.abs(flight.speed-35)<1e-7"));
});

test('a previous-vintage landed pilot and an active contracted passage preserve their 80 m single ring until a fresh independent visit',()=>{
 const run=setup();run(`delete p.planetRingSurvey;p.port='Crete';spawnLocal();stationPage('concourse');save();startPilot('free');
 const stayed=p.port==='Crete'&&!port().planetRing&&Math.abs(dist(port().pos,berthFrame(port()).mouth)-port().r-80)<1e-6;
 p.mission={source:'job',type:'courier',index:0,step:0,def:{kind:'courier',reward:100,steps:[{kind:'dock',targetName:'Crete',text:'Return to the ring'}]}};p.port=null;
 arrive('Omicron Theta');arrive('Omicron Gamma');const oldOnContract=!port().planetRing;
 p.mission=null;arrive('Omicron Theta');arrive('Omicron Gamma');`);
 assert.ok(run('stayed&&oldOnContract&&port().planetRing&&near(berthFrame(port()).mouth,a.mouth)'));
});

test('bolts and a fitted pilot hit a closed leaf or pass its vacated space without opening the companion',()=>{
 const run=setup();run(`const trace=frame=>{
 const point=z=>mountToWorld([0,25,z],frame.mouth,frame.basis,1),begin=point(135),end=point(-135);
 const ray=berthHardwareContact(port(),frame,begin,V.mul(frame.axis,-1),270);
 const sweep=berthPilotContact(port(),begin,end,270,fittedPilotSweep(begin,end),false,false);
 return [!!ray,!!sweep];};
 const closed=[trace(a),trace(b)];reservePlanetRing(port(),20,0);worldClock+=4;const opened=[trace(a),trace(b)];`);
 assert.deepEqual(JSON.parse(run('JSON.stringify([closed,opened])')),[[[true,true],[true,true]],[[false,false],[true,true]]]);
});

test('a partly closed leaf reverses continuously on a new grant and an untouched neighbour stays shut',()=>{
 const run=setup();
 assert.ok(run(`reservePlanetRing(port(),4,1);worldClock+=6.8;const halfway=planetRingOpening(port(),1);
 reservePlanetRing(port(),7,1);const beforeMove=planetRingOpening(port(),1);worldClock+=1;
 Math.abs(halfway-.5)<1e-8&&beforeMove===halfway&&Math.abs(planetRingOpening(port(),1)-.75)<1e-8&&planetRingOpening(port(),0)===0`));
});

test('off-axis flight above a large world skips triangle work, while a grazing fitting still hits midway',()=>{
 const run=setup();
 run(`const exact=sweepHullSphere;
  let calls=0;sweepHullSphere=(...args)=>{calls++;return exact(...args)};
  const center=[0,0,0],n=V.unit([1,1,1]),across=V.unit([1,-1,0]);
  function pass(altitude){
   const mid=V.mul(n,10000+altitude);
   const from=V.add(mid,V.mul(across,-600)),to=V.add(mid,V.mul(across,600));
   return fittedShipSweep(from,to,(part,set)=>{
    const hull=shipMesh(ship().model);
    part(hull,to,1,V.basis());
    set('outrigger');part(hull,V.sub(to,V.mul(n,18)),1,V.basis());
   }).sphere(center,10000);
  }
  const clear=pass(200),skipped=calls===0,graze=pass(17);`);
 assert.ok(run('!clear&&skipped'));
 assert.ok(run("calls>0&&graze?.fitting==='outrigger'&&graze.distance>0&&graze.distance<600"));
});
