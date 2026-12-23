import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function dealer(){
 const {run}=game();
 run(`mountViewer=()=>{};p.port='Manhattan';p.ship=7;p.rank=40;p.up.hold=0;p.credits=120;
  p.cargo={'Water':24,'Diamonds':10};p.basis={Water:12,Diamonds:500};
  stationPage('ships');const water=U.goods.findIndex(g=>g.name==='Water'),diamonds=U.goods.findIndex(g=>g.name==='Diamonds');
  const inspect=id=>{doAction('pickware:'+id);doAction('transact')};`);
 return run;
}

test('a smaller hull quotes overflow by commodity and cancellation restores the dealer with the pilot intact',()=>{
 const run=dealer();
 run(`doAction('pickware:5');const before=JSON.stringify(p);doAction('transact');`);
 assert.equal(run('page'),'shipExchange');
 assert.equal(run('hullExchange.offered[water]'),0);
 assert.equal(run('hullExchange.offered[diamonds]'),9);
 assert.equal(run('ui.innerHTML.includes("Keep 1 · Sell 9 · 8,910 cr")'),true);
 run(`doAction('exchangemore:'+water);doAction('exchangeless:'+diamonds);doAction('exchangecancel');`);
 assert.equal(run('lastPortTab'),'ships');
 assert.equal(run('JSON.stringify(p)===before'),true);
 run(`doAction('transact');adjustHullExchange(water,24);back();doAction('transact');`);
 assert.equal(run('hullExchange.offered[water]'),0);
 assert.equal(run('JSON.stringify(p)===before'),true);
});

test('the selected cargo funds the hull, settles local bids once, and survives a save/load',()=>{
 const run=dealer();
 run(`p.cargoAge={Water:22,Diamonds:17};const basis={...p.basis},cash=p.credits,cost=shipCost(5);
  const waterBid=counterQuote(U.goods[water]).sell,diamondBid=counterQuote(U.goods[diamonds]).sell;
  inspect(5);adjustHullExchange(water,7);adjustHullExchange(diamonds,2);doAction('exchangecomplete');`);
 assert.equal(run('p.ship'),5);
 assert.equal(run('load()'),25);
 assert.equal(run('p.cargo.Water'),17);assert.equal(run('p.cargo.Diamonds'),8);
 assert.equal(run('p.credits'),run('cash+7*waterBid+2*diamondBid-cost'));
 assert.equal(run('p.basis.Water===basis.Water&&p.cargoAge.Diamonds===17'),true);
 assert.equal(run('buybackLot(U.goods[diamonds]).count'),2);
 run(`const closed=JSON.stringify(p);doAction('exchangecomplete');const once=closed===JSON.stringify(p);startPilot('free');`);
 assert.equal(run('once'),true);assert.equal(run('p.ship'),5);
 assert.equal(run('p.cargo.Diamonds'),8);
 assert.equal(run('buybackLot(U.goods[diamonds]).count'),2);
});

test('capacity, funds, reserved freight, stale quotes and equipment limits cannot cause a partial trade',()=>{
 const run=dealer();
 run(`p.mission={courier:{aboard:true}};p.credits=0;p.cargo={Water:34};inspect(5);
  const before=()=>JSON.stringify([p.ship,p.credits,p.cargo,p.mission,p.bots,p.bats,p.commodityBuyback,p.log]);
  const original=before();adjustHullExchange(water,9);doAction('exchangecomplete');`);
 assert.equal(run('before()===original&&page==="shipExchange"'),true);
 run(`adjustHullExchange(water,10);doAction('exchangecomplete');`);
 assert.equal(run('before()===original&&page==="shipExchange"'),true);
 run(`p.credits=3000;doAction('exchangecomplete');`);
 assert.equal(run('p.ship===7&&p.cargo.Water===34&&page==="shipExchange"'),true);
 run(`p.bots=50;doAction('exchangecomplete');`);
 assert.equal(run('p.ship===7&&p.credits===3000&&p.cargo.Water===34'),true);
 run(`p.bots=0;p.cargo.unlisted=30;doAction('exchangecomplete');doAction('exchangecomplete');`);
 assert.equal(run('p.ship===7&&p.cargo.unlisted===30&&p.mission.courier.aboard'),true);
});

test('cargo which fits transfers without a sale and cargo can be sold in full at the local bid',()=>{
 const run=dealer();
 run(`p.cargo={'Water':1,'Diamonds':2};p.cargoAge={Water:9,Diamonds:11};p.credits=10000;inspect(5);`);
 assert.equal(run('hullExchange.offered[water]+hullExchange.offered[diamonds]'),0);
 run(`adjustHullExchange(diamonds,2);doAction('exchangecomplete');`);
 assert.equal(run('p.cargo.Diamonds'),0);assert.equal(run('p.cargoAge.Diamonds'),undefined);
 assert.equal(run('p.cargo.Water===1&&p.cargoAge.Water===9&&p.ship===5'),true);
});

test('editing a different line refreshes the full quote when cargo changes underneath it',()=>{
 const run=dealer();
 run(`inspect(5);p.cargo.Diamonds=4;doAction('exchangemore:'+water);`);
 assert.equal(run('hullExchange.offered[water]'),0);
 assert.equal(run('hullExchange.offered[diamonds]'),4);
 assert.equal(run('ui.innerHTML.includes("Keep 0 · Sell 4 · 3,960 cr")'),true);
 run(`doAction('exchangemore:'+water);doAction('exchangeless:'+diamonds);doAction('exchangecomplete');`);
 assert.equal(run('p.ship===5&&p.cargo.Diamonds===1&&p.cargo.Water===23'),true);
});

