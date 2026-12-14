import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function market(slot='free'){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('${slot}');if(p.slot==='classic')p.chapter=13;
 arrive('New Tokyo');p.port='Shinagawa Station';p.credits=12000;p.visited=[p.system];
 spawnLocal();stationPage('market');
 const act=doAction,fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),yard='Yokohama Shipyard';
 const pin=(port,system=p.system)=>act('tradebid:pin'+encodeURIComponent(JSON.stringify([system,port])));
 const compare=(id=fuel,count=6)=>{act('pickware:'+id);counter.qty=count;act('tradebid:compare')};
 const resume=()=>{save();act('slot:'+p.slot)};
 const shipOut=()=>{launch();finishApproach();act('log');act('tradebid:locate')};
 `);
 return run;
}

test('the price sheet shows the loss on a lot, checks landing and prices the whole lane route',()=>{
 const run=market();
 run("compare(U.goods.findIndex(g=>g.name==='Polymers'))");
 assert.ok(run("page==='tradeBids'&&ui.innerHTML.includes('-180 cr')"));
 run(`act('back');compare();const list=tradeMarkets(U.goods[fuel],false);
 const brass=list.find(r=>r.port===yard),near=tradeMarkets(U.goods[fuel],true);`);
 assert.ok(run("brass.price===126&&brass.local.lanes===2&&Math.round(brass.local.length/1000)===95"));
 assert.ok(run("list[0].local.blocked&&list[0].price===150&&near[0].port==='Narita Outpost'"));
 assert.ok(run("ui.innerHTML.includes('Landing denied')&&ui.innerHTML.includes('+108 cr')&&ui.innerHTML.includes('95 km · 2 lanes')"));
 run("act('tradebid:near');pin('Unknown desk');pin(yard,'New London')");
 assert.ok(run("!p.tradeLead&&page==='tradeBids'&&ui.innerHTML.indexOf('Indigo Crossing')<ui.innerHTML.indexOf('Brass Landing')"));
 run('pin(yard)');
 assert.ok(run("p.tradeLead.port===yard&&p.credits===12000&&!load()&&counter.qty===6&&lastPortTab==='market'"));
});

test('both independent pilots can pin, reload and use the chart without receiving free cargo or course changes',()=>{
 for(const slot of ['free','classic']){
  const run=market(slot);
  run("compare();pin(yard);act('transact');resume();shipOut()");
  assert.ok(run("page==='map'&&getE(chart.selected).name===yard&&!flight.auto&&!p.mission&&p.cargo['H-Fuel']===6&&p.credits===11352"));
  run("act('back');const job=p.mission={source:'job'};act('tradebid:locate')");
  assert.ok(run("page==='log'&&p.mission===job&&!tradeLeadDestination(p.tradeLead)"));
  run("delete p.mission;act('tradebid:clear')");
  assert.ok(run("!p.tradeLead&&p.cargo['H-Fuel']===6&&p.credits===11352"));
 }
});

test('a purchased market report exposes only the named buyer and never teaches a hidden passage',()=>{
 const run=market();
 run(`recordObservation('station',['New Berlin','Oder Shipyard'],'Oder Shipyard','Dockworker',{marketReport:true},'New Berlin');
 const before=JSON.stringify([p.visited,p.knownSystems,p.knownPassages]);
 compare();const german=tradeMarkets(U.goods[fuel],true).filter(b=>b.system==='New Berlin');
 pin('Essen Station','New Berlin');`);
 assert.ok(run("!p.tradeLead&&german.length===1&&german[0].jumps===Infinity&&ui.innerHTML.includes('Route unknown')"));
 run("pin('Oder Shipyard','New Berlin');shipOut()");
 assert.ok(run("p.tradeLead.port==='Oder Shipyard'&&page==='log'&&!tradeLeadDestination(p.tradeLead)&&before===JSON.stringify([p.visited,p.knownSystems,p.knownPassages])"));
});

test('pinning a closed dock cannot give the helm a landing order',()=>{
 const run=market();
 run("compare();pin('Kabukicho Depot');shipOut()");
 assert.ok(run("page==='log'&&!flight.auto&&ui.innerHTML.includes('Landing denied')&&!ui.innerHTML.includes('tradebid:locate')"));
});

test('a cargo comparison values loose freight without inventing a cost basis or switching the selected ware',()=>{
 const run=market();
 run(`const old=counter.selected.goods;
 p.cargo['H-Fuel']=3;launch();finishApproach();act('cargo');
 act('tradebid:cargo9999');const stayed=page==='cargo';act('tradebid:cargo'+fuel)`);
 assert.ok(run("stayed&&page==='tradeBids'&&ui.innerHTML.includes('Gross return for 3 units')&&ui.innerHTML.includes('378 cr')"));
 run("pin(yard);const shown=ui.innerHTML.includes('tradebid:locate');act('tradebid:locate')");
 assert.ok(run("shown&&getE(chart.selected).name===yard&&counter.selected.goods===old&&p.cargo['H-Fuel']===3"));
 run("act('back');act('tradebid:clear')");
 assert.ok(run("page==='cargo'&&!p.tradeLead&&p.credits===12000"));
});

test('a pin points to a gate first and to the orbital ring in the buyer’s system after Continue',()=>{
 const run=market();
 run(`p.visited.push('Honshu');
 const chips=U.goods.findIndex(g=>g.name==='Optical Chips');
 compare(chips);pin('Honshu','Honshu');act('transact');shipOut()`);
 assert.ok(run("page==='map'&&getE(chart.selected).destination==='Honshu'&&getE(chart.selected).kind==='gate'"));
 run("act('back');arrive('Honshu');resume();act('log');act('tradebid:locate')");
 assert.ok(run("page==='map'&&getE(chart.selected).kind==='planet'&&getE(chart.selected).name==='Honshu'&&canRouteToBerth(getE(chart.selected))"));
 assert.ok(run("p.tradeLead.price===112&&p.cargo['Optical Chips']===6&&p.credits===11520"));
});

test('the pin keeps a buyer-specific receipt across split sales and ignores rejected deals',()=>{
 const run=market();
 run(`compare();pin(yard);act('transact');
 act('stock:hold');compare(fuel,3);
 const margin=ui.innerHTML.includes('Average paid')&&ui.innerHTML.includes('+54 cr');
 act('back');tradeCommodity(fuel,1,true);const wrong=p.tradeLead.sold;
 p.port=yard;spawnLocal();stationPage('market');
 const rejected=tradeCommodity(fuel,6,true);
 tradeCommodity(fuel,2,true);resume();`);
 assert.ok(run('margin&&!rejected&&!wrong&&p.tradeLead.sold===2&&p.tradeLead.receipts===252'));
 run("tradeCommodity(fuel,3,true);act('log')");
 assert.ok(run("p.tradeLead.sold===5&&p.tradeLead.receipts===630&&p.credits===12090&&ui.innerHTML.includes('630 cr received')"));
});
