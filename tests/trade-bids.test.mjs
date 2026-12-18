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

test('a recovered paid canister and free salvage use the actual cost of the mixed lot through resale',()=>{
 const run=market();
 run(`const name='H-Fuel',take=qty=>recoverCommodity(add('salvage',name+' canister',flight.pos.slice(),{amount:qty,good:name,r:3,scale:2}));
  tradeCommodity(fuel,4,false);launch();finishApproach();
  jettison(fuel,2);save();startPilot('free');take(2);`);
 assert.ok(run("p.credits===11568&&p.cargo[name]===4&&p.basis[name]===54"));
 const offer=run("contactSummary(world.find(e=>e.good===name&&!e.dead))");
 assert.match(offer,/Tractor 2 units.*Best open local bid.*126 cr each · 252 cr for 2 before losses/);
 assert.doesNotMatch(offer,/150 cr each/);
 run(`recoverCommodity(world.find(e=>e.good===name&&!e.dead));doAction('cargo');doAction('tradebid:cargo'+fuel)`);
 assert.ok(run("p.cargo[name]===6&&p.basis[name]===72&&ui.innerHTML.includes('+324 cr')"));
 run(`act('back');act('back');dockAt(world.find(e=>e.name===yard));tradeCommodity(fuel,6,true)`);
 assert.ok(run("p.credits===12324&&!p.cargo[name]&&p.basis[name]===undefined"));
 run("launch();finishApproach();take(1)");
 assert.equal(run('p.basis[name]'),0);
});

test('unpriced stock stays unpriced through a purchase and a jettisoned parcel reload',()=>{
 const run=market();
 run(`p.cargo['H-Fuel']=1;tradeCommodity(fuel,2,false);launch();finishApproach();
  jettison(fuel,3);save();startPilot('free');
  recoverCommodity(world.find(e=>e.good==='H-Fuel'&&!e.dead));
  act('cargo');act('tradebid:cargo'+fuel)`);
 assert.ok(run("p.cargo['H-Fuel']===3&&ui.innerHTML.includes('Gross return for 3 units')"));
});

test('the buyer comparison clocks the selected lane, accounts for the spoiled case and keeps the receipt through Continue',()=>{
 const run=market();
 run(`const meal='Luxury Food',id=U.goods.findIndex(g=>g.name===meal),port='Roppongi Station';
  receiveCommodity(meal,4,160);p.cargoAge={[meal]:62};
  act('stock:hold');compare(id,4);
  const leg=tradeMarkets(U.goods[id],false).find(row=>row.port===port).local;
  const frozen=JSON.stringify([p.cargo,p.cargoAge,p.credits,flight.auto]);
  act('tradebid:near');act('tradebid:price')`);
 assert.ok(run('leg.lanes===1&&leg.seconds>38&&leg.seconds<55'));
 assert.ok(run("frozen===JSON.stringify([p.cargo,p.cargoAge,p.credits,flight.auto])"));
 assert.match(run('ui.innerHTML'),/3 of 4 expected to arrive[\s\S]*?\+2,720 cr/);
 run("pin(port);launch();finishApproach();act('cargo')");
 assert.match(run('ui.innerHTML'),/3 of 4 expected to arrive · 3,360 cr expected/);
 run("act('back');updatePerishables(leg.seconds);save();startPilot('free');dockAt(laneRoutePort(port));stationPage('market');act('stock:hold');act('pickware:'+id)");
 assert.ok(run("p.cargo[meal]===3&&p.tradeLead.spoiled===1&&p.tradeLead.stockCost===160"));
 const offer=run("counterBody('goods')");
 assert.match(offer,/Choose how many units to sell/);
 assert.match(offer,/Spoilage loss · -160 cr/);
 assert.match(offer,/class="trade-lot".*?Sell 1 · 1,120 cr<\/button><\/div><p class="small trade-totals".*?Average paid 160 cr · Sale margin.*?\+960 cr/);
 run("counter.qty=3");
 assert.match(run("counterBody('goods')"),/Sell 3 · 3,360 cr.*?Sale margin.*?\+2,880 cr/);
 run("tradeCommodity(id,1,true);resume();tradeCommodity(id,2,true);resume();act('log')");
 assert.ok(run("p.tradeLead.sold===3&&p.tradeLead.receipts===3360&&p.tradeLead.stockCost===640"));
 assert.match(run('ui.innerHTML'),/sold and spoiled units · \+2,720 cr/);
});

test('a fully spoiled lot clears its basis, an older unpriced receipt never invents a margin',()=>{
 const run=market();
 run(`const name='MOX',item=U.goods.find(g=>g.name===name);
  receiveCommodity(name,1,240);p.tradeLead={good:name,port:yard,system:p.system,price:300};
  launch();finishApproach();updatePerishables(250);`);
 assert.ok(run("!p.cargo[name]&&p.basis[name]===undefined&&p.tradeLead.spoiled===1&&tradeLeadCard().includes('-240 cr')"));
 run(`p.tradeLead={good:name,port:yard,system:p.system,price:300,receipts:600,sold:2};
  receiveCommodity(name,1,240);dockAt(laneRoutePort(yard));tradeCommodity(U.goods.indexOf(item),1,true);resume();`);
 assert.match(run('tradeLeadCard()'),/900 cr received/);
 assert.doesNotMatch(run('tradeLeadCard()'),/sold and spoiled units/);
});

