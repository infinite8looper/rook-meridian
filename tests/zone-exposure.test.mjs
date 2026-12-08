import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function donryu(){
 const {run}=game();
 run(`arrive('Sigma-19');flight.pos=veil19Point([5711,0,-21000]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 const room=()=>hazardZones.find(z=>z.sourceDamage),tick=d=>updateEnvironment(d),reopen=()=>{save();startPilot('free')};`);
 return run;
}

test('Donryu bypasses the shield field and thresholds strictly on time and accumulated fraction',()=>{
 const r=donryu();
 assert.ok(r(`const s={};zonePulse(s,10,1,100)===0&&zonePulse(s,0,.001,100)===.1&&zonePulse(s,1,1,100)===0&&
 zonePulse(s,1,.01,100)>.01&&s.time===2&&s.damage===0`));
 assert.ok(r(`const initial=zonePilotEquipment(),shield=p.shield,shuttle=p.hull,beamMount=weaponMounts()[0],base=gunConditionScale(beamMount.index);
 tick(1);const waiting=p.hull===shuttle&&!p.gunWear;reopen();const partial=flight.zoneExposure.damage===80&&flight.zoneExposure.time===1;tick(.01);
 const ratio=80.8/initial.total;initial.total===4976&&waiting&&partial&&Math.abs(p.hull-(shuttle-ship().hull*pilotDamageGain()*ratio))<1e-10&&
 p.shield===shield&&Math.abs(gunSocketWear(beamMount)/base-pilotDamageGain()*ratio/5)<1e-12&&Math.abs(launcherWear(0)-pilotDamageGain()*ratio/5)<1e-12`));
});

test('worn mounted copies can be destroyed and dealer-repaired; their spare and the shield charge remain intact',()=>{
 const r=donryu();assert.ok(r(`const index=p.gun;addEquipment(index);refitBank(index,1);addEquipment(index);
 const scale=gunConditionScale(index);p.gunWear={[index]:[scale*.9999,scale*.1,0]};
 tick(1.01);const shield=p.shield,left=weaponMounts();const loss=p.mounts[0]===null&&left.length===1&&left[0].key==='1'&&gunCopies(p.mounts,index)===1&&
 gunWear(index,1)===0&&gunSocketWear(left[0])>scale*.1;reopen();const damage=gunSocketWear(weaponMounts()[0]);p.port=sys().base;mode='station';
 const credits=p.credits,cost=gunRepairCost(index,damage);repairGun(index,0)&&loss&&p.credits===credits-cost&&gunWear(index,0)===0&&p.shield===shield`));
});

test('a surveyed Corsair receives its own field dose during flight, keeping shield and cases separate across Continue',()=>{
 const r=donryu();assert.ok(r(`const field=room();p.saffronPatrols={system:p.system,next:20,wait:{}};
 const issued=createSaffronPatroller(gikkaWatch,'corsair',19,2,0,0,false,flight.pos.slice());
 const remote=createSaffronPatroller(gikkaWatch,'corsair',18,3,0,0,false,veil19Point([-23162,0,-1942]));
 const shield=issued.shield,frame=issued.health,far=remote.health;flight.pos=remote.pos.slice();
 tick(.66);reopen();const e=world.find(q=>q.patrolSlot===19),same=Math.abs(e.zoneExposure.damage-52.8)<1e-9&&e.shield===shield&&e.health===frame;
 for(let i=0;i<80;i++)tick(.05);const other=world.find(q=>q.patrolSlot===18),m=npcWeaponMounts(e)[0],after=e.fittingHealth?.[m.key];
 same&&e.health<frame&&e.shield===shield&&after>0&&after<npcFittingConditionScale(m)&&other.health===far&&p.hull===100`));
});

test('source spheres use the linear edge, the smaller overlapping field, and retain other chart hazards',()=>{
 const r=donryu();
 assert.ok(r(`const near=flight.pos.slice(),l={name:'Outer',kind:'radiation',pos:near,r:2000,edge:0,dose:.96,sourceDamage:80},
 s={...l,name:'Inner',r:1200,edge:.3,sourceDamage:40};hazardZones=[s,l];
 const edge=V.add(near,[1020,0,0]);Math.abs(environmentAt(edge).sourceDamage-20)<1e-10&&environmentAt(V.add(near,[1200,0,0])).sourceDamage===80`));
 assert.ok(r(`const hot={name:'Tiny atmosphere',kind:'planetary atmosphere',pos:near,r:40,star:{lethalRadius:20,damage:12}};
 hazardZones.push(hot);const raw=zonePilotEquipment(),heat=environmentAt(near);tick(.5);
 radiationReading(heat).loss===12&&flight.zoneExposure.damage===0&&p.hull===94&&!gunWear(0,0)`));
 assert.ok(r(`hazardZones.push({name:'Ordinary field',kind:'radiation',pos:V.add(near,[6000,0,0]),r:100,dose:2});
 flight.pos=V.add(near,[6000,0,0]);tick(1);Math.abs(p.hull-92.9)<1e-10`));
});
