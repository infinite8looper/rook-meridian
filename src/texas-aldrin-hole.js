'use strict';

// Li04 zone_pop_aldrin_hole. Its sphere overlaps the South Dallas debris,
// Guild and Xeno cylinders. The containing area and additive neighbors share one draw.
const aldrinHoleField=hudsonAreaField('Hudson jump hole',aldrinDensityZone);
const aldrinHolePopulation={...aldrinDensityZone,battle:4,relief:15,drawShips:spawnAldrinEncounter,
 encounters:[['defend',20],['assault',3],['freighter',7],['trader',23],['smuggler',2]]};
const aldrinPopulationNeighbors=texasXenoFieldNeighbors.map(zone=>zone===aldrinDensityZone?aldrinHolePopulation:zone);
const aldrinMule={hull:'Mule',frame:2200,armor:1,shield:821,type:'Molecular',guns:[['Azrael',2]],
 turret:'Zaphiel Turret',launcher:'Javelin',noDisruptor:true,powerPlant:texasNpcPower};
const aldrinGoods={
 rogue:'Artifacts|Alien Organisms|Basic Alloy|Beryllium|Boron|Cardamine|Cobalt|Construction Machinery|Consumer Goods|Copper|Diamonds|Engine Components|Fertilizer|Food Rations|Gold|H-Fuel|High-Temperature Alloy|Hydrocarbons|Luxury Consumer Goods|Luxury Food|Mining Machinery|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Polymers|Scrap Metal|Hull Panels|Light Arms|Silver|Super Alloy|Superconductors|Terraforming Gases|Toxic Waste|Gate/Lane Parts|Water'.split('|'),
 xeno:'Cobalt|Consumer Goods|Diamonds|Engine Components|Food Rations|H-Fuel|High-Temperature Alloy|Luxury Consumer Goods|Luxury Food|MOX|Niobium|Optical Chips|Optronics|Oxygen|Pharmaceuticals|Light Arms|Silver|Super Alloy|Superconductors|Gate/Lane Parts|Water'.split('|')
};
function aldrinShipFit(route,seat){
 if(seat===0&&(route.aldrinDuty==='freighter'||route.aldrinDuty==='smuggler'))return aldrinMule;
 const junior=seat>0&&!(seat===1&&route.senior);
 if(route.fleet==='hunter')return junior?texasGuildScout:texasGuildLead;
 if(route.fleet==='xeno'&&junior)return hudsonFighterFits.xeno;
 return {...dallasScouts[route.fleet][junior?3:4],powerPlant:texasNpcPower};
}
function buildAldrinPilot(route,pos,slot,seat){
 const spec=aldrinShipFit(route,seat),e=fitSaffronFighter(route.fleet,saffronFactions[route.fleet],pos,slot,spec);
 if(spec===aldrinMule)e.turretLoadout=Array(4).fill(e.turretLoadout[0]);
 e.thetaJob=route.trade?(seat?(route.senior&&seat===1?'escort_leader_job':'escort_job'):route.aldrinDuty==='smuggler'?'freighter_smuggler_job':route.aldrinDuty+'_job'):
  route.aldrinDuty+(seat?'_job':'_leader_job');
 e.patrolTargetRange=route.trade?2500:5000;
 return e;
}
function aldrinRouteKey(duty,fleet,senior){return 'li04/aldrin/'+duty+'/'+fleet+(senior?'/escort-lead':'')}
for(const [duty,fleet] of [['defend','rogue'],['defend','xeno'],['assault','hunter'],['freighter','rogue'],['trader','xeno'],['smuggler','rogue']]){
 const freight=duty==='freighter'||duty==='smuggler';
 for(const senior of freight?[false,true]:[false]){
  const key=aldrinRouteKey(duty,fleet,senior);
  texasPatrolSurvey.byKey.set(key,{key,fleet,level:4,senior,trade:freight||duty==='trader',aldrinDuty:duty,
   name:'Aldrin '+({defend:'hole watch',assault:'warrant sweep',freighter:'free freighter',smuggler:'smuggler',trader:'independent trader'})[duty],
   area:{label:aldrinHoleField.field},field:aldrinHoleField,wander:dallasWander,build:buildAldrinPilot,
   playerSlot:[0,-50,-105],wingOffsets:hudsonFighterSeats});
 }
}
function aldrinDamageBreakoff(e){
 if(e.fittingHealth&&!npcWeaponMounts(e).length)return true;
 const route=currentPatrolRoute(e.saffronPatrol);
 if(e.thetaJob==='assault_job'&&world.some(q=>!q.dead&&q.patrolGroup===e.patrolGroup&&q.patrolPlace<e.patrolPlace&&q.fleeing))return true;
 const threshold={assault_job:.2,assault_leader_job:.1,trader_job:.75,freighter_job:.5,freighter_smuggler_job:.5}[e.thetaJob];
 return !!threshold&&fittedDamageBreakoff(e,aldrinShipFit(route,e.patrolPlace),threshold);
}
function aldrinTradeOrder(route,pos){
 // All three unowned holes are usable. The Navy/Police gates reject both
 // factions at −65. Of the five working bases only Beaumont hosts the Rogues.
 const choices=['hole:Hudson','hole:New York','hole:California'];
 if(route.fleet==='rogue')choices.push('Beaumont Base');
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const nearby=choices.filter(name=>dist(laneRoutePort(name).pos,pos)<20000);
 const to=Math.random()<.5&&nearby.length?pick(nearby):pick(choices),from=pick(choices.filter(name=>name!==to));
 // FindTargetBase resolves a remote market only for type 0x40 (constructed
 // gate). Hole-to-hole uses the faction's commodity table. A trip bound for
 // Beaumont loads its selected export only when the group launches again.
 const goods=aldrinGoods[route.fleet],beaumont=to==='Beaumont Base'||from==='Beaumont Base';
 const good=pick(beaumont?CommodityMarkets.stock('Texas','Beaumont Base').filter(g=>goods.includes(g)):goods);
 return {from,to,good:to==='Beaumont Base'?null:good,returnGood:to==='Beaumont Base'?good:null};
}
function spawnAldrinEncounter(request,[duty],state){
 const fleet=duty==='defend'?(Math.random()<.33?'rogue':'xeno'):duty==='assault'?'hunter':duty==='trader'?'xeno':'rogue';
 const freight=duty==='freighter'||duty==='smuggler',senior=freight&&Math.random()<.5;
 const route=texasPatrolSurvey.byKey.get(aldrinRouteKey(duty,fleet,senior));
 const seats=freight?1+Number(senior)+Math.floor(Math.random()*3):duty==='trader'?1:2+Math.floor(Math.random()*2);
 const group=state.next;
 if(!spawnDallasWing(route,state,seats,texasBattleExclusions(),request.pos,request.arrival))return 0;
 if(route.trade){
  const members=world.filter(e=>e.saffronPatrol===route.key&&e.patrolGroup===group&&!e.dead);
  const order=aldrinTradeOrder(route,members[0].pos),basis=V.basis(members[0].yaw);
  for(const e of members){
   e.aldrinOrder={...order};
   e.wanderOrder.point=mountToWorld(saffronWingOffset(e.patrolPlace,route),e.wanderOrder.point,basis,1);
   if(!e.patrolPlace&&order.good)e.cargo={[order.good]:Math.floor(.8*U.ships[e.hullIndex].cargo)-1};
  }
 }
 return seats;
}
function flyAldrinTrade(e,lead,dt){
 if(e.npcPort){updateNpcPort(e,dt);return}
 const order=e.aldrinOrder,target=laneRoutePort(order.to);
 if(!target)return;
 if(e.wanderOrder?.point){
  if(dist(e.pos,e.wanderOrder.point)>=e.wanderOrder.range){
   updateNpcRoute(e,dt,{id:'aldrin-arrival/'+e.patrolGroup,pos:e.wanderOrder.point,r:0,offLane:true,escortCheckpoint:true});
   return;
  }
  delete e.wanderOrder;
 }
 if(lead&&lead.aldrinOrder.to===order.to&&dist(lead.pos,target.pos)>750&&dist(e.pos,target.pos)>750){
  const route=currentPatrolRoute(e.saffronPatrol),point=mountToWorld(saffronWingOffset(e.patrolPlace,route),lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
  const delta=V.sub(point,e.pos),gap=V.len(delta),avoid=gap>.01&&npcSceneryDetour(e,target,V.unit(delta),gap);
  advanceNpcCruise(e,dt,!avoid&&(lead.cruise||lead.cruiseCharge>0||gap>650));
  steerPatrol(e,avoid?V.add(e.pos,V.mul(avoid,160)):point,Math.min(e.cruise?650:220,V.len(lead.vel)+gap*.85),dt);
 }else flyPatrolTerminal(e,target,dt);
}
function launchAldrinTrader(e){
 const order=e.aldrinOrder;
 [order.from,order.to]=[order.to,order.from];[order.good,order.returnGood]=[order.returnGood,order.good];
 e.cargo=!e.patrolPlace&&order.good?{[order.good]:Math.floor(.8*U.ships[e.hullIndex].cargo)-1}:{};
}
function describeAldrinPilot(e,route){
 e.scanReport.ship=e.vesselClass;
 e.scanReport.role=({defend_leader_job:'Hole defense leader',defend_job:'Hole defense wing',assault_leader_job:'Warrant leader',
  assault_job:'Warrant wing',freighter_job:'Rogue freighter',freighter_smuggler_job:'Rogue smuggler',trader_job:'Independent trader',
  escort_leader_job:'Escort leader',escort_job:'Trade escort'})[e.thetaJob];
 if(e.aldrinOrder)e.scanReport.destination=laneRoutePort(e.aldrinOrder.to)?.name;
 e.scanReport.activity=e.npcPort?'Berth · '+e.npcPort.phase:route.trade?'Trading':'Wandering patrol';
}
