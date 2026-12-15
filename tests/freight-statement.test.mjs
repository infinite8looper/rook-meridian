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
