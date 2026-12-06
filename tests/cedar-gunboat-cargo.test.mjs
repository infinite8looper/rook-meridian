import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function compoundFlight(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:8,system:'Tohoku',port:null,
  mission:{source:'story',index:8,step:2,n:0,system:'Tohoku',archRevision:2}});
  spawnLocal();enterFlight();
  const fly=frames=>{for(let i=0;i<frames;i++){if(radio)radio.time=0;updateFlight(.05)}};
  flight.pos=V.add(laneRoutePort('Ryuku Base').pos,[0,1100,0]);fly(44);
  flight.pos=V.add(archPort().pos,[-14749,0,0]);fly(2);
  for(const scout of archActors('advance'))hurt(scout,2000,2000,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  fly(2);
  const midwatch=()=>expeditionShip('gunship'),finch=()=>expeditionShip('escortCruiser');
  const inspect=e=>{flight.pos=V.add(e.pos,[0,450,0]);focusId=e.id;keyFlight('KeyO',{})};
  const reload=()=>{save();startPilot('classic')};
  const fuel=()=>world.filter(e=>!e.dead&&e.kind==='salvage'&&e.good==='H-Fuel');
 `);
 return run;
}

test('the two compound escorts have their mission manifests and carry no guided launchers',()=>{
 const run=compoundFlight();
 run(`const gunboat=midwatch(),cruiser=finch();
  inspect(gunboat);inspect(cruiser);
  const guidedFromEscorts=new Set();
  function watch(e){
   flight.pos=V.add(e.pos,[0,450,0]);
   for(let i=0;i<115;i++){
    fly(1);
    for(const b of bolts)if((b.source===gunboat.id||b.source===cruiser.id)&&b.warhead)guidedFromEscorts.add(b);
   }
  }
  watch(gunboat);watch(cruiser);`);
 assert.ok(run("gunboat.pilotLevel===12&&cruiser.pilotLevel===14&&gunboat.scanReport.cargo['H-Fuel']===50&&Object.keys(cruiser.scanReport.cargo).length===0"));
 assert.ok(run("Object.keys(gunboat.scanReport.cargo).length===1"));
 assert.ok(run("npcLauncherMounts(gunboat,true).length===0&&npcLauncherMounts(cruiser,true).length===0&&npcLauncherMounts(expeditionShip('capital')).length===2"));
 assert.equal(run('guidedFromEscorts.size'),0);
});

test('the compound gunboat hold follows its saved amount through a player-led kill, partial tractor and reload',()=>{
 const run=compoundFlight();
 run(`inspect(midwatch());midwatch().cargo['H-Fuel']=17;reload();inspect(midwatch());
  const savedCount=midwatch().scanReport.cargo['H-Fuel'];p.cargo={Water:holdSize()-4};p.credits=500000;
  Math.random=()=>.999;const defender=midwatch();defender.shield=0;
  hurt(defender,defender.health*.8,0,'kinetic',true);
  reload();hurt(midwatch(),500,0,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  const quantity=fuel()[0]?.amount,paid=p.kills;
  focusId=fuel()[0].id;keyFlight('KeyB',{shiftKey:true});fly(6);const moving=!!fuel()[0].tractor;
  reload();fly(24);reload();`);
 assert.equal(run('savedCount'),17);
 assert.equal(run('quantity'),17);
 assert.ok(run("moving&&paid===0&&!midwatch()&&fuel().length===1&&fuel()[0].amount===13&&p.cargo['H-Fuel']===4"));
 assert.ok(run("p.mission.phantomReceipts.includes('expedition/archAttack/gunship')"));
});

test('an NPC-led gunboat loss gives the player final-hit credit and releases no carried fuel',()=>{
 const run=compoundFlight();
 run(`const e=midwatch();e.shield=0;flight.pos=V.add(e.pos,[0,450,0]);
  hurt(e,e.health*.8,0,'kinetic',false,false,combatAttackerId(expeditionShip('onda')));
  hurt(e,500,0,'kinetic',true);reload();`);
 assert.ok(run('!midwatch()&&p.kills===1&&fuel().length===0'));
});

test('saved empty holds and older scan-only gunboat manifests retain their recorded quantities',()=>{
 const run=compoundFlight();
 run(`inspect(midwatch());midwatch().cargo={};reload();const savedEmpty=Object.keys(npcCargo(midwatch())).length===0;
  const old=readStore(slotKey('classic')),record=old.mission.expeditionState.ships.gunship;
  delete record.cargo;record.scanReport.cargo={'H-Fuel':9};
  localStorage.setItem(slotKey('classic'),JSON.stringify(old));startPilot('classic');inspect(midwatch());`);
 assert.ok(run("savedEmpty&&midwatch().scanReport.cargo['H-Fuel']===9"));
});
