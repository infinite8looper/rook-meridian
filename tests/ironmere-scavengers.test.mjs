import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function field(){
 const {run}=game();
 run(`arrive('Manchester');const zones=[...ironmereScavengerRoutes.keys()];
 const state=p.saffronPatrols={system:p.system,next:100,wait:{}};
 const r=ironmereScavengerRoutes.get(zones[2])[1],origin=[-20900,2400,-51500];
 flight.pos=V.add(origin,[0,0,-100]);p.rep['Independent Miners Guild']=65;
 const shipAt=(slot,z=0)=>{const e=createSaffronPatroller(r,r.fleet,slot,slot,0,0,false,V.add(origin,[0,0,z]));e.yaw=e.pitch=e.roll=0;e.vel=[0,0,0];return e};
 const pod=(n,z)=>add('salvage','Water parcel',V.add(origin,[0,0,z]),{r:3,good:'Water',amount:n});
 const pump=(n)=>{for(let i=0;i<n;i++){updateIronmereScavengers(.05);for(const e of world)if(e.ironmereScavenger&&!e.dead)flyIronmereLoot(e,.05)}};`);
 return run;
}
test('four original pools admit one D5/D6 fitted scavenger apiece at their own weights',()=>{
 const r=field();
 const rows=JSON.parse(r(`JSON.stringify(zones.map(z=>{
  const total=z.weights.reduce((a,b)=>a+b,0),weight=Array.from({length:total},(_,i)=>ironmereTradeTicket(z,i+.5)).filter(k=>k==='scavenger').length;
  const choices=ironmereScavengerRoutes.get(z).map(route=>{
   const s=createSaffronPatroller(route,route.fleet,910,910,0,0,false,origin.slice());
   return [s.thetaJob,s.faction,s.pilotLevel,npcHullSpec(s).registry,npcWeaponMounts(s).map(m=>U.guns[m.index].registry),s.cmStock,s.mineStock,s.disruptorStock,companyFighterGrade(s)];
  });return [weight,total,choices];
 }))`));
 const molly=(grade)=>['scavenger_job','Mollys',grade,'Bloodhound',['Dublin Duster Mk I','Dublin Duster Mk II','Angelito Mk I Turret'],20,5,5,null];
 const company=['scavenger_job','Bretonia Mining and Manufacturing',5,'Startracker',['Flashpoint','Flashpoint','Heavy Starbeam'],20,null,0,'medium'];
 const guild=['scavenger_job','Independent Miners Guild',5,'Startracker',['Vampire 1','Vampire 1','Masterthief 2'],20,null,0,'medium'];
 assert.deepEqual(rows,[[80,91,[molly(5)]],[84,93,[molly(6)]],[72,83,[company,guild]],[69,84,[company]]]);
 assert.ok(r(`Math.random=()=>.359999;const first=ironmereScavengerRoute(zones[2]);Math.random=()=>.36;
 first.fleet==='ironBmm'&&ironmereScavengerRoute(zones[2]).fleet==='ironIndependent'`));
 const counts=JSON.parse(r(`Math.random=seeded('four scavenger draws');JSON.stringify(zones.map(zone=>{
  const route=ironmereScavengerRoutes.get(zone)[0];flight.pos=zone.center.slice();
  let count=0;for(let i=0;i<50&&!count;i++)count=drawNewgateWing({zone,pos:flight.pos,arrival:true},null,state,route);
  return count;
 }))`));
 assert.deepEqual(counts,[1,1,1,1]);
});
test('the scanned pilot approaches the nearest eligible case, faces it, and retains a single physical pickup over two cold loads',()=>{
 const r=field();
 r(`const e=shipAt(4),q=pod(3,1700);q.cargoAge=7;const forbidden=pod(1,20);forbidden.mission=true;
 const protectedCase=pod(1,35);protectedCase.frontierPrize=true;const offered=pod(1,40);offered.name='surrendered lot';
 p.policeWatch={order:{canister:offered.name}};const far=pod(2,2300);updateIronmereScavengers(.01);`);
 assert.ok(r('e.ironmereLoot===q&&!q.dallasTow&&q.scavengerSeekers.includes(4)'));
 r(`for(let i=0;i<1500&&!q.dallasTow;i++)pump(1);const posAtClaim=e.pos.slice();`);
 assert.ok(r('dist(posAtClaim,origin)>500&&q.dallasTow?.slot===4&&q.dallasTow.route===r.key'));
 r(`for(let i=0;i<25&&q.dallasTow.haul===null;i++)pump(1);save();const saved=JSON.stringify([q.pos,q.dallasTow,e.pos,e.vel]);
 startPilot('free');const same=world.find(s=>s.saffronPatrol===r.key&&s.patrolSlot===4),live=world.find(s=>s.dallasTow?.slot===4);`);
 assert.ok(r('saved===JSON.stringify([live.pos,live.dallasTow,same.pos,same.vel])'));
 r(`pump(24);save();startPilot('free');const stored=world.find(s=>s.saffronPatrol===r.key&&s.patrolSlot===4);`);
 assert.ok(r("stored.cargo.Water===3&&!world.some(s=>!s.dead&&s.good==='Water'&&s.amount===3)"));
});
test('a pilot-owned beam, an interrupted claimant, and multi-unit competition conserve the lot',()=>{
 const r=field();
 r(`const a=shipAt(3),b=shipAt(4,-5),q=pod(1,1700),mixed=pod(4,2200);updateIronmereScavengers(.05);`);
 assert.ok(r('a.ironmereLoot===q&&b.ironmereLoot===mixed&&q.scavengerSeekers.length===1'));
 r(`a.dead=true;updateIronmereScavengers(.05);mixed.dead=true;updateIronmereScavengers(.05);`);
 assert.ok(r('b.ironmereLoot===q&&q.scavengerSeekers.join()==="4"'));
 r(`q.pos=V.add(origin,[0,0,300]);startSalvageTractor(q);updateIronmereScavengers(.05)`);
 assert.ok(r('!!q.tractor&&!q.dallasTow&&!b.ironmereLoot'));
 r(`updateSalvageTractor(2);const q2=pod(3,1800);a.dead=false;updateIronmereScavengers(.05)`);
 assert.ok(r('q.dead&&p.cargo.Water===1&&q2.scavengerSeekers.length===2'));
 r(`q2.pos=V.add(origin,[0,0,200]);updateIronmereScavengers(.05);const owner=q2.dallasTow.slot;a.fleeing=true;updateIronmereScavengers(.05);pump(42)`);
 assert.ok(r('owner===3&&q2.dead&&!a.cargo.Water&&b.cargo.Water===3&&p.cargo.Water===1'));
});
test('the hold cutoff is strict and a rescued gun and repair kits remain cargo',()=>{
 const r=field();
 r(`const e=shipAt(3),room=npcHullSpec(e).cargo;e.cargo.Water=room*.8;const q=equipmentCanister(1,V.add(origin,[0,0,100]),2);
 const fitted=e.gunLoadout.join();updateIronmereScavengers(.05);`);
 assert.ok(r('!q.dallasTow&&!e.ironmereLoot'));
 r(`e.cargo.Water--;pump(27);e.cargo.Water=0;const cap=npcHullSpec(e).repairCapacity,kits=repairSupplyCanister('bots',cap+2,V.add(origin,[0,0,80]));pump(27);
 scanShip(e);save();startPilot('free');const pilot=world.find(q=>q.ironmereScavenger&&q.patrolSlot===3);`);
 assert.ok(r("q.dead&&kits.amount===2&&!kits.dead&&pilot.ironmereRecovered.guns[0].wear===2&&pilot.ironmereRecovered.guns[0].index===1&&pilot.ironmereRecovered.bots===cap&&e.scanReport.cargo[U.guns[1].name]===1&&e.scanReport.cargo[repairSupplyName.bots]===cap&&demandHoldSpace(pilot)===room&&pilot.gunLoadout.join()===fitted"));
});
test('a hostile scavenger retires under the combined fitted floor or when disarmed, and legacy airborne visits only upgrade after travel',()=>{
 const r=field();
 r(`const e=shipAt(4);e.shield=0;e.health=e.maxHealth*(r.fitting.frame*r.fitting.armor+r.fitting.shield)/(r.fitting.frame*r.fitting.armor)*.331;
 const above=ironmereScavengerRetreat(e);e.health*=.329/.331;const below=ironmereScavengerRetreat(e);e.health=e.maxHealth;e.shield=e.maxShield;
 e.fittingHealth=Object.fromEntries(npcWeaponMounts(e,true).map(m=>[m.key,0]));p.rep[e.faction]=-60;`);
 assert.ok(r('!above&&below&&updateNpcEscape(e,.05)&&e.fleeing'));
 r(`delete p.ironmereScavengerSurvey;save();startPilot('free');const old=zones.every(z=>ironmereTradeTicket(z,z.weights[0]+z.weights[1])===null);arrive('Leeds');arrive('Manchester');`);
 assert.ok(r('old&&p.ironmereScavengerSurvey===1'));
});

test('the local balance counts visible allies and hostile ranks and retreats only above the hard limit',()=>{
 const r=field();
 assert.ok(r(`const e=shipAt(10);p.rep[e.faction]=0;world=world.filter(q=>q===e);
 const foe=add('traffic','Hostile witness',V.add(e.pos,[0,0,100]),{faction:'Corsairs',pilotLevel:28});
 const calm=!ironmereScavengerRetreat(e);foe.pilotLevel=29;const pressed=ironmereScavengerRetreat(e);
 const ally=shipAt(11,-50);const joined=!ironmereScavengerRetreat(e);
 foe.pos=V.add(e.pos,[0,0,5100]);ally.dead=true;
 calm&&pressed&&joined&&!ironmereScavengerRetreat(e)`));
});
