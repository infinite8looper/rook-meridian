import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Texas bar informants quote the eleven original prices for three physical passage fixes',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.rep={'Bounty Hunters Guild':40,'Liberty Rogues':40,Junkers:20};mode='station';lastPortTab='bar'`);
 const prices=JSON.parse(run(`JSON.stringify(Object.fromEntries(Object.entries(texasBarAgents).filter(([port])=>port!=='LPI Huntsville').map(([port,agents])=>{
  p.port=port;return [port,agents.flatMap((_,i)=>{barIndex=i;const offer=barCoordinateOffers()[0];return offer?[[offer.contact.destination,offer.price]]:[]})];
 })))`));
 assert.deepEqual(prices.Houston,[['California',7000],['New York',7500]]);
 assert.deepEqual(prices['Beaumont Base'].map(a=>a[1]),[5000,4500,5500,3000,2500,3100]);
 assert.deepEqual(prices['Battleship Atchafalaya'],[['Hudson',7000],['Hudson',6500]]);
 assert.deepEqual(prices['LPI Sugarland'],[['Hudson',8000]]);
 run("p.port='LPI Huntsville'");
 assert.equal(run('barCoordinateOffers().length'),0);
});

test('the scout sells one unknown coordinate at the agreed price and the exact discovery survives reload',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.port='Beaumont Base';
  mode='station';lastPortTab='bar';barIndex=4;p.rep={'Liberty Rogues':40};p.credits=2499;
  const offer=barCoordinateOffers()[0],id=offer.id,fix=locationKey(offer.contact);`);
 assert.equal(run('buyPassageTip(id)'),false);
 run("p.credits=2600;p.rep.Junkers=20;barIndex=2");assert.equal(run('buyPassageTip(id)'),false);
 run("barIndex=4;lastPortTab='market'");assert.equal(run('buyPassageTip(id)'),false);
 run("lastPortTab='bar'");assert.ok(run('buyPassageTip(id)'));
 assert.ok(run("p.credits===100&&!barCoordinateOffers()[0]&&!buyPassageTip(id)&&!p.charted?.Texas"));
 run('p=JSON.parse(localStorage.getItem(slotKey(p.slot)));spawnLocal(true)');
 assert.ok(run("p.credits===100&&p.localDiscoveries[fix].position.every((v,i)=>v===offer.contact.pos[i])"));
 assert.ok(run("locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='Hudson'))&&!locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='California'))"));
 assert.ok(run("Object.values(p.notebook).some(e=>e.name===offer.contact.name&&e.type==='hole')"));
 run("p.port='Houston';p.rep['Bounty Hunters Guild']=40;p.charted={Texas:true};barIndex=0");
 assert.equal(run('barCoordinateOffers().length'),0);
});


test('the seller checks their own faction standing at the moment of sale',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.charted={};mode='station';lastPortTab='bar';p.credits=10000`);
 for(const [port,index,faction,minimum] of [['Houston',1,'Bounty Hunters Guild',40],['Beaumont Base',2,'Junkers',20],['Beaumont Base',3,'Liberty Rogues',40]]){
  run(`p.port=${JSON.stringify(port)};barIndex=${index};p.rep.Junkers=90;p.rep['Liberty Rogues']=90;p.rep['Bounty Hunters Guild']=90;p.rep[${JSON.stringify(faction)}]=${minimum-1}`);
  assert.equal(run('barCoordinateOffers().length'),0);
  run(`p.rep[${JSON.stringify(faction)}]++`);
  const id=run('barCoordinateOffers()[0].id');
  run(`p.rep[${JSON.stringify(faction)}]--`);
  assert.equal(run(`buyPassageTip(${JSON.stringify(id)})`),false);
  assert.equal(run('p.credits'),10000);
 }
});

