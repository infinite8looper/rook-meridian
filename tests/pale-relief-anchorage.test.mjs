import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function relief(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,copperSurvey:1,borderSurvey:1,port:'California Minor'});
 p.mission={source:'story',index:2,n:0,willardRevision:6,advancePaid:3000,system:p.system,step:ClassicStory[2].steps.findIndex(st=>st.kind==='cruiserRun')};
 spawnLocal();finishLaunch();const s=sunwardFlight();s.phase='relief';s.air=null;s.wait=0;s.calls=[];
 const fix=paleStationPoint(-10125,0,48685),flag=()=>returnShip('cruiser0')||world.find(e=>e.paleRepairRole==='cruiser0');
 flight.pos=V.add(defenseStation().pos,[0,1600,0]);flag().pos=V.add(flight.pos,[100,0,0]);updateSunwardFlight(.01);updateDefense(.01);updateDefense(61);
 const purge=()=>{for(const e of defenseHostiles())hurt(e,1e6,1e6);updateDefense(.01)};
 const pilotReload=()=>{save();startPilot('classic')},pose=e=>JSON.stringify([e.pos,e.vel,e.yaw,e.pitch,e.roll]);
 const order=()=>p.mission?.defense?.repairOrder||p.paleRepairs.repairOrder;
 const followSpot=i=>mountToWorld(striderSlots[i],flag().pos,V.basis(flag().yaw,flag().pitch,flag().roll),1);`);
 return run;
}

test('the victorious flagship flies under engine power to the near edge of its 500 m anchorage. One surviving cruiser takes the first seat',()=>{
 const run=relief();
 run(`hurt(returnShip('cruiser1'),1e7,1e7);flag().pos=V.add(fix,[900,0,0]);returnShip('cruiser2').pos=V.add(fix,[1200,50,400]);purge();
 var screen=returnShip('screen1');screen.vel=[4,0,0];const oldScreen=screen.pos.slice();
 for(let i=0;i<10;i++)moveDefenseShip(flag(),.1);const midPose=pose(flag()),midGap=dist(fix,flag().pos);pilotReload();`);
 assert.ok(run("order().members.join(',')==='cruiser0,cruiser2'&&!order().arrived&&step().kind==='standDown'&&pose(flag())===midPose&&midGap>500&&midGap<900"));
 run(`screen=returnShip('screen1');for(let i=0;i<500;i++)for(const e of [flag(),returnShip('cruiser2'),screen])moveDefenseShip(e,.1);`);
 assert.ok(run("order().arrived&&Math.abs(500-dist(fix,flag().pos))<.01&&!flag().cruise&&V.len(flag().vel)===0"));
 assert.ok(run("dist(returnShip('cruiser2').pos,followSpot(1))<.1&&dist(screen.pos,oldScreen)<2"),run("JSON.stringify([dist(returnShip('cruiser2').pos,followSpot(1)),dist(screen.pos,oldScreen)])"));
 run(`const moored=pose(flag());for(let i=0;i<150&&p.mission;i++){updateRadio(.5);updateDefense(.5)}
 pilotReload();const second=world.find(e=>e.paleRepairRole==='cruiser2');`);
 assert.ok(run("!p.mission&&order().arrived&&pose(flag())===moored&&dist(second.pos,followSpot(1))<.1"));
});

test('a flagship already inside the sphere holds its current position. Old repair watches keep their issued geometry',()=>{
 const run=relief();
 run(`flag().pos=V.add(fix,[0,0,140]);purge();const inside=flag().pos.slice();moveDefenseShip(flag(),.1);pilotReload();`);
 assert.ok(run("order().arrived&&order().members.length===3&&dist(inside,flag().pos)===0"));
 run(`delete defenseState().repairOrder;for(let i=0;i<300;i++)moveDefenseShip(flag(),.5);`);
 assert.ok(run("dist(flag().pos,fix)<.1"));
});
