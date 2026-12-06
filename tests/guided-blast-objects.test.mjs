import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function range(chart=false){
 const {run}=game();
 run(chart?"arrive('Kepler')":"world=[]");
 run(`mode='flight';p.port=null;p.mission=null;flight.pos=[0,5000,0];
 const round=(name,pos,scale=1)=>{
  const i=U.secondaries.findIndex(s=>s.registry===name),s=U.secondaries[i];
  return {who:'player',missileIndex:i,missileModel:true,weaponKind:'explosive',pos:pos.slice(),vel:[0,0,1],
   ttl:1,age:0,damage:s.damage*scale,shieldDamage:s.shieldDamage*scale};
 };
 const boom=(name,pos,target,scale)=>applyProjectileImpact(round(name,pos,scale),target?{entity:target,point:pos}:null);
 const surface=(e)=>{
  let point;const face=(mesh,pos,basis,scale)=>{point??=mountToWorld(Array.from(mesh.p.slice(0,3)),pos,basis,scale)};
  if(e.kind==='wreck')derelictSurface(e,face);else visitGuidedFuseBody(e,face,()=>{});
  return point;
 };`);
 return run;
}

test('a missile damages the retail shell independently of stack size and restores the remaining shell and contents',()=>{
 const run=range();
 run(`const at=[10,0,0],pod=(good,n,d=0)=>add('salvage',good,[10+d,0,0],{r:2,scale:1,good,amount:n});
 const water=pod('Water',27),toxic=pod('Toxic Waste',2),mox=pod('MOX',7),outside=pod('MOX',3,400);
 const repair=repairSupplyCanister('bats',3,at),caseId=add('salvage','Sealed MOX',at,{mission:true,good:'MOX',amount:3,r:2});
 boom('Eraser',at,water);const waterHP=water.blastHitPoints,weak=toxic.blastHitPoints;
 const same=!caseId.dead&&caseId.blastHitPoints===undefined&&outside.blastHitPoints===undefined&&
  repair.blastHitPoints===waterHP&&mox.blastHitPoints===weak;
 startPilot('free');const restored=world.find(e=>e.good==='Water'&&e.amount===27);
 const reloaded=restored.blastHitPoints;boom('Eraser',restored.pos);
 startPilot('free');`);
 assert.ok(run('same&&Math.abs(waterHP-233.700001)<1e-8&&Math.abs(weak-8.700001)<1e-8&&reloaded===waterHP'));
 assert.ok(run("world.some(e=>e.good==='Water'&&e.amount===27&&Math.abs(e.blastHitPoints-217.400002)<1e-8)"));
 assert.ok(run("!world.some(e=>e.good==='Toxic Waste')&&world.filter(e=>e.good==='MOX').length===1"));
});

test('a doomed hauling prize releases its persistent owner and never credits the pilot',()=>{
 const run=range();
 run(`arrive('Omega-11');p.furnaceDiamonds={blastProbe:[123,0,456]};
 const diamond=spawnFurnaceDiamond('blastProbe',[123,0,456]);
 flight.pos=V.add(diamond.pos,[0,0,100]);const stored=p.cargo.Diamonds||0;
 startSalvageTractor(diamond);updateSalvageTractor(.3);
 boom('Eraser',diamond.pos,diamond);startPilot('free');const live=world.find(e=>e.furnaceVein==='blastProbe');
 const resumed=live.blastHitPoints<250&&flight.tractorTargets.has(live);
 boom('Javelin',live.pos,live);updateSalvageTractor(2);
 const released=!flight.tractorTargets.has(live)&&!p.furnaceDiamonds.blastProbe;
 startPilot('free');`);
 assert.ok(run("resumed&&released&&!world.some(e=>e.furnaceVein==='blastProbe')&&(p.cargo.Diamonds||0)===stored"));
});

test('the native ring bore passes a blast while its casing loses one shield yield',()=>{
 const run=range(true);
 run(`const ring=world.find(e=>e.kind==='lane'),inside=ring.pos.slice(),rim=surface(ring);
 boom('Javelin',inside);const bore=ring.laneHull;
 boom('Javelin',rim,ring);const direct=ring.laneHull;
 boom('Javelin',rim);const collateral=ring.laneHull;
 save();startPilot('free');const restored=world.find(e=>e.kind==='lane'&&dist(e.pos,inside)<.001);`);
 assert.ok(run("bore==null&&Math.abs(180-direct-round('Javelin',rim).shieldDamage)<1e-7&&Math.abs((180-direct)-(direct-collateral))<1e-7&&restored.laneHull===collateral"));
});

test('the native battery receives physical hull damage, the port responds, and only the source-fused wreck releases freight',()=>{
 const run=range(true);
 run(`const picket=world.find(e=>e.shelfBattery),wreck=world.find(e=>e.kind==='wreck'),port=laneRoutePort('Ames Research Station');
 const hp=picket.health,fix=surface(picket),amount=round('Javelin',fix).damage;
 const sourceName=picket.name;boom('Javelin',fix,picket);const after=picket.health;
 boom('Javelin',surface(port));const anger=port.aggressed;
 const pods=()=>world.filter(e=>e.burialSlot!==undefined&&!e.dead);
 const before=pods().length;boom('Javelin',surface(wreck));const afterPods=pods().length;
 boom('Javelin',surface(wreck));save();startPilot('free');`);
 assert.ok(run('Math.abs(hp-after-amount)<1e-7&&p.shelfBatteries[sourceName].health===after&&anger'));
 assert.ok(run('before===0&&afterPods===2&&pods().length===2&&pods().every(e=>e.blastHitPoints===undefined)'));
});

test('deployed cartridges react to blast while field objects, script-owned bodies and newly ejected loot keep their own rules',()=>{
 const run=range();
 run(`const at=[0,0,0],mineSpec=Hardware.mine.find(q=>q.cartridge);
 const mine=add('mine','Deployed',[12,0,0],{r:1,mineSpec,owner:'npc'}),
 flare=add('decoy','Ejected',[-12,0,0],{r:1,flareSpec:{cartridge:'test'}}),
 rock=add('rock','Medium field rock',at,{r:6,scale:4,model:1,hp:22}),
 field=add('hazard','Abandoned field mine',at,{r:3,hazardType:'minefield',health:20}),
 scripted=add('salvage','Warrant',at,{warrantDrum:true,mission:true,health:20,r:2});
 const spec=round('Javelin',at),contacts=world.slice(),arrived=add('salvage','New Water',[-12,0,0],{good:'Water',amount:7,r:2});
 spec.id=flare.id;guidedBlastObjects(spec,at,null,contacts);
 const filtered=mine.dead&&!flare.dead&&arrived.blastHitPoints===undefined&&scripted.health===20;
 boom('Javelin',at,rock);boom('Javelin',at,field);`);
 assert.ok(run('filtered&&flare.dead&&rock.hp===22&&field.health===20&&!field.dead'));
});