test('a quote cannot guarantee arrival across unknown legs or a blocked berth',()=>{
 const run=market();
 assert.ok(run(`!perishableBid('Luxury Food',4,null)&&!perishableBid('MOX',3,{blocked:true})&&!perishableBid('Water',2,{seconds:500})`));
 assert.equal(run("perishableBid('Luxury Food',3,{seconds:200}).remaining"),1);
 assert.equal(run("perishableBid('MOX',3,{seconds:200}).remaining"),3);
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

test('the cockpit rechecks the pinned buyer and remaining cargo after loading a named flight',()=>{
 const run=market();
 run(`compare();pin(yard);act('transact');launch();finishApproach();
  act('pause');act('quicksave');act('saves');act('loadpilot:'+namedPilotSaves()[0].id);
  updateFlightConsole=()=>{};setConsolePage('Nav');const buyer=laneRoutePort(yard),order='flightcmd:buyer/'+buyer.id;
  const offered=consoleMarkup('Nav').includes(order),prior=flight.auto;
  p.cargo['H-Fuel']=0;act(order)`);
 assert.ok(run("offered&&flight.auto===prior&&!consoleMarkup('Nav').includes(order)"));
 run("p.cargo['H-Fuel']=6;setConsolePage('Combat');act(order);setConsolePage('Nav');act(order+'0')");
 assert.ok(run("flight.auto===prior&&flight.consolePage==='Nav'"));
 run("act(order)");
 assert.ok(run("!flight.consolePage&&flight.localCourse.destination===buyer.id&&flight.localCourse.requestDock&&!localFreightBuyer()"));
});

test('Max uses the available cargo on each sale, including after a partial delivery',()=>{
 const run=market();
 run("compare();act('back');act('transact');act('stock:hold');act('pickware:'+fuel);act('lot:max');act('lot:-1');act('transact')");
 assert.equal(run("p.cargo['H-Fuel']"),1);
 run("act('lot:max');act('transact')");
 assert.equal(run("p.cargo['H-Fuel']"),0);
});

test('Orders offers a pinned buyer with cargo and rechecks the bid before plotting the local dock',()=>{
 const run=market();
 run(`compare();pin(yard);act('transact');launch();finishApproach();resume();
 const guide=tradeHelmGuide(),order=guide.control.action,lead=p.tradeLead,local=laneRoutePort(yard);`);
 assert.ok(run("guide.control.label==='Fly to buyer'&&guide.dest===local&&guide.title.includes('6 × H-Fuel')"));
 run(`p.tradeLead={...lead,good:'Water'};p.cargo.Water=1;act(order);
 p.tradeLead=lead;p.cargo['H-Fuel']=0;act(order);`);
 assert.ok(run('!flight.localCourse&&!flight.auto&&!tradeHelmGuide()'));
 run(`p.cargo['H-Fuel']=6;routeEnd='Kyushu';act(order);routeEnd=null;
 p.mission={source:'job'};act(order);delete p.mission;`);
 assert.ok(run('!flight.localCourse&&!flight.auto'));
 run('act(order)');
 assert.ok(run('flight.localCourse.destination===local.id&&flight.localCourse.requestDock&&!tradeHelmGuide()?.control'));
});

test('a trade pin during the Hasumi interval opens the next crossing on the chart and yields to the earned dispatch',()=>{
 const run=market('classic');
 run(`p.chapter=7;p.metHasumi=true;p.storyWork={chapter:7,target:150000};
 p.visited.push('Kyushu');p.tradeLead={system:'Kyushu',port:'Kyushu',good:'H-Fuel',price:150};
 receiveCommodity('H-Fuel',3,100);launch();finishApproach();
 const offer=tradeHelmGuide(),cross=offer.control.action;act(cross);`);
 assert.ok(run("offer.control.label==='Show crossing'&&offer.hint.includes('next dispatch')&&page==='map'&&getE(chart.selected).destination==='Kyushu'"));
 assert.ok(run('!flight.localCourse&&!flight.auto&&!routeEnd'));
 run("act('back');p.storyWork.earned=true;act(cross)");
 assert.ok(run("mode==='flight'&&!tradeHelmGuide()&&!flight.auto"));
});

test('a pilot can order delivery from a paused manifest without acting on a removed pin',()=>{
 const run=market();
 run(`compare();pin(yard);act('transact');launch();finishApproach();act('cargo');
  const buyer=laneRoutePort(yard),order='tradebid:fly/'+buyer.id,offered=ui.innerHTML.includes(order);
  const lead=p.tradeLead;act('tradebid:clear');act(order)`);
 assert.ok(run("offered&&page==='cargo'&&!flight.auto"));
 run("p.tradeLead=lead;act('log');act(order)");
 assert.ok(run("mode==='flight'&&!stack.length&&flight.localCourse.destination===buyer.id&&flight.localCourse.requestDock"));
});

test('compare buyers changes the proposed quantity within the same limits as the dealer without purchasing',()=>{
 const run=market();
 run("p.credits=432;compare(fuel,1);act('tradebid:near');act('tradebid:lot/near/more')");
 assert.ok(run("counter.qty===2&&ui.innerHTML.includes('2 / 4 units')&&ui.innerHTML.includes('tradebid:lot/near/max')"));
 run("act('tradebid:lot/near/max');act('tradebid:lot/near/more')");
 assert.ok(run("counter.qty===4&&!load()&&p.credits===432&&ui.innerHTML.includes('+72 cr')"));
 run("act('tradebid:lot/near/less');pin(yard)");
 assert.ok(run("counter.qty===3&&p.credits===432&&p.tradeLead.port===yard"));
 run("act('transact');act('stock:hold');act('pickware:'+fuel);act('tradebid:compare');act('tradebid:lot/price/max')");
 assert.ok(run("p.cargo['H-Fuel']===3&&counter.qty===3&&p.credits===108"));
 run("act('back');launch();finishApproach();act('cargo');act('tradebid:cargo'+fuel);const count=counter.qty;act('tradebid:lot/price/less')");
 assert.ok(run("page==='tradeBids'&&counter.qty===count&&!ui.innerHTML.includes('tradebid:lot/')"));
});
