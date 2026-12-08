'use strict';

// Each string follows the ship list in its M04 MsnFormation. Reinforcements
// keep their own pilot grades even when their colors match the first flight.
const cordonGrades={Kite:'mdmee',Red:'mde',Blue:'mde',Gold:'dme',
 'Gold reserve':'dmeee','Red reserve':'dddddd','Blue reserve':'dddddd'};
const cordonRotations={Kite:[.453,.0039,.8914,-.0098],Red:[.9712,.0753,-.2249,.0205],
 Blue:[.8943,-.0009,-.4474,-.002],Gold:[.7519,-.003,.6593,.0004]};
const cordonSeats=[[0,0,0],[-45,0,14],[45,0,14],[-90,0,26],[90,0,26],[-135,0,40]];
function issueCordonFighter(code){
 const grade={e:'easy',m:'medium',d:'difficult'}[code],easy=grade==='easy',hard=grade==='difficult';
 const factor=prefs.difficulty==='Cadet'?.68:prefs.difficulty==='Ace'?1.35:1;
 const health=1600*(hard?1.3689:1.17)*.15*factor,shield=(hard?1124:821)*.15*factor;
 const gun=name=>U.guns.findIndex(g=>g.registry===name);
 const guns=['Vengeance Mk I','Vengeance Mk I','Magma Hammer Mk I',easy?'Lavablade Mk II':'Lavablade Mk III'].map(gun);
 const interval=60*(.5+Math.random());
 return {...patrolDefenderAirframe(4,easy?0:1),health,maxHealth:health,shield,maxShield:shield,shieldRegen:.15,shieldType:'graviton',
  gunLoadout:guns,gunSlots:4,gunIndex:guns[0],turretLoadout:easy?[]:[gun('Lavablade Mk I Turret')],
  launcherIndex:U.secondaries.findIndex(w=>w.registry==='Javelin'),missileStock:2,disruptorStock:0,
  ...(easy?{}:{cmStock:20}),cargo:{},cordonFit:{grade,field:{},rail:{interval,delay:Math.random()*interval}}};
}
function cordonTarget(e,s){
 // basic_job_formation_no_flee searches fighters first and any vessel last,
 // both within 5 km. Its player clamp has a preferred minimum and a soft
 // maximum: a lone available pilot remains eligible above the upper bound.
 if(e.academyWing)return academyFighterTarget(e,s);
 if(!s.pursuit||!isHostile(e))return null;
 const reserve=e.cordonWing.includes('reserve'),reforming=s.lost.includes('flag');
 const mayAttackKade=e.cordonFit.afterRegroup||!reforming&&!reserve&&(!s.larchAllied||e.cordonFit.afterAttack);
 const fighters=[],capitals=[];
 const inRange=q=>dist(e.pos,q.pos)<=5000;
 if(inRange(flight))fighters.push(flight);
 for(const q of world){
  if(q.dead||q.docked||!q.escapeRole||q.blockadeFoe)continue;
  if(q.escapeRole==='kade'){if(mayAttackKade&&inRange(q))fighters.push(q);continue}
  if(!s.larchAllied&&!reserve&&e.cordonWing!=='Gold')continue;
  if(reforming&&(q.larchFit?.ward||q.escapeRole.startsWith('flank')))continue;
  if(inRange(q))(q.capital?capitals:fighters).push(q);
 }
 const candidates=fighters.length?fighters:capitals;
 const expanded=s.reserves?.some(name=>name.includes('reserve'));
 return choosePatrolTarget(e,candidates,expanded?3:2,expanded?6:3);
}
function choosePatrolTarget(e,candidates,minimum,maximum){
 if(!candidates.length){delete e.cordonFit.target;return null}
 const key=q=>q===flight?'pilot':q.escapeRole||q.outlawRole||q.name;
 let previous=candidates.find(q=>key(q)===e.cordonFit.target),selected;
 if(candidates[0]===flight){
  const pursuing=world.reduce((n,q)=>n+Number(!q.dead&&!q.docked&&q.cordonFit?.target==='pilot'),0);
  if(pursuing<minimum)selected=flight;
  else if(pursuing>maximum&&candidates.length>1){candidates.shift();if(previous===flight)previous=null}
 }
 selected??=previous||candidates[Math.floor(Math.random()*candidates.length)];
 e.cordonFit.target=key(selected);
 return selected;
}
function updateCordonFighter(e,dt){
 if(e.dead||e.docked)return;
 const fit=e.cordonFit;
 fit.rail.delay=Math.max(0,fit.rail.delay-dt);
 collapseNpcField(e,fit.field);rechargeNpcField(e,fit.field,e.shieldRegen,dt);
 if(fit.grade!=='easy')updateNpcCountermeasures(e,dt);
 if(e.collectorWing){
  const s=p.mission?.outlaw;
  if(s?.collector?.attack&&!(e.collectorWing==='reserve2'&&s.age<s.collector.attackAt+15)&&!e.cruise&&!e.npcLane&&fit.rail.delay<=0){
   const target=collectorFighterTarget(e,s);if(target)fireDefenderRail(e,target,1000,Math.PI/8);
  }
  return;
 }
 if(!e.escapeRole||!step()?.escapeFlight||e.cruise||e.npcLane||fit.rail.delay>0)return;
 const s=escapeState();
 if(!isHostile(e)||s.phase==='launch'&&!s.pursuit||e.cordonWing==='Kite'&&s.orbitAge<16)return;
 if(!e.aggressed&&(e.cordonWing==='Red'&&s.orbitAge<60||e.cordonWing==='Blue'&&s.orbitAge<90))return;
 if(e.academyWing&&s.phase==='academy')return;
 const target=cordonTarget(e,s);
 if(target)fireDefenderRail(e,target,fit.grade==='ace'?2000:1000,fit.grade==='ace'?Math.PI/12:Math.PI/8);
}
// Active GotoShip / StayInRange orders from the cordon: the two reserve
// sections each have a leader. A destroyed guide cannot be a waypoint.
function cordonCourse(e,s,dt){
 if(!e.cordonWing||!e.cordonFit)return false;
 const wing=e.cordonWing,reserve=wing.endsWith(' reserve'),slot=e.passSlot;
 if(wing==='Gold'||wing==='Gold reserve')return false;
 const formed=s.phase!=='launch'&&s.sawFlag,regroup=s.lost.includes('flag');
 const section=reserve||wing==='Kite'&&formed,leaderSlot=section?slot-slot%3:0;
 const extended=reserve||regroup||wing==='Red'||wing==='Blue';
 let guide=null,anchor=null,radius=5000,approach=1000;
 if(reserve){guide=anchor=escapeShip('cruiser0');radius=3000}
 else if(regroup){
  guide=escapeShip(wing==='Kite'?'cruiser0':wing==='Red'?'lambda0':'lambda1');
  anchor=escapeShip(wing==='Kite'?'screen3':'screen2');radius=2000;approach=100;
 }else if(wing==='Kite')anchor=escapeShip('screen3');
 else{guide=flight;anchor=escapeShip(wing==='Red'?'flag':'screen2');if(wing==='Blue')radius=2000}
 const state=e.cordonFit,order=regroup?'regroup':'first';
 if(extended&&guide&&state.arrived!==order){
  if(slot!==leaderSlot){
   const leader=escapeShip(wing+leaderSlot);
   if(leader&&leader.cordonFit.arrived!==order){
    const [x,y,z]=cordonSeats[slot-leaderSlot];
    depotCourse(e,mountToWorld([-x,y,-z],leader.pos,V.basis(leader.yaw,leader.pitch,leader.roll),1),320,dt);return true;
   }
  }
  if(dist(e.pos,guide.pos)>approach){depotCourse(e,guide.pos,320,dt);return true}
  state.arrived=order;
 }
 if(anchor&&dist(e.pos,anchor.pos)>radius){depotCourse(e,anchor.pos,320,dt);return true}
 return false;
}
