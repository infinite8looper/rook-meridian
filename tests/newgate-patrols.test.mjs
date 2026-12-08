import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function district(){
 const {run}=game();
 run(`arrive('Manchester');const port=laneRoutePort('BPA Newgate'),state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 const cops=()=>world.filter(e=>e.newgateDuty&&!e.dead),draw=(index,initial,pos)=>
 drawNewgateWing({zone:newgateWatchZones[index],pos,arrival:initial},null,state);
 let roll=72;Math.random=()=>((roll=(Math.imul(1664525,roll)+1013904223)>>>0)/4294967296);
 flight.pos=newgateBerth(port,flight).exit.slice();`);
 return run;
}
test('the prison and the swept box use separate source encounter and relief limits',()=>{
 const run=district();
 assert.deepEqual(Array.from(run('newgateWatchZones.flatMap(z=>[z.density,z.repop,z.battle,z.relief,z.encounters[0][1]])')),[9,10,6,20,.4,5,20,4,30,.67]);
 assert.ok(run(`const z=newgateWatchZones[1];gikkaPopulationDistance(z,mountToWorld([499,499,1499],z.center,z.basis,1))===0&&
 Math.abs(gikkaPopulationDistance(z,mountToWorld([511,0,0],z.center,z.basis,1))-11)<1e-8&&
 regionalPopulationRequests(newgateWatchZones,z.center)[0].zone===z&&
 regionalPopulationRequests(newgateWatchZones,V.add(z.center,V.mul(newgateAxis,-1400)))[0].zone.role===newgateDefenders&&
 newgateWatchZones.every(z=>{const q={zone:z},s={battleCount:z.battle},spawn=()=>2;
 return drawRegionalPopulation(q,s,1,spawn)===0&&drawRegionalPopulation(q,{battleCount:0,calmAge:z.relief-.01},1,spawn)===0&&
 drawRegionalPopulation(q,{battleCount:0,calmAge:z.relief},1,spawn)===2})`));
});
test('arrival draws fitted D6 leaders and junior D5 wingmen and can admit multiple groups',()=>{
 const run=district();
 assert.ok(run(`for(let i=0;i<30&&cops().length<6;i++)draw(0,true,flight.pos);
 const groups=Map.groupBy(cops(),e=>e.patrolGroup);groups.size>=2&&[...groups.values()].every(crew=>
 [2,3].includes(crew.length)&&crew.every((e,i)=>e.pilotLevel===(i?5:6)&&e.newgateDuty===(i?'defend_job':'defend_leader_job')&&
 U.ships[e.hullIndex].registry==='Cavalier'&&e.gunLoadout.map(g=>U.guns[g].registry).join('/')==='Adv. Ripper/Adv. Ripper/Ripper'&&
 e.shieldType==='Positron'&&e.maxShield===592&&e.health===115&&e.missileStock===20&&e.disruptorStock===5&&e.mineStock===5&&e.cmStock===20&&
 !e.npcPort&&newgateLegClear(e.pos,e.wanderOrder.point)))`));
 assert.ok(run(`const officer=cops()[0];flight.pos=V.add(officer.pos,[0,25,0]);focusId=officer.id;keyFlight('KeyO',{});
 officer.scanReport.activity==='Prison defense leader · D6'&&officer.scanReport.launchers.length===2&&
 JSON.stringify(officer.scanReport.cargo)==='{}'&&cargoDemandSlot(officer)===officer.policeSlot`));
});
test('the director offers both original solo and paired D6 scout formations',()=>{
 const run=district();
 assert.ok(run(`const counts=new Set();flight.pos=newgatePass.pos.slice();
 for(let n=0;n<90&&counts.size<2;n++){const number=draw(1,true,flight.pos);if(number)counts.add(number);for(const e of cops()){if(e.pilotLevel!==6||e.newgateDuty!=='scout_job'||e.npcPort)throw Error('scout');e.dead=true}}
 counts.has(1)&&counts.has(2)`));
});
test('field-internal courses and single-seat travel respect mine triggers, board exclusions and the fighter aperture',()=>{
 const run=district();
 assert.ok(run(`const center=[12.5,.5,102.5].map(n=>n*275),cube=rift41Cube(center,0,newgateField.turns);
 const mine=mountToWorld(newgateField.stones[0].offset,center,cube.basis,137.5);
 newgateField.contains(center)&&!newgateLegClear(V.add(mine,[-250,0,0]),V.add(mine,[250,0,0]))&&newgateLegClear(newgateInner,newgateOuter)&&
 !newgateScoutLaunch({pos:newgatePass.pos,arrival:true},newgateScouts,state,[])&&
 !newgateScoutLaunch({pos:newgatePass.pos},newgateScouts,state,[port.pos])&&cops().length===0`));
 assert.ok(run(`newgateScoutLaunch({pos:newgatePass.pos},newgateScouts,state,[]);let scout=cops()[0];const bornHidden=scout.docked;
 updateNpcPort(scout,.05);worldClock+=1;updateNpcPort(scout,1);const before=JSON.stringify([scout.pos,scout.vel,scout.npcPort.age,shutterOpening(port)]);
 save();startPilot('free');scout=cops()[0];const reopened=laneRoutePort('BPA Newgate');
 const continued=JSON.stringify([scout.pos,scout.vel,scout.npcPort.age,shutterOpening(reopened)]);
 for(let n=0;n<120&&scout.npcPort;n++){worldClock+=.05;updateNpcPort(scout,.05)}
 const released=dist(scout.pos,newgateBerth(reopened,scout).exit)<.001;const exit=scout.pos.slice();
 for(let n=0;n<90;n++)flySaffronPatrol(scout,.05);
 bornHidden&&before===continued&&!scout.npcPort&&!scout.docked&&released&&dist(exit,scout.pos)>100&&JSON.stringify(scout.cargo)==='{}'`));
});
test('former airborne saves keep their original traffic until a real new visit, and the mining route stays registered',()=>{
 const run=district();
 assert.ok(run(`delete p.newgateWatchSurvey;save();startPilot('free');const legacy=!chartedNewgateWatch()&&cops().length===0;
 arrive('Leeds');arrive('Manchester');legacy&&chartedNewgateWatch()&&currentPatrolRoute('br02/bmm3')?.fleet==='ironMiner'&&
 activePatrolRoutes().every(route=>!route.newgateDuty&&!route.key.includes('/newgate/'))`));
});
test('an officer can clear A while a medium hull uses B and still waits for a fighter using A',()=>{
 const run=district();assert.ok(run(`newgateScoutLaunch({pos:newgatePass.pos},newgateScouts,state,[]);
 const officer=cops()[0];p.ship=U.ships.findIndex(h=>h.mooring==='medium');flight.sequence={port};
 const shared=portCorridorBusy(port,officer);p.ship=0;const blocked=portCorridorBusy(port,officer);
 !shared&&blocked`));
});
test('an armed officer stays on duty at low hull and escapes only after its last eligible weapon case is disabled',()=>{
 const run=district();assert.ok(run(`for(let i=0;i<30&&!cops().length;i++)draw(0,true,flight.pos);
 const e=cops()[0];p.rep[e.faction]=-60;e.health=1;
 const armed=updateNpcEscape(e,.01);
 e.fittingHealth=Object.fromEntries(npcWeaponMounts(e).map(m=>[m.key,0]));
 e.missileStock=0;const casingStillPresent=updateNpcEscape(e,.01);e.fittingHealth.launcher=0;
 !armed&&!casingStillPresent&&updateNpcEscape(e,.01)&&e.fleeing`));
});
