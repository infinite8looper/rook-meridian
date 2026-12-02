'use strict';
// Contract state lives on the pilot so rebuilding a system cannot reset its clock or target outcome.
function buildSpecialContract(st){const m=p.mission;if(st.kind==='contraband'){let first=null;for(let i=m.n;i<(st.count||3);i++){let pod=add('salvage','Contraband cache '+(i+1),forwardPoint(270+i*65,(i%2?1:-1)*35,10),{r:6,scale:3,mission:true,contraband:true,health:30});first=first||pod}return first}if(!['assassinate','capture'].includes(st.kind))return null;
 if(m.targetDown&&st.kind==='capture')return spawnPrisoner(m.podPosition||forwardPoint(220));
 m.remaining=m.remaining??(st.timeLimit||150);
 const leader=makeEnemy(forwardPoint(370,0,8),true,0,{enemyName:st.targetName||'Wanted flight leader'});leader.contractTarget=true;
 for(let i=0;i<2;i++){const guard=makeEnemy(forwardPoint(300+i*75,i?85:-85,15),true,i+1,{enemyName:'Target escort'});guard.contractGuard=true}
 return leader;
}
function spawnPrisoner(position){const m=p.mission;m.podPosition=position.slice();m.remaining=m.remaining??75;return add('salvage','Wanted pilot escape pod',position.slice(),{r:5,scale:3,mission:true,prisoner:true})}
function contractTargetDestroyed(e){const m=p.mission,st=step();if(!m||!e.contractTarget)return false;
 if(st?.kind==='assassinate'){progressStage();return true}
 if(st?.kind==='capture'){m.targetDown=true;m.remaining=75;const pod=spawnPrisoner(e.pos);objectiveId=focusId=pod.id;say('Target ejected. Recover the escape pod with your tractor beam before life support expires.','Ship computer');save();return true}return false;
}
function recoverPrisoner(e){const m=p.mission;if(!m||step()?.kind!=='capture'||!m.targetDown||m.prisoner||e.dead)return false;
 if(load()>=holdSize()){notify('Cargo hold full · one free unit required for prisoner');return false}
 m.prisoner=true;tractorEffect(e);e.dead=true;flight.auto=null;sound('tractor');progressStage();return true;
}
function failContract(reason,speaker='Dispatch'){if(p.mission?.source!=='job')return false;changeReputation(p.mission.employer||sys().house,-5,'Contract failed');p.mission=null;world=world.filter(e=>!e.mission);objectiveId=null;routeEnd=null;flight.auto=null;log('Contract failed · '+reason);notify('Contract failed · '+reason,5000);say(reason,speaker);save();return true}
function updateContract(dt){const m=p.mission;if(m?.source!=='job'||!['assassinate','capture'].includes(step()?.kind)||p.system!==m.system)return;
 if(!Number.isFinite(m.remaining))return;m.remaining=Math.max(0,m.remaining-dt);if(m.remaining<=0)failContract(m.targetDown?'Prisoner life support expired.':'The wanted pilot escaped the search area.');
}

function damageContraband(e,damage){if(!e?.contraband||e.dead||step()?.kind!=='contraband'||p.mission?.system!==p.system)return;e.health-=damage;if(e.health>0)return;e.dead=true;burst(e.pos,'#ffb56c',18,40);soundAt('explosion',e.pos,{size:36});progressStage()}