test('eight salvage contacts sell individual bearings at +60 without exposing other wrecks or their cargo',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.visited=['Texas'];p.charted={};p.knownPassages={};mode='station';lastPortTab='bar';p.credits=8000;`);
 const records=[
  ['Houston',0,'Bounty Hunters Guild','Last Writ',7000],['Houston',1,'Bounty Hunters Guild','Cold Store',4000],
  ['LPI Huntsville',0,'Bounty Hunters Guild','Last Writ',6000],
  ['Battleship Atchafalaya',0,'Bounty Hunters Guild','Switch Tender',8000],['Battleship Atchafalaya',1,'Bounty Hunters Guild','Last Writ',5000],
  ['Beaumont Base',2,'Junkers','Glass Dividend',8000],['Beaumont Base',3,'Liberty Rogues','Glass Dividend',5000],['Beaumont Base',5,'Liberty Rogues','Glass Dividend',4000]
 ];
 for(const [port,index,faction,ship,price] of records){
  run(`p.port=${JSON.stringify(port)};barIndex=${index};p.rep[${JSON.stringify(faction)}]=59`);
  assert.equal(run("barCoordinateOffers().some(o=>o.contact.kind==='wreck')"),false);
  run(`p.rep[${JSON.stringify(faction)}]++`);
  assert.deepEqual(JSON.parse(run("JSON.stringify(barCoordinateOffers().filter(o=>o.contact.kind==='wreck').map(o=>[o.contact.name,o.price]))")),[[ship,price]]);
 }
 run(`p.port='Battleship Atchafalaya';barIndex=0;
  const offer=barCoordinateOffers().find(o=>o.contact.kind==='wreck'),coordId=offer.id;
  const wreck=()=>world.find(e=>e.name==='Switch Tender');p.credits=7999;`);
 assert.equal(run('buyPassageTip(coordId)'),false);
 run('p.credits=8000');assert.ok(run('buyPassageTip(coordId)'));
 assert.ok(run("p.credits===0&&!buyPassageTip(coordId)&&!graveState(wreck())?.open&&!p.cargo['Gate/Lane Parts']"));
 run("p=JSON.parse(localStorage.getItem(slotKey(p.slot)));spawnLocal(true)");
 run('notebookReconcile();save();p=JSON.parse(localStorage.getItem(slotKey(p.slot)));notebookReconcile()');
 assert.ok(run("chartContactVisible(wreck())&&p.localDiscoveries[locationKey(wreck())].position.every((v,i)=>v===wreck().pos[i])"));
 assert.ok(run("world.filter(e=>e.outerWreck&&e.kind==='wreck'&&locationKnown(e)).length===1&&!Object.values(p.notebook).some(e=>e.name===wreck().name)"));
 assert.ok(run("!locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='Hudson'))"));
 run("flight.pos=V.add(wreck().pos,[0,0,-200]);enterFlight();updateDiscoveries();notebookReconcile();save();startPilot('free')");
 assert.ok(run("!p.localDiscoveries[locationKey(wreck())].bearingOnly&&Object.values(p.notebook).some(e=>e.name===wreck().name&&e.podPaint)"));
});

test('Houston’s second Guild contact sells the Cold Store bearing once, leaving its cargo sealed',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');mode='station';p.port='Houston';lastPortTab='bar';barIndex=1;
  p.rep={'Bounty Hunters Guild':60};p.credits=3999;
  const depot=()=>world.find(e=>e.texasDepot),id=barCoordinateOffers().find(o=>o.contact===depot()).id;`);
 assert.equal(run('buyPassageTip(id)'),false);
 run("p.credits=4000;barIndex=0");assert.equal(run('buyPassageTip(id)'),false);
 run("barIndex=1;doAction('buyfix:'+id);notebookReconcile();save();startPilot('free');");
 assert.ok(run("p.credits===0&&locationKnown(depot())&&p.localDiscoveries[locationKey(depot())].bearingOnly"));
 assert.ok(run("depot().podHP===4000&&!p.cargo.Superconductors&&!Object.values(p.notebook).some(e=>e.texasDepot)"));
 run("mode='station';lastPortTab='bar';barIndex=1;p.credits=4000");
 assert.ok(run("!buyPassageTip(id)&&p.credits===4000"));
});
