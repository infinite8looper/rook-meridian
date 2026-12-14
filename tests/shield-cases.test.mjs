import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function port(){
 const {run}=game();
 run(`p=newPilot('free');p.system='New York';p.port='Manhattan';p.rank=40;p.credits=150000;p.rep[portOwner(p.port)]=90;
 p.cargo={};p.bots=0;p.bats=2;mode='station';mountViewer=()=>{};renderPortVista=()=>{};
 const act=doAction,kit='graviton-1-light',upgrade='graviton-2-light';
 const refit=()=>{stationPage('outfit');act('armtab:hardware');act('hardwaresection:shield')};
 const cold=()=>{save();startPilot('free')};
 const exchange=i=>{for(const a of ['dock:ships','pickware:'+i,'transact','exchangecomplete'])act(a)};
 const current=()=>fittedShieldCase(),unit=k=>shieldCaseList().find(c=>c.key===k);
 refit();`);
 return run;
}

test('a Donryu exposure pulse wears only the installed unit and keeps field charge separate on Continue',()=>{
 const run=port();
 run(`act('unmountshield:'+kit);act('hardware:shield/'+upgrade);
 arrive('Sigma-19');flight.pos=veil19Point([5711,0,-21000]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
 const total=zonePilotEquipment().total,charge=p.shield;
 updateEnvironment(1);cold();updateEnvironment(.01);cold()`);
 assert.ok(run('Math.abs(current().wear-80.8/total*pilotDamageGain()/5)<1e-12&&p.shield===charge&&unit(0).wear===0'));
 assert.ok(run("equipmentCargoBody().includes('Mounted · 99% integrity')&&!equipmentCargoBody().includes('shieldcase:repair')"));
 assert.ok(run("!shieldCaseOrder('repair','1')&&!shieldCaseOrder('sell','1')"));
});

test('a failed case survives a battery attempt, Continue, normal recharge and docking until repaired once',()=>{
 const r=port();
 r(`act('launch');finishApproach();const full=maxShield();p.shieldCharge=15;p.shieldRecovery=5;
 wearPilotShield(.999);const rated=maxShield();wearPilotShield(.002);cold();
 const energy=flight.energy;let message;notify=m=>message=m;useSupply('bat');updateShieldRecovery(45)`);
 assert.ok(r("rated===full&&full>0&&maxShield()===0&&p.shield===0&&!p.shieldRecovery&&p.shieldCharge==null&&flight.energy===energy&&p.bats===2&&message.includes('Generator offline')"));
 r(`p.port='Manhattan';mode='station';p.hull=maxHull();act('service')`);
 assert.match(r('ui.innerHTML'),/shieldcase:repair\/0/);
 assert.equal(r('weakestFitting().socket'),'Shield generator');
 r("p.credits=299;act('shieldcase:repair/0')");
 assert.ok(r('!maxShield()&&p.credits===299'));
 r("p.credits=900;act('shieldcase:repair/0');act('shieldcase:repair/0');cold()");
 assert.ok(r("p.credits===600&&maxShield()===full&&p.shield===full&&current().wear===0&&!weakestFitting()"));
});

test('repair and resale apply to one named spare without changing the mounted copy or the net worth gate',()=>{
 const r=port();
 r(`act('unmountshield:'+kit);act('hardware:shield/'+upgrade);wearPilotShield(.5);
 act('unmountshield:'+upgrade);act('hardware:shield/'+upgrade);wearPilotShield(.25);
 cold();refit();act('hardwarestock:locker');act('inspecthardware:'+upgrade);`);
 assert.ok(r("current().key===2&&unit(1).wear===.5&&unit(2).wear===.25&&ui.innerHTML.includes('shieldcase:sell/1')&&!ui.innerHTML.includes('shieldcase:sell/2')"));
 r("act('unmountshield:'+upgrade);act('shieldcase:mount/1');const net=pilotWorth(),cash=p.credits;act('shieldcase:sell/1');act('shieldcase:repair/2');act('shieldcase:repair/2')");
 assert.ok(r('pilotWorth()===net&&p.credits===cash-129&&current().wear===.5&&!unit(2).wear'));
 r("act('unmountshield:'+upgrade);act('shieldcase:mount/2');act('shieldcase:sell/1');act('shieldcase:sell/1');cold()");
 assert.ok(r("pilotWorth()===net&&p.credits===cash-129+774&&!unit(1)&&current().key===2&&paidShieldCopies(upgrade)===1"));
});

