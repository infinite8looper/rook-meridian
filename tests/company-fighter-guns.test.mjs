import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function patrol(){
 const {run}=game();
 run(`arrive('Manchester');
  flight.pos=[-18220,1400,-48382];flight.vel=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;
  const zone=ironmereMiningAssaultZones[1],route=ironmereMiningAssaults.get(zone)[0];
  const state=p.saffronPatrols={system:p.system,next:3,wait:{},cedarHeartbeat:2.1};
  const create=(seat=0)=>createSaffronPatroller(route,'ironBmm',seat,0,seat,0,false,V.add(flight.pos,[seat*60,0,-320]));
  const lead=create(),wing=create(1);for(const e of [lead,wing]){e.yaw=e.pitch=e.roll=0;e.vel=[0,0,0]}
  const tick=(e,dt=.01)=>{advanceNpcWeapons(e,dt);updateNpcEquipment(e,V.unit(V.sub(flight.pos,e.pos)),dt,flight);fireCombatSalvo(e,flight.pos,null,dt)};
  Math.random=seeded('Ironmere corporate pilots');`);
 return run;
}

test('ordinary corporate hull, faction and NPC class select the source gunner independently of campaign difficulty',()=>{
 const r=patrol();
 assert.ok(r(`companyFighterGrade(lead)==='medium'&&companyFighterGrade(wing)==='easy'&&
 !companyFighterGrade({...lead,mission:true})&&!companyFighterGrade({...lead,pilotLevel:6})&&
 !companyFighterGrade({...wing,faction:'Bretonia Police'})&&!companyFighterGrade({...lead,saffronPatrol:null})`));
 assert.ok(r(`const hawk={...lead,asterTrade:'escort',saffronPatrol:null,hullIndex:U.ships.findIndex(s=>s.registry==='Hawk')};
 companyFighterGrade({...hawk,pilotLevel:8})==='easy'&&companyFighterGrade({...hawk,pilotLevel:9})==='medium'&&
 !companyFighterGrade({...hawk,pilotLevel:10})&&companyFighterGrade({...hawk,pilotLevel:13,faction:'Planetform, Inc.'})==='medium'&&
 !companyFighterGrade({...hawk,pilotLevel:9,turretLoadout:[1]})`));
});

test('each forward gun has its own source burst, silence, point interval and physical refire',()=>{
 const r=patrol();
 assert.ok(r(`advanceNpcWeapons(lead,0);advanceNpcWeapons(wing,0);
 const specs=e=>Object.values(e.weaponBank.company.slots);
 const clocks=(e,period,rest)=>specs(e).every(s=>s.period>=period*.5&&s.period<=period*1.5&&s.burst>=.75&&s.burst<=2.25&&
 s.phase<=0&&s.phase>=-s.period&&s.rest>=rest*.5&&s.rest<=rest*1.5);
 clocks(lead,.1,1.5)&&clocks(wing,.2,2)&&new Set(specs(lead).map(s=>s.period)).size===3`));
 assert.ok(r(`const chosen=lead.weaponBank.company;chosen.range=500;
 const shots=[];for(let i=0;i<900;i++){let n=bolts.length;tick(lead);
 for(const b of bolts.slice(n))shots.push({mount:b.mount,time:i/100,valid:chosen.slots[b.mount].ready&&chosen.slots[b.mount].phase>=0})}
 shots.length>9&&shots.every(s=>s.valid)&&new Set(shots.map(s=>s.mount)).size===3&&shots.every((s,i)=>{
 const prior=shots.slice(0,i).reverse().find(q=>q.mount===s.mount);return !prior||s.time-prior.time>=1/U.guns[lead.gunLoadout[+s.mount]].rate-.011})`));
 assert.equal(r('chosen.hold<=.5&&chosen.offset.every(x=>x===0)'),true);
});

