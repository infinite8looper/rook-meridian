import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`arrive('Manchester');const lane=ironmereTradeLanes[0],port=laneRoutePort(lane.from);
 const state=p.saffronPatrols={system:p.system,next:0,wait:{}};
 const carriers=()=>world.filter(e=>!e.dead&&e.hudsonOrder?.job==='freighter');
 const route=ironmereCommercialRoute(lane,'ironmereCourier',1,false,'freighter');`);
 return run;
}

test('five D4 freight tickets use the local companies, the published 5:5 permutations and the correct escort grades',()=>{
 const r=pilot();
 assert.deepEqual(Array.from(r('ironmereFreighterMix.map(a=>a.join())')),['33,33,33,0,0','40,0,40,0,20','33,33,33,0,0','31,22,31,0,16','40,0,40,0,20']);
 assert.ok(r(`const fleet=draw=>{const a=[0,draw,0,.999];Math.random=()=>a.shift();return ironmereLaneManifest(ironmereLaneZones[0],lane,'freighter')};
 const single=fleet(.49999),pair=fleet(.5);
 single.route.carriers===1&&single.count===4&&pair.route.carriers===2&&pair.count===5&&
 pair.route.wingOffsets[1].join()==='-45,0,-14'&&single.route.playerSlot.join()==='0,-50,-105'&&
 [0,1,2,3].map(n=>ironmereTradeShip(single.route,[0,0,0],n,n).npcHull.registry).join()==='Clydesdale,Startracker,Starflier,Starflier'&&
 [0,1,2,3,4].map(n=>ironmereTradeShip(pair.route,[0,0,0],n,n).npcHull.registry).join()==='Clydesdale,Clydesdale,Startracker,Startracker,Startracker'`));
});

test('a singleton uses the small internal bay only on a normal heartbeat within 2700 m and keeps its outward manifest across Continue',()=>{
 const r=pilot();
 assert.ok(r(`const near={pos:V.add(port.pos,[0,2700,0]),arrival:false},group=ironmereDockArrival(near,route,[]);
 group?.dock===port&&group.slot==null&&!ironmereDockArrival({...near,pos:V.add(port.pos,[0,2700.01,0])},route,[])&&
 !ironmereDockArrival({...near,arrival:true},route,[])&&!ironmereDockArrival(near,route,[port.pos])`));
 assert.ok(r(`const e=createSaffronPatroller(route,route.fleet,60,60,0,0,false,port.pos.slice());
 e.hudsonOrder={stops:[lane.from,lane.to],leg:0,end:lane.to,grade:4,job:'freighter',freight:{from:lane.from,to:'New London',good:'Water',back:null}};
 e.cargo={Water:99};ironmereLaunchFromPort(e,group);
 flight.pos=near.pos;save();startPilot('free');const restored=carriers()[0];
 restored.docked&&restored.npcPort.phase==='launchqueue'&&restored.hudsonOrder.moor==null&&restored.cargo.Water===99`));
 assert.ok(r(`updateNpcPort(restored,.01);restored.npcPort.phase==='launch'&&!restored.docked&&restored.hudsonOrder.end===lane.to&&
 restored.cargo.Water===99&&npcWeaponMounts(restored).length===7`));
});

test('normal lane population carries a 99-unit market load, restores per-ship holds, and leaves earlier airborne tickets intact',()=>{
 const r=pilot();
 assert.ok(r(`const zone=ironmereLaneZones[0],request={zone,pos:zone.center,arrival:false};flight.pos=zone.center;
 Math.random=seeded('Clydesdale cargo');delete p.ironmereLightFreightSurvey;
 for(let i=0;i<25;i++)drawIronmereLaneTraffic(request,state);!carriers().length`));
 assert.ok(r(`for(const q of world.filter(q=>q.saffronPatrol))q.dead=true;
 p.ironmereLightFreightSurvey=1;let selected;
 for(let i=0;i<150&&!selected;i++){
  drawIronmereLaneTraffic(request,state);selected=carriers().find(q=>Object.values(q.cargo)[0]===99);
  if(!selected)for(const q of world.filter(q=>q.saffronPatrol))q.dead=true;
 }
 const first=selected.patrolSlot,commodity=Object.keys(selected.cargo)[0];
 selected.cargo[commodity]-=3;const laneAge=selected.npcLane.age,pose=JSON.stringify([selected.pos,selected.vel,selected.hudsonOrder]);
 save();startPilot('free');const same=carriers().find(q=>q.patrolSlot===first);
 same.npcLane.age===laneAge&&same.cargo[commodity]===96&&JSON.stringify([same.pos,same.vel,same.hudsonOrder])===pose`));
});

test('an airborne pilot with only the medium-transport chart resumes the same crew until the next sector visit',()=>{
 const r=pilot();
 assert.ok(r(`delete p.ironmereLightFreightSurvey;
 const heavy=ironmereCommercialRoute(lane,'ironGateway',1,false),old=createSaffronPatroller(heavy,'ironGateway',25,25,0,0,false,[150,200,350]);
 old.hudsonOrder={stops:[lane.from,lane.to],leg:0,end:lane.to,grade:4,job:'transport',freight:{good:'Water',back:null}};
 old.cargo={Water:3021};save();startPilot('free');
 const kept=world.find(q=>q.patrolSlot===25);
 !p.ironmereLightFreightSurvey&&p.ironmereCommercialSurvey===1&&kept.cargo.Water===3021&&kept.pos.join()==='150,200,350'`));
 assert.ok(r(`arrive('New London');arrive('Manchester');p.ironmereLightFreightSurvey===1`));
});
