import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function fighter(){
 const {run}=game();
 run(`p.ship=U.ships.findIndex(h=>h.name==='Breakwater');p.mounts=[0,null,0];p.turretMounts=[U.guns.findIndex(g=>g.turret)];
  const make=document.createElement;document.createElement=tag=>{
   const e=make(tag);e.removeAttribute=()=>{};e.listeners={};
   e.addEventListener=(type,listener)=>e.listeners[type]=listener;
   e.click=()=>doAction(e.dataset.action);return e;
  };
  const deck={stage:make('div')},paint=(portrait=false)=>updateFighterBanks(deck,cockpitFit(ship()),portrait,1400,900);
  paint();`);
 return run;
}
test('fighter switches keep physical sockets across empty mounts, damage, standby, and Continue',()=>{
 const run=fighter();
 assert.deepEqual(Array.from(run('deck.bankKeys.map(b=>b.dataset.action||null)')),['weapon:0',null,'weapon:2',null,null,'weapon:t0']);
 assert.ok(run('deck.bankKeys[1].disabled&&deck.bankKeys[2].state==="armed"'));
 run(`flight.throttle=.47;doAction(deck.bankKeys[2].dataset.action);paint();const resumed=deck.bankKeys[2].state;
  startPilot('free');paint(true);firePrimary();`);
 assert.ok(run("resumed==='standby'&&deck.bankKeys[2].state==='standby'&&weaponEnabled('0')&&!weaponEnabled('2')&&flight.mountFired[0]!==undefined&&flight.mountFired[2]===undefined"));
 run("keyFlight('Digit3',{shiftKey:true});paint();damagePilotGun(weaponMounts().find(m=>m.key==='2'),1e6,flight.pos);paint()");
 assert.ok(run("deck.bankKeys[2].disabled&&deck.bankKeys[2].state==='empty'&&deck.bankKeys[5].socket==='t0'"));
});

test('all fighter refits assign the first six physical sockets in registry order and release the controls on other plates',()=>{
 const run=fighter();
 const counts=run(`(()=>{let fighter=0,other=0;for(const [i,h] of U.ships.entries()){
  p.ship=i;paint();const fit=cockpitFit(h);
  if(fit.frame!=='fighter'){if(!deck.banks.hidden)throw Error(h.name);other++;continue}
  if(deck.banks.hidden)throw Error(h.name);fighter++;
  for(let n=0;n<6;n++){
   const k=n<h.mounts?String(n):n<h.mounts+h.turrets?'t'+(n-h.mounts):null;
   if(deck.bankKeys[n].socket!==k)throw Error(h.name+' '+n);
  }
 }return [fighter,other]})()`);
 assert.equal(counts[0]+counts[1],run('U.ships.length'));assert.ok(counts[0]>0&&counts[1]>0);
});


test('a second finger toggles only its released socket while primary touch, cancellation, and releases off the lever defer to native controls',()=>{
 const run=fighter();
 run(`const key=deck.bankKeys[0];document.elementFromPoint=()=>key;
  const event={pointerType:'touch',isPrimary:false,pointerId:5},touch=(type)=>key.listeners[type](event);
  touch('pointerdown');touch('pointerup');let suppressed=false;
  key.listeners.click({...event,stopPropagation(){suppressed=true}});
  const oneToggle=suppressed&&!weaponEnabled('0');
  event.isPrimary=true;touch('pointerdown');touch('pointerup');
  key.listeners.click({...event,stopPropagation(){throw Error('Primary compatibility click blocked')}});
  const primaryNative=!weaponEnabled('0');event.isPrimary=false;
  touch('pointerdown');touch('pointercancel');touch('pointerup');const canceled=!weaponEnabled('0');
  touch('pointerdown');document.elementFromPoint=()=>null;touch('pointerup');`);
 assert.ok(run("oneToggle&&primaryNative&&canceled&&!weaponEnabled('0')"));
});
