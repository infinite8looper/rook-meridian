import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Texas contacts quote seventeen records in their original rooms, at their own faction thresholds',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');mode='station';p.notebook={};p.rep={};`);
 const expected=[
  ['Houston','bar',2,'ALG Waste Disposal',20,{'Dortmund Station':2500}],
  ['Houston','bar',3,'Synth Foods',20,{'Freeport 2':500,'Deshima Station':2500}],
  ['Houston','market',0,'Republican Shipping',20,{'Oder Shipyard':1500,'Alster Shipyard':1500,'Essen Station':2000,'Bonn Station':2000}],
  ['Houston','market',0,'Universal Shipping',20,{'LPI Sugarland':500}],
  ['Battleship Atchafalaya','bar',2,'ALG Waste Disposal',20,{'Dortmund Station':1500}],
  ['Beaumont Base','bar',0,'Junkers',40,{'Alcatraz Depot':1000}],
  ['Beaumont Base','bar',1,'Junkers',20,{'Dawson Base':4000}],
  ['Beaumont Base','bar',3,'Liberty Rogues',40,{'Montezuma Base':3500}],
  ['Beaumont Base','bar',4,'Liberty Rogues',40,{'Alcatraz Depot':1000,'Dawson Base':2000}],
  ['LPI Sugarland','bar',1,'ALG Waste Disposal',20,{'Dortmund Station':1500}],
  ['LPI Sugarland','bar',2,'Republican Shipping',20,{'The Ring':1500,'Essen Station':1500}]
 ];
 for(const [port,room,index,faction,tier,prices] of expected){
  run(`p.port=${JSON.stringify(port)};lastPortTab='${room}';barIndex=${index};p.rep={[${JSON.stringify(faction)}]:${tier-1}}`);
  assert.equal(run('baseInformationOffers().length'),0,port+'/'+faction);
  run(`p.rep[${JSON.stringify(faction)}]++`);
  assert.deepEqual(JSON.parse(run('JSON.stringify(Object.fromEntries(baseInformationOffers().map(o=>[o.station.name,o.price])))')),prices);
 }
});

test('a paid remote report adds exactly one market to the directory and trading computer and survives reopening',()=>{
 const {run}=game();run(`mountViewer=()=>{};arrive('Texas');mode='station';p.visited=['Texas'];p.port='Houston';p.notebook={};
  p.rep={'Republican Shipping':20};lastPortTab='market';p.credits=1499;
  const key='li0401_republican_001_m/Oder Shipyard',bookKey=JSON.stringify(['station',['New Berlin','Oder Shipyard']]);`);
 assert.equal(run('buyBaseInformation(key)'),false);
 run("p.credits=1600;lastPortTab='bar'");assert.equal(run('buyBaseInformation(key)'),false);
 run("lastPortTab='market';p.rep['Republican Shipping']=19");assert.equal(run('buyBaseInformation(key)'),false);
 run("p.rep['Republican Shipping']=20;doAction('buybaseinfo:'+key)");
 assert.ok(run("p.credits===100&&!buyBaseInformation(key)&&p.notebook[bookKey].marketReport&&!p.notebook[bookKey].landed"));
 assert.ok(run("chartBaseEntries().some(([,e])=>e.name==='Oder Shipyard')&&knownSystems().has('New Berlin')&&!systemSurveyed('New Berlin')"));
 run("save();startPilot('free');mountViewer=()=>{};const researched=[];const quote=quoteAt;quoteAt=(g,s,port)=>{if(s.name==='New Berlin')researched.push(port);return quote(g,s,port)};bestSurveyedBid(U.goods[0]);quoteAt=quote;");
 assert.deepEqual(JSON.parse(run('JSON.stringify(researched)')),['Oder Shipyard']);
 assert.ok(run("p.credits===100&&!p.visited.includes('New Berlin')&&Object.values(p.notebook).filter(e=>e.system==='New Berlin').length===1"));
 run("p.port='LPI Sugarland';lastPortTab='bar';barIndex=2;p.rep['Republican Shipping']=20");
 assert.ok(run("baseInformationOffers().some(o=>o.station.name==='Essen Station')"));
 run("recordObservation('station',['New Berlin','Essen Station'],'Essen Station','Landing clearance',{},'New Berlin')");
 assert.ok(run("!baseInformationOffers().some(o=>o.station.name==='Essen Station')"));
});

test('buying a known silhouette grants the listing once across every seller and leaves the original sighting intact',()=>{
 const {run}=game();run(`mountViewer=()=>{};arrive('Texas');mode='station';p.port='Beaumont Base';lastPortTab='bar';p.rep={Junkers:40,'Liberty Rogues':40};p.credits=4000;
  recordObservation('station',['Hudson','Dawson Base'],'Dawson Base','Visual identification',{model:3},'Hudson');barIndex=1;
  const sale=baseInformationOffers()[0];buyBaseInformation(sale.key);barIndex=4;
  const entry=p.notebook[JSON.stringify(['station',['Hudson','Dawson Base']])];`);
 assert.ok(run("entry.source==='Visual identification'&&entry.model===3&&entry.marketReport&&p.credits===0"));
 assert.equal(run("baseInformationOffers().some(o=>o.station.name==='Dawson Base')"),false);
});
