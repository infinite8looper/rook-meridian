'use strict';
function mineTargets(){return [{kind:'player',pos:flight.pos},...world.filter(e=>!e.dead&&['enemy','traffic','escort'].includes(e.kind))]}
function detonateMine(mine){if(mine.dead)return false;mine.dead=true;const spec=mine.mineSpec||Hardware.mine[0],targets=mineTargets().filter(e=>dist(e.pos,mine.pos)<spec.radius);burst(mine.pos,'#ffb15b',24,65);sound('explosion');
 for(const target of targets){const damage=spec.damage*Math.max(.35,1-dist(target.pos,mine.pos)/spec.radius);if(target.kind==='player'){takeHit(damage,'explosive');continue}if(!world.includes(target))continue;
  if(target.kind==='escort'){target.health-=damage;if(target.health<=0){target.dead=true;if(p.mission?.source==='job')failContract('Escort destroyed by mine blast.');else{buildStage(true);notify('Convoy lost. Formation checkpoint restored.')}}}
  else hurt(target,damage,damage,'explosive',mine.owner!=='npc');
 }return true;
}
function updateMine(mine,dt){mine.life-=dt;if(mine.life<=0){mine.dead=true;return}if(simTime<(mine.armedAt||0)){if(mine.vel){mine.pos=V.add(mine.pos,V.mul(mine.vel,dt));mine.vel=V.mul(mine.vel,Math.exp(-dt*2))}return}
 const spec=mine.mineSpec||Hardware.mine[0],targets=mineTargets().filter(e=>dist(e.pos,mine.pos)<240).sort((a,b)=>dist(a.pos,mine.pos)-dist(b.pos,mine.pos)),prey=targets[0];if(prey&&spec.speed){const delta=V.sub(prey.pos,mine.pos);mine.pos=V.add(mine.pos,V.mul(V.unit(delta),Math.min(V.len(delta),spec.speed*dt)))}if(mineTargets().some(e=>dist(e.pos,mine.pos)<spec.radius))detonateMine(mine);
}
