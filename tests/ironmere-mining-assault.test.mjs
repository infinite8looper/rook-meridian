import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function miningVisit(){
 const {run}=game();
 run(`arrive('Manchester');const [moor,core]=ironmereMiningAssaultZones;
 const state=p.saffronPatrols={system:p.system,next:0,wait:{},cedarHeartbeat:2.2};
 Math.random=seeded('Ironmere mining patrols');`);
 return run;
}

test('the two mining areas pay five assault tickets each with separate company pools',()=>{
 const r=miningVisit();
 assert.deepEqual(JSON.parse(r(`JSON.stringify([moor,core].map(z=>{
  const sum=z.weights.reduce((a,b)=>a+b,0);
  return [sum,Array.from({length:sum},(_,i)=>ironmereTradeTicket(z,i+.5)).filter(k=>k==='assault').length,
   z.density,z.battle,z.repop,z.relief];
 }))`)),[[83,5,6,4,17,30],[84,5,6,4,17,30]]);
 assert.deepEqual(Array.from(r(`const pick=(z,fraction)=>{Math.random=()=>fraction;return ironmereAreaAssaultRoute(z).fleet};
 [pick(moor,.359999),pick(moor,.36),pick(core,.99)]`)),['ironBmm','ironIndependent','ironBmm']);
 assert.ok(r(`regionalPopulationRequests(ironmereLiveLaneZones(),moor.center).some(x=>x.zone===core)&&
  [-3001,-2999].every(d=>(gikkaPopulationDistance(moor,V.add(moor.center,[d,0,0]))<0)===(d===-2999))&&
  Math.abs(gikkaPopulationDistance(core,V.add(core.center,V.mul(core.basis[0],10005)))-5)<1e-6`));
});

test('ordinary mining draws supply both grades of each corporate fitting and both formation sizes',()=>{
 const r=miningVisit();
 const observed=JSON.parse(r(`const seen=new Set(),sizes=new Set();let valid=true;
 for(const zone of [moor,core]){
  flight.pos=zone.center.slice();
  for(let n=0;n<350;n++){
   world=world.filter(e=>!e.ironmereAssault&&!e.ironmereScavenger);
   const count=drawNewgateTraffic({pos:flight.pos,zone,arrival:true},state,1);
   if(!count)continue;
   const ships=world.filter(e=>e.ironmereAssault);
   if(!ships.length)continue;
   for(const [seat,e] of ships.entries()){
    const company=e.faction===greyhavenMineOwner;
    const guns=npcWeaponMounts(e).map(m=>U.guns[m.index].registry);
    valid&&=[3,4].includes(count)&&ships.length===count&&(!seat||e.patrolGroup===ships[0].patrolGroup)&&
     !e.ironmereHunter&&(company||zone===moor)&&e.pilotLevel===(seat?4:5)&&e.thetaJob===(seat?'assault_job':'assault_leader_job')&&
     e.shieldType===(company?'Graviton':'Positron')&&npcHullSpec(e).registry==='Startracker'&&
     guns.join('/')===(company?'Flashpoint/Flashpoint/Heavy Starbeam':'Vampire 1/Vampire 1/Masterthief 2')&&
     !npcLauncherMounts(e).length&&!e.mineStock&&e.cmStock===20&&!Object.keys(e.cargo).length;
   }
   seen.add(zone.id+'/'+ships[0].patrolFleet);sizes.add(count);
  }
 }
 JSON.stringify({seen:[...seen].sort(),sizes:[...sizes].sort(),valid})`));
 assert.deepEqual(observed,{seen:['miners/ironBmm','miners/ironIndependent','mining/ironBmm'],sizes:[3,4],valid:true});
});

test('paid battles and cold legacy visits preserve the population they started with',()=>{
 const r=miningVisit();
 assert.ok(r(`flight.pos=moor.center.slice();delete p.ironmereMiningAssaultSurvey;save();startPilot('free');
 const kept=!ironmereLiveLaneZones().includes(moor)&&ironmereTradeTicket(core,12)===null;
 arrive('Leeds');arrive('Manchester');flight.pos=moor.center.slice();
 p.mission={source:'job',system:p.system,step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
 kept&&ironmereLiveLaneZones().includes(moor)&&Array.from({length:40},()=>drawNewgateTraffic({pos:flight.pos,zone:moor,arrival:true},state,1)).every(n=>n===0)`));
});
