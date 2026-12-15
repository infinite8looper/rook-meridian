import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function trip(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
  p=newPilot('free');arrive('New Tokyo');p.port='Shinagawa Station';p.credits=12000;p.visited=[p.system];
  spawnLocal();stationPage('market');
  const id=name=>U.goods.findIndex(g=>g.name===name),fuel=id('H-Fuel');
  const reload=()=>{save();startPilot('free')},depart=()=>{launch();finishApproach()};
  const dock=()=>dockAt(laneRoutePort('Yokohama Shipyard'));
  const net=()=>freightTotals(landedFreight()).net;
  const sell=(n,i=fuel)=>tradeCommodity(i,n,true);
  const buy=n=>tradeCommodity(fuel,n,false)`);
 return run;
}

test('a partial sale, actual repairs and supplies reach the log once, with no credit for local buybacks',()=>{
 const run=trip();
 run(`buy(4);depart();for(let i=0;i<6;i++)updateFlight(.05);reload();
  p.hull=maxHull()-10;p.bots=0;dock();sell(2);reload()`);
 assert.equal(run('net()'),36);
 assert.match(run('freightStatement()'),/2 \/ 4 sold.*Net on settled cargo/);
 run(`sell(2);stationPage('outfit');doAction('armtab:upgrades');doAction('supply:repair');
  doAction('onesupply:bots');reload();doAction('log')`);
 assert.ok(run('p.hull===maxHull()&&p.bots===1&&p.credits===12000+net()&&net()===-148'));
 assert.match(run('ui.innerHTML'),/Freight statements.*H-Fuel.*504 cr.*-432 cr.*Repairs paid.*-20 cr.*Supplies bought.*-200 cr.*Flight net.*-148 cr/);
 assert.ok(run("doAction('back');buy(1)&&sell(1)&&net()===-148"));
 assert.ok(run('Math.abs(p.freightBill.seconds-.3)<1e-6'));
});

test('jettison and partial recovery charge only the unrecovered stock even with free salvage of the same kind',()=>{
 const run=trip();
 run(`buy(4);depart();jettison(fuel,2);reload();
  const pod=world.find(e=>e.good==='H-Fuel'&&!e.dead);
  p.cargo.Water=holdSize()-load()-1;recoverCommodity(pod);delete p.cargo.Water;
  recoverCommodity(add('salvage','Free fuel',flight.pos.slice(),{good:'H-Fuel',amount:1,r:3,scale:2}));
  dock();sell(4);reload()`);
 assert.equal(run('net()'),72);
 assert.match(run('freightStatement()'),/Cost of goods sold.*-324 cr.*Stock lost in flight.*-108 cr/);
});

test('spoilage remains on the statement even if the last unit is lost and the quote is unpinned',()=>{
 const run=trip();
 run(`const meal='Luxury Food';receiveCommodity(meal,4,160);depart();updatePerishables(400);dock();reload()`);
 assert.equal(run('net()'),-640);
 assert.match(run('freightStatement()'),/none arrived.*Stock lost in flight.*-640 cr/);
});

test('unpriced cargo shows receipts without invented net earnings, and the last five flights survive Continue',()=>{
 const run=trip();
 run(`p.cargo['H-Fuel']=1;delete p.basis;depart();dock();sell(1);reload()`);
 assert.equal(run('net()'),null);
 assert.match(run('freightStatement()'),/126 cr.*Incomplete purchase history/);
 run(`depart();reload()`);
 assert.match(run('freightStatement()'),/Incomplete purchase history/);
 run(`for(let i=0;i<6;i++){receiveCommodity('H-Fuel',1,10+i);dock();sell(1);depart()}reload()`);
 assert.equal(run('p.freightHistory.length'),5);
 assert.doesNotMatch(run('freightStatement()'),/Incomplete purchase history/);
 assert.equal(run('p.freightHistory[0].freight["H-Fuel"].unit'),15);
});

test('full repair quote includes locker copies, rejects stale prices and charges each job once',()=>{
 const run=trip();
 run(`buy(4);depart();p.hull=maxHull()-9;p.projectorIntegrity=.5;dock();sell(4);
  p.gunStock={0:2};p.gunWear={0:[2,2]};p.launcherWear=[.25];
  const shield=fittedShieldCase(),engine=fittedPilotThruster();
  shield.wear=1;engine.wear=.2;
  const due=78+2*gunRepairCost(0,2)+launcherRepairCost(0)+shieldRepairCost(shield)+thrusterRepairCost(engine);
  const action=name=>ui.innerHTML.match(new RegExp('data-action="('+name+':[^"]+)"'))?.[1];
  doAction('service');const all=action('allrepairs'),cash=p.credits;`);
 assert.ok(run("all&&ui.innerHTML.includes('Repair all · '+num(due)+' cr')&&ui.innerHTML.includes(tradeSpread(72-due))"));
 run("p.credits=due-1;doAction(all)");
 assert.ok(run("p.credits===due-1&&serviceRepairPlan().total===due&&landedFreight().repairs===0"));
 run("p.credits=cash;doAction('repairgun:0:1');const after=p.credits;doAction(all)");
 assert.ok(run("after===p.credits&&serviceRepairPlan().total===due-gunRepairCost(0,2)&&p.gunWear[0][0]===2"));
 run("const revised=action('allrepairs');doAction('dock:market');doAction(revised)");
 assert.ok(run("p.credits===after&&shield.wear===1"));
 run("doAction('service');doAction(revised);doAction(revised)");
 assert.ok(run("p.credits===cash-due&&p.hull===maxHull()&&projectorIntegrity()===1&&shield.wear===0&&p.shield===maxShield()&&engine.wear===0&&!launcherWear(0)&&!gunWear(0,0)&&!gunWear(0,1)"));
 assert.ok(run("!action('allrepairs')&&landedFreight().repairs===due&&net()===72-due"));
 run('reload()');
 assert.ok(run("serviceCharges(landedFreight()).reduce((n,r)=>n+r.paid,0)===due&&serviceCharges(landedFreight()).some(c=>c.lots===2)&&serviceRepairPlan().total===0"));
 assert.match(run("freightStatement()"),/Service receipt.*Generator repair.*Paid to the clerk/);
});

test('replenishment covers only spent reserves, counts single purchases and never reopens on resale',()=>{
 const run=trip();
 run(`buy(4);depart();p.shield=0;useSupply('bat');p.hull=maxHull()-5;useSupply('bot');
  dock();sell(4);doAction('service');
  const order=()=>ui.innerHTML.match(/data-action="(replaceused:[^"]+)"/)?.[1];
  const initial=order(),cash=p.credits`);
 assert.ok(run("initial&&arrivalReserveOrder().total===600&&ui.innerHTML.includes('Replace reserves · 600 cr')"));
 run("doAction('onesupply:bats');doAction(initial);const revised=order();");
 assert.ok(run("p.credits===cash-200&&p.bats===4&&p.bots===4&&revised!==initial&&arrivalReserveOrder().total===400"));
 run("p.credits=399;doAction(revised)");
 assert.ok(run("p.bats===4&&p.bots===4&&p.credits===399"));
 run("p.credits=cash-200;reload();doAction('service');doAction(order());doAction(revised)");
 assert.ok(run("p.credits===cash-600&&p.bats===5&&p.bots===5&&!order()&&landedFreight().stores===600&&net()===-528"));
 run("doAction('sellsupply:bats');doAction(initial)");
 assert.ok(run("p.bats===4&&!arrivalReserveOrder()&&landedFreight().stores===600"));
});

test('packs count toward a reserve shortfall and older freight records never offer invented purchases',()=>{
 const run=trip();
 run(`buy(4);depart();p.bats=1;dock();doAction('service');doAction('supply:bats')`);
 assert.equal(run('arrivalReserveOrder().total'),200);
 run("delete p.freightBill.reserves;delete p.freightBill.charges;reload();doAction('service')");
 assert.ok(run("!arrivalReserveOrder()&&!ui.innerHTML.includes('replaceused:')&&net()===-600"));
 assert.doesNotMatch(run('freightStatement()'),/Service receipt/);
});

test('a repeat route uses the last service bill and elapsed time, never the last award or the reverse flight',()=>{
 const run=trip();
 run(`buy(4);depart();p.freightBill.seconds=203;p.freightBill.awards=85;
  p.hull=maxHull()-50;dock();sell(4);doAction('service');doAction('supply:repair');
  const prior=()=>previousDelivery({system:p.system,port:'Yokohama Shipyard'},U.goods[fuel],4,108,126);
  depart();dockAt(laneRoutePort('Shinagawa Station'));reload();`);
 assert.match(run("prior()"),/Last run · 3m 23s · 100 cr.*-28 cr · break even at 6 units/);
 run("stationPage('market');doAction('pickware:'+fuel);counter.qty=4;doAction('tradebid:compare')");
 assert.match(run("ui.innerHTML"),/Last run · 3m 23s · 100 cr.*-28 cr/);
 run("doAction('back');p.cargoAge={'Luxury Food':40};p.cargo['Luxury Food']=4");
 assert.match(run("previousDelivery({system:p.system,port:'Yokohama Shipyard'},U.goods[id('Luxury Food')],4,100,200)"),/-100 cr · 2 spoiled/);
 assert.ok(run("p.cargoAge['Luxury Food']===40&&p.cargo['Luxury Food']===4"));
 run("p.port='Yokohama Shipyard'");
 assert.equal(run("prior()"),'');
 run("p.port='Shinagawa Station';p.freightHistory[0].originSystem='California'");
 assert.equal(run("prior()"),'');
});
