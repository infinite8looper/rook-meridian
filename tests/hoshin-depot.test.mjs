import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function visit(){
 const {run}=game();
 run(`arrive('New Tokyo');
 const rack=()=>world.find(e=>e.hoshinDepot),lots=()=>world.filter(e=>e.coldStoreCase!=null&&!e.dead);
 const pierce=(slot,damage,who='player')=>{
  const center=coldStorePodPosition(rack(),slot),from=V.add(center,[0,-60,0]),to=V.add(center,[0,4,0]);
  const shot={who,damage:retailGunDamage(damage).damage};
  const hit=projectileImpact(shot,from,to);
  if(hit)resolveProjectileContact(shot,hit);
  return hit;
 };
 const reopen=()=>{save();startPilot(p.slot)};
 const inspectRack=()=>{flight.pos=V.add(rack().pos,[0,-70,0]);focusId=rack().id;keyFlight('KeyO',{})};
 const fieldNote=()=>Object.values(p.notebook).find(e=>e.name==='Narita alloy depot');`);
 return run;
}

test('four separately hittable police-owned alloy pods occupy the native Narita sockets',()=>{
 const run=visit();
 assert.ok(run("dist(rack().pos,[32613,0,-13302])<1e-9&&dist(rack().pos,laneRoutePort('Narita Outpost').pos)<1710"));
 run(`inspectRack();const first=notebookModel(fieldNote(),{}),police=factionStanding(rack().faction);
 const contacts=[0,1,2,3].map(slot=>pierce(slot,100).mount.slot);
 const frameShot=weaponRayContact(V.add(rack().pos,[0,30,0]),[0,-1,0],rack(),50);`);
 assert.equal(run('contacts.join()'),'0,1,2,3');
 assert.ok(run('frameShot&&!frameShot.mount&&rack().bays.every(hp=>hp===3900)&&!lots().length&&factionStanding(rack().faction)===police'));
 run("reopen();pierce(1,3900,'enemy');pierce(3,3900);inspectRack()");
 assert.ok(run("rack().bays.join()==='3900,0,3900,0'&&lots().length===1&&lots()[0].good===naritaGood&&lots()[0].amount===13"));
 assert.ok(run("factionStanding(rack().faction)===police-10&&fieldNote().naritaMask===5&&first.key!==notebookModel(fieldNote(),{}).key"));
 run("pierce(2,3900);pierce(0,3900);reopen()");
 assert.ok(run("rack().salvaged&&lots().length===3&&lots().every(e=>e.amount===13)&&factionStanding(rack().faction)===police-30"));
});

test('a targeted partial haul resumes exactly and a sector round trip restocks the depot',()=>{
 const run=visit();
 run(`inspectRack();pierce(0,4000);const box=()=>lots()[0],owner=rack().faction;
 const casingPos=coldStorePodPosition(rack(),0),velocity=box().vel.slice();
 const start=dist(box().pos,casingPos);updateFlight(.035);
 const drift=dist(V.add(casingPos,V.mul(velocity,.035)),box().pos);
 flight.pos=V.add(box().pos,[-400,0,0]);focusId=box().id;p.cargo={Water:holdSize()-4};
 keyFlight('KeyB',{shiftKey:true});updateSalvageTractor(.55);
 const timeLeft=box().tractor.haul,mid=box().pos.slice();reopen();`);
 assert.ok(run('start===0&&drift<1e-8&&timeLeft>0&&box().tractor.haul===timeLeft&&dist(mid,box().pos)===0&&target()===box()'));
 run(`updateSalvageTractor(1);reopen();
 const remaining=box().amount,paid=factionStanding(owner);
 arrive('Kyushu');arrive('New Tokyo');`);
 assert.ok(run("remaining===9&&p.cargo[naritaGood]===4&&locationKnown(rack())&&rack().bays.every(hp=>hp===4000)&&!lots().length&&factionStanding(owner)===paid"));
 run('pierce(0,4000)');
 assert.equal(run('lots()[0].amount'),13);
});

test('the blast shell intersects individual bays while the frame remains in space',()=>{
 const run=visit();
 run(`const d=rack(),pos=coldStorePodPosition(d,0),yield100=retailGunDamage(100);
 const event=areaBlastEvent({who:'player',vel:[0,1,0],...yield100},{...yield100,blast:4,radius:4,fuse:1},pos);
 distributeAreaBlast(event,{entity:d,mount:{coldStorePod:true,slot:0},point:pos});`);
 assert.ok(run("rack().bays.join()==='3900,4000,4000,4000'&&!rack().dead&&!lots().length"));
});

test('older airborne and campaign charts wait until an eligible visit',()=>{
 const run=visit();
 run('delete p.naritaDepot;reopen()');assert.equal(run('!!rack()'),false);
 run("arrive('Honshu');arrive('New Tokyo')");assert.equal(run('!!rack()'),true);
 run("p=newPilot('classic');p.chapter=7;arrive('New Tokyo')");assert.equal(run('!!rack()'),false);
 run("p.chapter=13;arrive('Honshu');arrive('New Tokyo')");assert.equal(run('!!rack()'),true);
});

test('post-campaign Narita launch discovers the rack and scans it from the flight controls',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.chapter=13;p.system='New Tokyo';p.port='Narita Outpost';mode='station';
  spawnLocal(true);const site=()=>world.find(e=>e.hoshinDepot);
  doAction('launch');const launchPort=flight.sequence.port.name;finishApproach();
  const start=dist(flight.pos,site().pos),hidden=!chartContactVisible(site());
  doAction('goto:'+createWaypoint([32500,0,-13200]).id);
  let seenAt=0;
  for(let i=0;i<1000&&dist(flight.pos,site().pos)>=100;i++){
   updateFlight(.05);
   if(!seenAt&&locationKnown(site())){seenAt=dist(flight.pos,site().pos);doAction('goto:'+site().id)}
  }
  const messages=[];notify=line=>messages.push(line);doAction('lock:'+site().id);keyFlight('KeyO',{});
 `);
 assert.ok(run("launchPort==='Narita Outpost'&&p.port===null&&start>1500&&hidden"));
 assert.ok(run("seenAt>0&&seenAt<=900&&dist(flight.pos,site().pos)<100&&target()===site()"));
 assert.match(run('messages.at(-1)'),/Kusari State Police.*High-Temperature Alloy.*04 · 100%/);
});