test('a worn issued unit stays with its hull while a bought copy returns in the same condition',()=>{
 const r=port();
 r(`wearPilotShield(.6);act('unmountshield:'+kit);act('hardware:shield/'+kit);wearPilotShield(.3);
 act('sellhardware:shield/'+kit);act('shieldcase:sell/0');cold()`);
 assert.ok(r('unit(0).wear===.6&&current().wear===.3&&paidShieldCopies(kit)===1'));
 r('exchange(7);cold()');
 assert.ok(r("current().key===0&&!current().wear&&current().id==='graviton-1-freight'&&unit(1).wear===.3"));
 r('exchange(5);cold()');
 assert.ok(r("current().key===1&&current().wear===.3&&current().id===kit&&!unit(0).wear"));
});

test('the repair viewer pins the actual generator seat and its lamps dim only on the affected ship',()=>{
 const {run}=game();
 run(`p=newPilot('free');p.port='Manhattan';p.system='New York';spawnLocal();p.credits=900;
 const box=$('#modelbox'),draws=[];
 box.closest=s=>s==='[data-service-inspection]'&&ui.innerHTML.includes('data-service-inspection');
 box.prepend=()=>{};modelCanvas=document.createElement('canvas');modelRenderer={...renderer,mesh:key=>draws.push(key)};
 const emission=m=>m.e.reduce((x,y)=>x+y,0),spec=hardwareSpec('shield');
 const fresh=Items.hardware(spec,'shield'),original=emission(fresh);
 wearPilotShield(.76);doAction('service');`);
 assert.ok(run("counter.view.pin.socket==='Shield generator'&&counter.view.pin.pos.every(Number.isFinite)&&draws.includes('mounted-shield-graviton-1-light-wear3')"));
 assert.ok(run(`const worn=Items.hardware({...spec,caseStage:3},'shield');
 emission(worn)<original&&emission(Items.hardware(spec,'shield'))===original&&worn.p.every(Number.isFinite)`));
 run("draws.length=0;doAction('shieldcase:repair/0')");
 assert.ok(run("!counter.view.pin&&draws.includes('mounted-shield-graviton-1-light')&&ui.innerHTML.includes('No repairs due')"));
});

test('the bay offers a free compatible replacement, keeps the failed unit and rejects a stale second press',()=>{
 const r=port();
 r(`act('unmountshield:'+kit);act('hardware:shield/'+upgrade);wearPilotShield(1);
 p.credits=0;act('service');`);
 assert.match(r('ui.innerHTML'),/shieldcase:swap\/0/);
 r("act('shieldcase:swap/0');act('shieldcase:swap/0');cold()");
 assert.ok(r('current().key===0&&p.shield===90&&p.credits===0&&unit(1).wear===1&&looseShieldCopies(upgrade)===1'));
 r("act('service')");
 assert.ok(r("ui.innerHTML.includes('Locker · Offline')&&!ui.innerHTML.includes('shieldcase:swap/')"));
});

test('an incompatible stored unit cannot displace a failed hull kit or fake a replacement',()=>{
 const r=port();
 r(`act('unmountshield:'+kit);act('hardware:shield/'+upgrade);exchange(7);wearPilotShield(1);act('service')`);
 assert.ok(r("!ui.innerHTML.includes('shieldcase:swap/')&&!shieldCaseOrder('swap','1')&&shieldCaseOffline()"));
 r(`p.shieldCases.paid.push({id:'vigil-heavy',key:777,wear:0},{id:upgrade,key:1,wear:-50});cold()`);
 assert.ok(r("p.shieldCases.paid.length===1&&!unit(777)&&shieldCaseOffline()&&unit(1).wear===0"));
});
