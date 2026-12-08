'use strict';

// Ew04's trade_path still uses the patrol_path guide. It has no trade-guide
// manifest. The mixed northern and western routes can also draw a Zoner convoy.
const thetaTitan={hull:'Titan',frame:12600,armor:1.601613,shield:10127,type:'Positron',powerPlant:texasNpcPower,
 guns:[['Salamanca Mk II',4],['Salamanca 1',2]],turret:'Angelito Mk II Turret',mines:5};
const thetaCenturion={...thetaTitan,hull:'Centurion',frame:9200,armor:1.17,shield:5404,
 guns:[['Salamanca 1',2],['Angelito Mk III',4]],turret:'Angelito Mk I Turret'};
const thetaFreighter={...asterZonerFittings.freighter,powerPlant:texasNpcPower,armor:4.1084,shield:5404};
const thetaZonerEscort={...thetaFreighter,hull:'Eagle',frame:9900,armor:1.3689,guns:[['Fury 3',6]],
 turret:'Fury 2 Turret',launcher:null,noDisruptor:false};
const thetaCorsairPath={fleet:'corsair',leaderLevel:16,fitting:thetaTitan,wingFitting:thetaCenturion,
 playerSlot:[0,-50,-105],wingOffsets:[[0,0,0],[-45,0,-14],[45,0,-14],[-90,0,-26]],
 waypointRange:500,cruiseArrival:true};
const thetaCorsairPaths=[
 {...thetaCorsairPath,key:'ew04/corsairs1',name:'Mallow Fen traders',hole:'Sigma-17',mixedTrade:true,order:[1],zones:[[6027,-11895,-159,21477]]},
 {...thetaCorsairPath,key:'ew04/corsairs2',name:'Lantern west traders',hole:'Omega-41',mixedTrade:true,order:[1,2],zones:[[7525,4325,-20,10495],[-6643,8734,-92,24711]]},
 {...thetaCorsairPath,key:'ew04/corsairs3',name:'Reedmarsh traders',hole:'Omicron Gamma',order:[1],zones:[[10777,9667,3,20301]]},
 {...thetaCorsairPath,key:'ew04/corsairs4',name:'Reedmarsh raiders',patrolHole:'Omicron Gamma',closed:true,order:[1,2,3,4,5],
  zones:[[13428,19152,125,5111],[13124,14464,-143,8010],[7126,11530,-86,7234],[1677,14284,-37,6170],[5659,18647,72,12245]]}
];

const thetaPilotJobs={
 trader_job:{fit:thetaTitan,threshold:.75},freighter_job:{fit:thetaFreighter,threshold:.5},
 assault_leader_job:{fit:thetaTitan,threshold:.1},assault_job:{fit:thetaCenturion,threshold:.2}
};
function thetaDamageBreakoff(e){
 if(e.ironmereScavenger)return ironmereScavengerRetreat(e);
 if(e.saffronPatrol?.startsWith('li04/aldrin/'))return aldrinDamageBreakoff(e);
 if(e.thetaJob==='patrol_job'||e.thetaJob==='patrol_leader_job')return !!e.fittingHealth&&!npcWeaponMounts(e).length;
 const job=thetaPilotJobs[e.thetaJob];
 if(!job)return false; // The two Zoner escort jobs have zero damage threshold.
 if((e.thetaJob==='assault_leader_job'||e.thetaJob==='assault_job')&&e.fittingHealth&&!npcWeaponMounts(e).length)return true;
 if(e.thetaJob==='assault_job'){
  const lead=world.find(other=>!other.dead&&other.saffronPatrol===e.saffronPatrol&&other.patrolGroup===e.patrolGroup&&other.patrolPlace<e.patrolPlace);
  if(lead?.fleeing)return true;
 }
 const route=currentPatrolRoute(e.saffronPatrol);
 const fitted=(e.ironmereAssault||route?.patrolHole)&&route?.fitting?(e.patrolPlace&&route.wingFitting||route.fitting):job.fit;
 return fittedDamageBreakoff(e,fitted,job.threshold);
}
function thetaAssaultEnd(route){
 const target=laneRoutePort('hole:'+route.patrolHole);
 // FPatrolPath registers every fix within 5 km. Its duplicate closing point
 // has a separate index: a forward circuit passes 5 and a reverse one passes 0.
 const points=[route.guideLegs[0][0],...route.guideLegs.map(leg=>leg[1])];
 const ends=points.flatMap((point,i)=>dist(point,target.pos)<5000?[i]:[]);
 return ends[Math.floor(Math.random()*ends.length)];
}
function thetaPatrolDestination(e,route){
 const exit=route.holeFixes&&Object.keys(route.holeFixes).find(name=>route.holeFixes[name].includes(e.thetaEnd));
 const hole=exit||route.patrolHole||(!e.patrolReverse&&route.hole);
 return laneRoutePort(hole?'hole:'+hole:'Freeport 9');
}
function thetaTerminalOrder(e,route,leader,dt){
 // Every convoy member actually enters the berth or hole. Keep its order
 // independent once committed; the leader can be in the hangar by this point.
 if(!e.thetaTerminal){
  if(leader&&!leader.thetaTerminal&&!leader.npcPort&&!leader.dead)return false;
  const fix=e.patrolLeg+(e.patrolReverse?0:1),last=route.patrolHole?e.thetaEnd:e.patrolReverse?0:route.legs.length;
  if(!leader&&(fix!==last||dist(e.pos,route.guideLegs[e.patrolLeg][e.patrolReverse?0:1])>=500))return false;
  e.thetaTerminal=true;
 }
 const target=thetaPatrolDestination(e,route);
 if(!target)return false;
 flyPatrolTerminal(e,target,dt);
 return true;
}
function thetaTradeLaunch(e){
 e.patrolReverse=false;e.patrolLeg=0;e.thetaTerminal=false;e.cargo={};
}
function thetaEncounter(route,leg,state,near,exclusions,pos=flight.pos){
 const trade=!!route.hole;
 const patroller=near.some(e=>e.saffronPatrol&&e.patrolFleet!=='zoner');
 const freight=near.some(e=>e.saffronPatrol&&e.patrolFleet==='zoner');
 let fleet=route.fleet,escortLead=false,count;
 if(trade){
  // Separate encounter make_class values permit a freeholder convoy and a
  // lone Corsair trader to coexist. Try the other template if one is full.
  if(route.mixedTrade&&!freight&&(patroller||Math.random()<2/7))fleet='zoner';
  else if(patroller)return false;
  if(fleet==='zoner'){
   escortLead=Math.random()<.5;
   count=1+Number(escortLead)+Math.floor(Math.random()*3);
  }else count=1;
 }else{
  if(patroller)return false;
  count=(fleet==='hunter'?2:3)+Math.floor(Math.random()*2);
  const unlawful=fleet==='corsair';
  if(near.filter(e=>!!pirateScanGoods[e.faction]===unlawful).length+count>4)return false;
 }
 return placeSaffronWing(route,leg,state,count,exclusions,pos,fleet,escortLead);
}
