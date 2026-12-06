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
