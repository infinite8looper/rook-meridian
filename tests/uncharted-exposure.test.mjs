import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('EW05 damage stays full to the 50 km boundary and EW06 has no corresponding dose',()=>{
 const {run}=game();
 for(const [system,rate] of [['Unknown Alpha',100],['Unknown Gamma',0]]){
  run(`arrive('${system}');`);
  assert.equal(run('environmentAt(laneRoutePort("hole:"+p.system.replace("Unknown","Omicron")).pos).sourceDamage||0'),rate);
  assert.equal(run('environmentAt(V.add(frontierPatrolAreas[p.system].center,[49999,0,0])).sourceDamage||0'),rate);
  assert.equal(run('environmentAt(V.add(frontierPatrolAreas[p.system].center,[50000,0,0])).sourceDamage||0'),0);
 }
});

test('an uncharted interceptor keeps its own fitted dose and armor through airborne Continue',()=>{
 const {run}=game();
 run(`arrive('Unknown Alpha');const point=laneRoutePort('hole:Omicron Alpha').pos.slice(),lead=()=>world.find(e=>e.frontierSlot===0);
 p.frontierPatrol={system:p.system,next:60,wait:50};const issued=buildChoirInterceptor(0,point);
 flight.pos=[-58000,2000,0];issued.fittingHealth={'1':0};const frame=issued.maxHealth,mount=npcWeaponMounts(issued)[0],scale=npcFittingConditionScale(mount);
 updateEnvironment(1);save();startPilot('free');`);
 assert.ok(run("lead().zoneExposure.damage===100&&lead().health===frame&&lead().fittingHealth['1']===0&&p.hull===100"));
 run('updateEnvironment(2);');
 assert.ok(run(`const e=lead(),fraction=300/(4000+8000+2*6752);
 Math.abs(e.health-(frame-frame*fraction/4.1084))<1e-9&&Math.abs(e.fittingHealth['0']/scale-(1-fraction))<1e-10&&e.fittingHealth['1']===0&&p.hull===100`));
 run(`save();const legacy=JSON.parse(localStorage.getItem(slotKey('free')));delete legacy.loc.zoneExposure;
 delete legacy.frontierPatrol.ships[0].zoneExposure;localStorage.setItem(slotKey('free'),JSON.stringify(legacy));startPilot('free');`);
 assert.ok(run("const h=lead().health;updateEnvironment(.5);lead().health===h&&lead().zoneExposure.damage===50"));
});