test('moving target scatter retains its magnitude and bearing for the pilot hold; parked pilots and obscured bores obey their gates',()=>{
 const r=patrol();
 r(`world=world.filter(e=>e===lead);flight.vel=[15,0,0];Math.random=()=>.9;tick(lead);const s=lead.weaponBank.company;
 const initial=s.offset.slice(),expected=320*Math.tan(.9**1.1*6*Math.PI/180);
 const actual=V.len(initial);flight.roll=.3;for(let i=0;i<12;i++)tick(lead);
 const held=dist(initial,s.offset)===0&&s.hold>0;
 flight.vel=[0,0,0];s.hold=0;tick(lead);
 const mount=npcWeaponMounts(lead)[0],pose=npcMountPose(lead,mount),straight={...pose,axis:V.unit(V.sub(flight.pos,pose.muzzle))};
 s.slots[mount.key].ready=true;s.range=dist(flight.pos,pose.muzzle);
 const edge=!companyFighterShotAxis(lead,mount,straight,flight,[0,0,0]);s.range+=.001;
 const off=[18,0,0],axis=companyFighterShotAxis(lead,mount,straight,flight,off);
 const correct=axis&&dist(axis,V.unit(V.sub(V.add(flight.pos,off),pose.muzzle)))<1e-9;
 const crossing=V.add(pose.muzzle,V.mul(straight.axis,120)),rock=add('rock','Crossing debris',crossing,{r:20,scale:20});
 const fired=companyFighterShotAxis(lead,mount,straight,flight,[0,0,0]);
 const rockHit=projectileImpact({who:'enemy',source:lead.id},pose.muzzle,V.add(pose.muzzle,V.mul(fired,250)))?.entity===rock;
 const station=add('station','Crossing installation',crossing,{r:20,scale:20});
 const unchanged=!companyFighterMasked(lead,mount,straight,flight);advanceNpcWeapons(lead,1.01);
 const masked=companyFighterMasked(lead,mount,straight,flight);station.dead=true;
 const retained=companyFighterMasked(lead,mount,straight,flight);advanceNpcWeapons(lead,1.01);
 const clear=!companyFighterMasked(lead,mount,straight,flight);`);
 assert.ok(r('Math.abs(expected-actual)<1e-7&&held&&s.offset.every(x=>x===0)&&edge&&correct&&rockHit&&unchanged&&masked&&retained&&clear'));
});

test('Continue retains actual muzzle, burst, aim, a coasting round and its shooter; older signed patrols acquire their proper profile',()=>{
 const r=patrol();
 r(`for(let i=0;i<200&&!bolts.some(b=>b.companyRound);i++)tick(lead);
 const round=bolts.find(b=>b.companyRound);updateProjectile(round,.025);
 const slot=lead.patrolSlot,gunState=e=>JSON.stringify([e.weaponBank,e.mountAim]),snapshot=gunState(lead);
 const trace=b=>JSON.stringify([b.age,b.pos,b.vel,b.mount,b.companyRound,b.damageOwner]),prior=trace(round);
 save();startPilot('free');
 const restored=world.find(e=>e.saffronPatrol===route.key&&e.patrolSlot===slot);
 const next=bolts.find(b=>b.companyRound);const intact=!!next&&trace(next)===prior&&next.source===restored.id&&gunState(restored)===snapshot;
 save();const saved=JSON.parse(localStorage.getItem(slotKey('free')));delete saved.loc.companyRounds;
 for(const ship of saved.saffronPatrols.ships){delete ship.mountAim;if(ship.weaponBank)delete ship.weaponBank.company}
 localStorage.setItem(slotKey('free'),JSON.stringify(saved));startPilot('free');
 const old=world.find(e=>e.saffronPatrol===route.key&&e.patrolSlot===slot);advanceNpcWeapons(old,.01);`);
 assert.ok(r("intact&&old.weaponBank.company.grade==='medium'&&!bolts.some(b=>b.companyRound)"));
});