function juniperDealer(){
 const {run}=game({storage:new Map(),startFree:false});
 run(`mountViewer=()=>{};p=newPilot('classic');
  const hull=name=>U.ships.findIndex(h=>h.name===name);
  const lance=U.guns.findIndex(g=>g.name==='Violet Lance VII'),spare=U.guns.findIndex(g=>g.name==='Violet Lance I');
  const to=hull('Jackal Crown');
  Object.assign(p,{port:'Toledo',system:'Omicron Minor',rank:20,chapter:12,evacDeferred:true,credits:19214,ship:hull('Lintel'),
   gun:lance,mounts:[lance,lance,lance,lance],gunStock:{0:1,4:1,16:1,37:1,[spare]:3,[lance]:4},
   gunOwned:[0,4,16,37,spare,lance],gunWear:{[spare]:[1,2,3],[lance]:[2,3,4,5]}});
  spawnLocal();stationPage('ships');doAction('pickware:'+to);
  const refitItems=()=>JSON.stringify([p.credits,p.cargo,p.gunOwned,p.gunStock,p.gunWear]);
  const enter=()=>doAction('transact'),complete=()=>doAction('exchangecomplete');
  const locker=()=>{doAction('dock:outfit');doAction('armtab:guns');doAction('stock:hold')};`);
 return run;
}

test('a replacement Jackal Crown previews and fits compatible locker guns without trading any equipment',()=>{
 const run=juniperDealer();
 run(`const original=JSON.stringify(p),stock=refitItems();enter()`);
 assert.match(run('ui.innerHTML'),/Fitted from your locker.*3 × Violet Lance I.*Returned to locker · 4 × Violet Lance VII/);
 assert.ok(run("doAction('exchangecancel');JSON.stringify(p)===original"));
 run('enter();const proposed=JSON.stringify(hullExchangeQuote(to,{}).fit.forward);complete()');
 assert.ok(run('p.ship===to&&refitItems()===stock&&JSON.stringify(p.mounts)===proposed'));
 assert.ok(run('p.gun===p.mounts[0]&&p.mounts.length===6&&gunCopies(p.mounts,spare)===3&&!p.mounts.includes(lance)'));
 assert.ok(run('forwardGunTrial().damage>6*forwardGunTrial([0],{}).damage'));
 assert.ok(run("startPilot('classic');refitItems()===stock&&JSON.stringify(p.mounts)===proposed"));
});

test('a stale locker preview requires a new quote and a deliberate partial bank stays partial',()=>{
 const run=juniperDealer();
 run('enter();p.gunStock[spare]=1;complete()');
 assert.ok(run("page==='shipExchange'&&p.ship===hull('Lintel')&&p.credits===19214"));
 assert.doesNotMatch(run('ui.innerHTML'),/2 × Violet Lance I/);
 run("doAction('exchangecancel');p.mounts=[lance,null,4];enter();complete()");
 assert.ok(run('p.ship===to&&p.mounts.length===1&&p.mounts[0]===4&&p.gun===4'));
});

test('an existing Jackal pilot can explicitly fill vacant sockets from owned spares and keep earlier guns',()=>{
 const run=juniperDealer();
 run(`p.ship=to;p.mounts=[0,null,spare];p.gun=0;
  const expected=JSON.parse(refitItems());
  // The first spare now leads the damage ranking and fills socket 2.
  // Wear follows copies in socket order. The existing gun stays in 3.
  expected[4][spare]=[2,1,3];
  const after=JSON.stringify(expected);doAction('dock:outfit');doAction('armtab:guns');doAction('fit:locker');`);
 assert.ok(run("p.mounts.length===3&&p.mounts[1]===null"));
 run('locker()');
 assert.match(run('ui.innerHTML'),/From your locker.*Fill empty mounts · 0 cr/);
 run("doAction('fit:locker')");
 assert.ok(run('refitItems()===after&&p.mounts.length===6&&p.gun===0&&p.mounts[0]===0&&p.mounts[2]===spare'));
 assert.ok(run('gunCopies(p.mounts,spare)===3&&p.mounts[1]===spare&&gunSocketWear(weaponMounts()[1])===2&&gunSocketWear(weaponMounts()[2])===1'));
 assert.doesNotMatch(run('ui.innerHTML'),/fit:locker/);
 assert.ok(run("const fitted=JSON.stringify(p.mounts);doAction('fit:locker');startPilot('classic');refitItems()===after&&JSON.stringify(p.mounts)===fitted"));
});

test('an empty locker uses the included starter and a legacy inventory is not migrated by preview',()=>{
 const run=juniperDealer();
 run("p.gunOwned=[lance];delete p.gunStock;const balance=p.credits;enter()");
 assert.ok(run('!p.gunStock&&p.gunOwned.length===1'));
 assert.match(run('ui.innerHTML'),/Starter gun included/);
 run('complete()');
 assert.ok(run('p.ship===to&&p.gun===0&&p.gunStock[0]===1&&p.gunStock[lance]===4&&p.credits===balance'));
});
