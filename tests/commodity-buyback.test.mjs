import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function exchange(){
 const {run}=game();
 run(`mountViewer=()=>{};p.port='Manhattan';mode='station';p.credits=100000;
  const stocked=standardDealerStock('goods');
  const index=U.goods.findIndex((g,i)=>!stocked.includes(i));
  const good=U.goods[index],initial=p.credits;
  p.cargo[good.name]=6;
  const bid=quoteAt(good).sell;
  function order(quantity,side,i=index){
   counter.type='goods';counter.stock=side;counter.selected.goods=i;counter.qty=quantity;
   checkout('transact');
  }`);
 return run;
}
test('the commodity dealer retains a finite return lot at the paid price through menus and a docked save',()=>{
 const run=exchange();
 run("order(4,'hold');stationPage('concourse');startPilot('free')");
 assert.equal(run('buybackLot(good).count'),4);
 assert.equal(run('p.credits'),run('initial+4*bid'));
 assert.equal(run("counter.stock='dealer';counter.selected.goods=index;counterBody('goods').includes('4 left')"),true);
 run("order(5,'dealer');order(2,'dealer')");
 assert.equal(run('buybackLot(good).count'),2);
 assert.equal(run('p.cargo[good.name]'),4);
 run("order(1,'hold');order(3,'dealer')");
 assert.equal(run('p.credits'),run('initial'));
 assert.equal(run('p.cargo[good.name]'),6);
 assert.equal(run("dealerStock('goods').includes(index)"),false);
 assert.equal(run('p.commodityBuyback'),undefined);
});
test('return lots respect the hold, credits and location, and expire on departure',()=>{
 const run=exchange();
 run("order(6,'hold');p.credits=0;order(1,'dealer');p.credits=initial;p.cargo[U.goods[stocked[0]].name]=holdSize();order(1,'dealer')");
 assert.equal(run('buybackLot(good).count'),6);
 assert.equal(run('p.cargo[good.name]'),0);
 run("p.port='Fort Bush'");
 assert.equal(run('buybackLot(good)'),null);
 run("p.port='Manhattan';finishLaunch();p.port='Manhattan';mode='station'");
 assert.equal(run("dealerStock('goods').includes(index)"),false);
 run("order(1,'hold',stocked[0])");
 assert.equal(run('p.commodityBuyback'),undefined);
});
