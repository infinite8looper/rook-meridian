import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function flightAtMuster(legacy=false){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:null,hearthSurvey:1,cressetSurvey:1});
 p.mission={source:'story',index:3,step:1,system:p.system,n:0,departureRevision:2,commandVariant:true};
 spawnLocal();enterFlight();let s=escapeState();
 if(${legacy}){s.relieved=true;escapePhase('siege')}else{
  s.pursuit=true;escapeShip('kade').pos=V.add(escapeShip('screen3').pos,[0,0,1950]);updateEscapeFlight(.05)
 }
 let w=escapeShip('ward'),l=escapeShip('flank1');
 const cold=()=>{save();startPilot('classic');s=escapeState();w=escapeShip('ward');l=escapeShip('flank1')};`);
 return run;
}
test('the six issued relief fighters occupy the rotated patrol formation with individual source fits and repair stores',()=>{
 const run=flightAtMuster();
 run(`const units=escapeShips().filter(e=>e.larchFit),formation=larchFormation();
 const reports=units.map(e=>{flight.pos=V.add(e.pos,[0,20,-50]);scanShip(e);return e.scanReport});
 const guns=e=>npcWeaponMounts(e).map(m=>U.guns[m.index].registry);
 const hull=vesselHullMesh(w),box=contactTree(hull),size=box.hi.map((n,i)=>(n-box.lo[i])*w.scale);
 const allSeats=Object.keys(defenderMounts).map(k=>commandSeat(w,k));
 const meshes=e=>{const keys=[];visitNpcEquipment(e,{mesh:k=>keys.push(k)});return keys};
 const wardSkin=meshes(w),wingSkin=meshes(l);`);
 assert.equal(run('units.length'),6);
 assert.ok(run("units.every(e=>dist(e.pos,formation.position(larchStations[e.escapeRole]))<1e-5&&e.yaw===formation.yaw&&e.roll===formation.roll&&isHostile(e))"));
 assert.ok(run("size.every((d,i)=>Math.abs(d-[13.922,5.974,15.049][i])<.025)&&allSeats.every(s=>{const h=meshContact(hull,V.add(s.surface,V.mul(s.normal,.02)),V.mul(s.normal,-1),.03);return h&&Math.abs(h.distance-.02)<1e-6})"));
 assert.deepEqual([...run('guns(w)')],['Vengeance Mk I','Vengeance Mk I','Vengeance Mk II','Vengeance Mk II','Justice Mk III','Magma Hammer Turret']);
 assert.deepEqual([...run('guns(l)')],['Justice Mk III','Justice Mk III','Lavablade Mk III','Lavablade Mk II','Lavablade Mk I Turret']);
 assert.ok(run("Math.abs(w.health-720.29808)<.001&&Math.abs(l.health-328.536)<.001&&Math.abs(l.shield-134.23350225)<.001&&w.torpedoStock===2&&l.missileStock===10&&w.larchFit.bats===40&&l.larchFit.bots===10"));
 assert.ok(run("reports.every(r=>r.ship==='Breakwater'&&r.generator?.name&&r.cargo&&Object.keys(r.cargo).length===0)&&/20 × Heelhook.*20 × Spangle.*2 × .*40 × Nanobot/.test(w.scanReport.magazines)&&/10 × Flight Dart.*20 × Spangle.*10 × Nanobot/.test(l.scanReport.magazines)"));
 assert.ok(run("wardSkin.includes('dispenser-heelhook')&&!wingSkin.includes('dispenser-heelhook')&&[wardSkin,wingSkin].every(keys=>keys.includes('dispenser-spangle')&&keys.includes('mounted-thruster-yard'))"));
});
test('verified capital and fighter rails have separate firing arcs, targets and saved magazines',()=>{
 const run=flightAtMuster();
 run(`const flag=escapeShip('flag'),fighter=escapeShip('Kite0');
 const straight=(ship,enemy,range)=>{const rack=npcLauncherRack(ship,ship.larchFit.ward?'torpedo':'launcher');enemy.vel=[0,0,0];enemy.pos=V.add(rack.pos,V.mul(rack.basis[2],range))};
 s.phase='rescue';s.larchAllied=true;
 w.pos=[0,70000,0];l.pos=[0,74000,0];w.vel=l.vel=[0,0,0];w.yaw=w.pitch=w.roll=l.yaw=l.pitch=l.roll=0;
 w.larchFit.rail.delay=l.larchFit.rail.delay=0;straight(w,flag,1300);straight(l,fighter,1250);updateLarchFighter(w,.05);updateLarchFighter(l,.05);
 const far=w.torpedoStock===2&&l.missileStock===10;
 straight(w,flag,250);straight(l,fighter,260);updateLarchFighter(w,.05);updateLarchFighter(l,.05);
 const dart=bolts.find(b=>b.mount==='launcher');const diverted=deployCountermeasure(fighter,Hardware.countermeasure.find(h=>h.id==='spangle'));
 dart.decoy=diverted.id;const glowPos=diverted.pos.slice();
 const rounds=bolts.filter(b=>b.companyRound!=null).map(b=>[b.mount,b.pos.slice(),b.vel.slice()]);
 w.fittingHealth={t0:0};l.cmStock=11;const wdelay=w.larchFit.rail.delay,ldelay=l.larchFit.rail.delay;cold();
 const active=bolts.filter(b=>b.companyRound!=null),lure=getE(active.find(b=>b.mount==='launcher').decoy);
 const wounded=escapeShip('lambda0');wounded.shield=0;hurt(wounded,1e4,1e4,'laser',false);
 const capped=Math.abs(wounded.health-wounded.maxHealth*.1)<1e-8;
 wounded.health=9;hurt(wounded,5,5,'laser',false);const preserved=wounded.health===9;
 `);
 assert.ok(run("lure?.ownerEntity===escapeShip('Kite0')&&dist(lure.pos,glowPos)===0"));
 assert.ok(run('far&&rounds.length===2&&active.length===2&&w.torpedoStock===1&&l.missileStock===9&&l.cmStock===11&&w.fittingHealth.t0===0&&capped&&preserved'));
 assert.ok(run("w.larchFit.rail.delay===wdelay&&l.larchFit.rail.delay===ldelay&&active.every((b,i)=>b.mount===rounds[i][0]&&dist(b.pos,rounds[i][1])===0&&dist(b.vel,rounds[i][2])===0&&getE(b.source)?.larchFit&&getE(b.victim)?.blockadeFoe)"));
});
test('a fielded legacy flight retains its original frames, damage, actors and poses',()=>{
 const run=flightAtMuster(true);
 run("w.health=201;l.health=35;l.fittingHealth={0:0};const spot=l.pos.slice();cold()");
 assert.ok(run("!w.larchFit&&!l.larchFit&&w.health===201&&w.maxHealth===460&&l.health===35&&l.maxHealth===110&&l.fittingHealth[0]===0&&dist(l.pos,spot)===0"));
});

test('F4 can follow Kade while she covers the cruiser, with a 500 m rendezvous and 5 km combat limit',()=>{
 const run=flightAtMuster();
 run(`const k=escapeShip('kade'),lead=escapeShip('cruiser0');s.larchAllied=true;s.phase='rescue';
 lead.pos=[0,80000,0];k.pos=[0,80000,-1150];flight.pos=[0,80000,12000];flight.auto=k.id;flight.autoMode='formation';
 for(let i=0;i<180;i++)moveEscapeShip(k,.05);
 const gap=dist(k.pos,lead.pos),anchor=k.pos.slice();for(let i=0;i<30;i++)moveEscapeShip(k,.05);
 const holding=dist(k.pos,anchor)<1e-8&&s.larchCoverEntered;
 k.pos=V.add(lead.pos,[5100,0,0]);const before=dist(k.pos,lead.pos);moveEscapeShip(k,.05);
 const backToward=dist(k.pos,lead.pos)<before;cold();`);
 assert.ok(run('gap<=500&&holding&&backToward&&s.larchCoverEntered'));
});
