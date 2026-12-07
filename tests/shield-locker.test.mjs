import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

const issued='graviton-1-light',upgrade='graviton-2-light';
function dealer(){
 const {run}=game();
 run(`mountViewer=()=>{};p.port='Manhattan';p.rank=40;p.credits=150000;p.rep[portOwner(p.port)]=90;
 p.cargo={};p.bots=0;p.bats=2;stationPage('outfit');doAction('armtab:hardware');doAction('hardwaresection:shield')`);
 return run;
}
const act=(run,a)=>run('doAction('+JSON.stringify(a)+')');
const fit=(run,id)=>act(run,'hardware:shield/'+id);
const takeOff=(run,id)=>act(run,'unmountshield:'+id);
const store=(run,where)=>act(run,'hardwarestock:'+where);
function exchange(run,ship){
 for(const action of ['dock:ships','pickware:'+ship,'transact','exchangecomplete'])act(run,action);
}
function resume(run){
 run("doAction('slot:free')");
}

test('the real socket can be left empty in port or in flight, without shield recovery, battery use or cargo volume',()=>{
 const run=dealer();
 assert.match(run('ui.innerHTML'),/unmountshield:graviton-1-light/);
 fit(run,upgrade);assert.equal(run('p.credits'),150000);
 run('p.shieldCharge=31;p.shieldRecovery=6');takeOff(run,issued);resume(run);
 assert.equal(run("hardwareSpec('shield')===emptyShield && maxShield()===0 && p.shield===0 && !p.shieldRecovery && p.shieldCharge==null"),true);
 act(run,'launch');run('finishApproach();save()');resume(run);
 run(`updateShieldRecovery(60);const beforeHull=p.hull;let batteryMessage;notify=msg=>{batteryMessage=msg};useSupply('bat');takeHit(4,'laser')`);
 assert.equal(run("!p.port && p.bats===2 && batteryMessage==='No shield generator fitted' && p.hull<beforeHull && !maxShield() && !p.shield && load()===0"),true);
});

test('two separately purchased copies install, travel, remount and sell at the existing prices',()=>{
 const run=dealer();
 takeOff(run,issued);
 fit(run,'graviton-2-heavy');fit(run,'molecular-2-light');
 assert.equal(run("maxShield()===0 && p.credits===150000"),true);
 fit(run,upgrade);fit(run,upgrade);
 assert.equal(run("p.credits===148280 && paidShieldCopies('graviton-2-light')===1"),true);
 takeOff(run,upgrade);fit(run,upgrade);
 const worth=run('pilotWorth()');assert.equal(run('p.credits'),146560);
 takeOff(run,upgrade);resume(run);
 assert.equal(run("looseShieldCopies('graviton-2-light')"),2);
 act(run,'dock:outfit');act(run,'armtab:hardware');store(run,'locker');act(run,'inspecthardware:'+upgrade);
 assert.match(run('ui.innerHTML'),/2 in locker/);
 run("p.rep[portOwner(p.port)]=-100");fit(run,upgrade);
 assert.equal(run('p.credits'),146560);assert.equal(run('pilotWorth()'),worth);
 act(run,'sellhardware:shield/'+upgrade);act(run,'sellhardware:shield/'+upgrade);
 assert.equal(run("hardwareSpec('shield').id"),upgrade);
 assert.equal(run('p.credits'),147592);assert.equal(run('pilotWorth()'),worth);
 act(run,'sellhardware:shield/'+issued);assert.equal(run('p.credits'),147592);
});

test('a hull exchange carries paid spares, preserves the old compatible preference and supplies one new hull kit',()=>{
 const run=dealer();takeOff(run,issued);fit(run,upgrade);takeOff(run,upgrade);fit(run,upgrade);
 exchange(run,7);resume(run);
 assert.equal(run("hardwareSpec('shield').id"),'graviton-1-freight');
 assert.equal(run("looseShieldCopies('graviton-2-light')"),2);
 exchange(run,5);
 assert.equal(run("hardwareSpec('shield').id"),upgrade);
 takeOff(run,upgrade);exchange(run,7);
 assert.equal(run("hardwareSpec('shield').id"),'graviton-1-freight');
 takeOff(run,'graviton-1-freight');store(run,'locker');fit(run,upgrade);
 assert.equal(run("hardwareSpec('shield')===emptyShield && looseShieldCopies('graviton-2-light')===2"),true);
 fit(run,'graviton-1-freight');exchange(run,5);
 assert.equal(run("hardwareSpec('shield').id"),run('hullShieldKit().id'));
 assert.equal(run("looseShieldCopies('graviton-1-freight')"),0);
});

test('old implicit, named and workshop shield selections remain usable after Continue',()=>{
 const run=dealer();run('delete p.shipyardFittings;delete p.hardware.shield;save()');resume(run);
 assert.equal(run("hardwareSpec('shield').id"),'balanced');
 takeOff(run,'balanced');act(run,'refitfactoryshield');
 assert.equal(run('hardwareSpec("shield")===shieldFallback'),true);
 run("p.hardware.shield='positron-1';delete p.hardwareOwned.shield;save()");resume(run);
 assert.equal(run("hardwareSpec('shield').id"),'positron-1');
 takeOff(run,'positron-1');store(run,'locker');fit(run,'positron-1');resume(run);
 assert.equal(run("hardwareSpec('shield').id==='positron-1' && paidShieldCopies('positron-1')===1 && p.credits===150000"),true);
});

test('a second copy of the hull package can be purchased and sold without selling the included unit',()=>{
 const run=dealer();takeOff(run,issued);fit(run,issued);
 assert.equal(run("looseShieldCopies('graviton-1-light')"),1);
 const price=run('hullShieldKit().price');act(run,'sellhardware:shield/'+issued);act(run,'sellhardware:shield/'+issued);
 assert.equal(run('p.credits'),150000-price+Math.floor(price*.6));takeOff(run,issued);
 store(run,'locker');fit(run,issued);
 assert.equal(run("hardwareSpec('shield').id"),issued);
 assert.equal(run("paidShieldCopies('graviton-1-light')"),0);
});

test('an older out-of-class selection appears in the locker and its final sale clears the stored preference',()=>{
 const run=dealer();run("p.ship=7;p.hardware.shield='graviton-2-light';delete p.hardwareOwned.shield;save()");resume(run);
 act(run,'dock:outfit');act(run,'armtab:hardware');store(run,'locker');act(run,'inspecthardware:'+upgrade);
 assert.match(run('ui.innerHTML'),/1 in locker/);
 assert.match(run('ui.innerHTML'),/sellhardware:shield\/graviton-2-light/);
 act(run,'sellhardware:shield/'+upgrade);act(run,'sellhardware:shield/'+upgrade);
 assert.equal(run('p.credits'),151032);exchange(run,5);resume(run);
 assert.equal(run("hardwareSpec('shield').id"),run('hullShieldKit().id'));
 assert.equal(run("paidShieldCopies('graviton-2-light')"),0);
});
