import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function signedFlight(category){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');p.port='Manhattan';spawnLocal();mode='station';lastPortTab='dispatch';
 let selected=-1;
 for(let n=0;n<150&&selected<0;n++){
  p.dispatchRefresh=n;
  selected=terminalJobs().findIndex(j=>j.system===p.system&&j.terminalType===${JSON.stringify(category)}&&(j.terminalType!=='ships'||j.backup&&j.steps[0].terminalSupport.count>=2&&j.steps[0].terminalSupport.arrivals[0]<=1));
 }
 if(selected<0)throw Error('Missing posting');
 doAction('takeposting:'+selected);finishApproach();
 const cash=p.credits,fee=p.mission.def.reward;
 function shootCase(e,shooter,player){
  const index=U.guns.findIndex(g=>g.kind==='laser'&&g.damage>10&&!g.turret),spec=U.guns[index],dir=[0,0,1];let shots=0;
  while(!e.dead&&shots++<200){
   const from=V.add(e.pos,[0,0,-60]);
   launchBolt(from,V.mul(dir,800),{who:player?'player':'enemy',source:shooter?.id,weaponIndex:index,weaponKind:spec.kind,damage:spec.damage,shieldDamage:spec.shieldDamage});
   updateProjectile(bolts.at(-1),.12);
  }
  if(!e.dead)throw Error('No physical loss for '+e.name);
 }`);
 return run;
}

test('incoming fire records a lost employer wingman and Continue restores only the surviving seat',()=>{
 const run=signedFlight('ships');
 run(`flight.pos=obj().pos.slice();updateBounty(.02);updateBounty(1.01);
 const ally=world.find(e=>e.terminalSupportSlot===1),survivor=world.find(e=>e.terminalSupportSlot===0),foe=world.find(e=>e.bountySlot===0);
 const savedHull=survivor.health,priorShield=survivor.shield;
 launchBolt(V.add(survivor.pos,[0,0,-60]),[0,0,800],{who:'enemy',source:foe.id,weaponKind:'laser',damage:3,shieldDamage:4});
 updateProjectile(bolts.at(-1),.12);
 const savedShield=survivor.shield;if(savedShield>=priorShield||survivor.health!==savedHull)throw Error('Fitted shield bypassed');
 shootCase(ally,foe,false);save();doAction('slot:classic');`);
 assert.ok(run("p.mission.bounty.support.ships[1]?.down&&!world.some(e=>e.terminalSupportSlot===1&&!e.dead)&&world.find(e=>e.terminalSupportSlot===0).health===savedHull&&world.find(e=>e.terminalSupportSlot===0).shield===savedShield&&p.credits===cash"));
});

for(const player of [false,true])test('loose terminal contraband '+(player?'pays for the pilot’s final shot':'fails without payment when a hostile destroys it'),()=>{
 const run=signedFlight('destroy');
 run(`flight.pos=obj().pos.slice();updateDisposal(.02);updateDisposal(64);
 flight.pos=obj().pos.slice();updateDisposal(.02);
 const carrier=disposalShip('carrier'),picket=disposalShip('picket0');shootCase(carrier,null,true);
 const goods=disposalLoose()[0];if(!goods?.criticalId||cash!==p.credits)throw Error('Premature payment');
 flight.pos=V.add(goods.pos,[120,0,0]);shootCase(goods,picket,${player});`);
 assert.ok(run('p.mission.terminalClosing&&p.credits===cash'));run('updateRadio(5.002)');
 assert.equal(run('!!p.mission'),false);
 assert.equal(run('p.credits-cash'),player?run('fee'):0);
 assert.equal(run('p.contracts'),player?1:0);
});
