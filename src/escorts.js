'use strict';
// The Register's raiders carry each chapter's own guns, up to six times what
// they had over Colorado. The ship they are after is built to last about as long.
const registerEscortHull={8:450,10:900,11:450,12:950};
function escortHull(){const m=p.mission;return p.slot==='register'&&m?.source==='story'&&registerEscortHull[m.index]||150}
function escortState(){const m=p.mission;if(!m)return {health:150,maxHealth:150,progress:0};const key=m.step+':'+m.n,hull=escortHull();
 if(m.escortState?.key!==key)m.escortState={key,health:hull,maxHealth:hull,progress:0};
 // Older saves counted every hull out of 150.
 else if(m.escortState.maxHealth!==hull){m.escortState.health*=hull/(m.escortState.maxHealth||150);m.escortState.maxHealth=hull}
 return m.escortState}
function rememberEscort(e){if(!e.mission||step()?.kind!=='escort')return;Object.assign(escortState(),{health:e.health,progress:e.progress})}
function damageEscort(e,damage,shieldDamage=damage,kind,player=false,mount=null,point=null,projectile=null){
 if(!e||e.dead||e.docked||!world.includes(e))return false;
 if(e.freightSlot!==undefined&&p.mission?.convoy?.breakups?.[e.freightSlot]!=null)return true;
 if(projectile?.exposedBlast&&!projectile.exposedBlast()&&!(damage>0))return false;
 if(mount&&e.depotTube)damage=hitNpcFitting(e,mount,damage,point,player);
 if((e.rescueDeflector||e.terminalSupportSlot!=null||projectile?.guidedExplosion)&&e.shield>0){
  const incoming=shieldDamage*shieldFactor(e.shieldType,kind),absorbed=Math.min(e.shield,incoming);
  e.shield-=absorbed;damage*=incoming>0?1-absorbed/incoming:1;
 }
 // The opening convoy's flagship can limp to Foundry after the ambush.
 let hullFloor=e.freightSlot===0&&!player?Math.min(e.health,e.maxHealth*.09):0;
 if(e.bomber!==undefined&&p.mission?.assault?.rally?.wings?.support&&!player)hullFloor=Math.min(e.health,e.maxHealth*.9);
 if(e.prisonTransport&&p.mission?.foundryRevision>=5&&!player){
  // Preserve the approach until Rook gets the mayday. Under attack the
  // pressure hull can fall through the original 4% and 2% distress marks.
  const minimum=(p.mission.rescueEngaged||e.awaitingRepair) ? .005 : .05;
  hullFloor=Math.min(e.health,e.maxHealth*minimum);
 }
 e.health=Math.max(hullFloor,e.health-damage);
 if(e.strikeRole==='support'){(p.mission.strike.ships.support??={}).health=e.health}else if(e.courierRole)(p.mission.courier.hulls??={})[e.courierRole]=e.health;else if(e.bomber!==undefined)p.mission.assault.bomberHull[e.bomber]=e.health;else if(e.freightSlot!==undefined)p.mission.convoy.hulls[e.freightSlot]=e.health;else if(e.rescue)p.mission.rescueHull=e.health;else rememberEscort(e);if(e.health>0){effect3D('shield',e.pos,10);return true}
 if(e.freightPods&&e.freightSlot!==undefined){igniteFoundryTransport(e);return true}
 e.dead=true;effect3D('detonation',e.pos,45);burst(e.pos,'#ff9a4c',24,50);soundAt('explosion',e.pos,{size:45});
 if(e.registerLead&&registerReceptionLeg()){retryRegisterFleet(e);return true}
 if(e.terminalSupportSlot!=null){loseTerminalSupport(e);save();return true}
 if(depotRallyLoss(e))return true;
 if(e.strikeRole==='support'){failContract(e.name+' was lost before clearance.');return true}
 if(e.courierRole){failContract('The courier service lost a ship assigned to the transfer.');return true}
 if(e.reliefShip){p.platformHearing.outcome='lost';failContract('The stranded ship was destroyed.');return true}
 if(e.boardHauler||e.boardTender){failContract('The escorted freighter was destroyed.');return true}
 if(e.patrolRole){patrolLoss(e);return true}
 if(e.freightSlot!==undefined){loseFoundryShip(e);return true}
 if(e.rescue){resetRescue();return true}
 if(e.mission&&step()?.kind==='escort'){
  if(p.mission.source==='job')failContract('The escorted ship was destroyed.');
  else{delete p.mission.escortState;buildStage(true);notify(waterLeg(p.mission)?'Tender lost · Escort restored · R to target its attacker':e.registerLead?e.name+' lost. Formation checkpoint restored.':'Convoy lost. Formation checkpoint restored.');save()}
 }
 return true;
}
