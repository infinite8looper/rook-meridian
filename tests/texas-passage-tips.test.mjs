import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Texas bar informants quote the eleven original prices for three physical passage fixes',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.rep={'Bounty Hunters Guild':40,'Liberty Rogues':40,Junkers:20};mode='station';lastPortTab='bar'`);
 const prices=JSON.parse(run(`JSON.stringify(Object.fromEntries(Object.entries(texasPassageAgents).map(([port,agents])=>{
  p.port=port;return [port,agents.map((_,i)=>{barIndex=i;const offer=localPassageOffer();return [offer.hole.destination,offer.price]})];
 })))`));
 assert.deepEqual(prices.Houston,[['California',7000],['New York',7500]]);
 assert.deepEqual(prices['Beaumont Base'].map(a=>a[1]),[5000,4500,5500,3000,2500,3100]);
 assert.deepEqual(prices['Battleship Atchafalaya'],[['Hudson',7000],['Hudson',6500]]);
 assert.deepEqual(prices['LPI Sugarland'],[['Hudson',8000]]);
 run("p.port='LPI Huntsville'");
 assert.equal(run('localPassageOffer()'),null);
});

test('the scout sells one unknown coordinate at the agreed price and the exact discovery survives reload',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.port='Beaumont Base';
  mode='station';lastPortTab='bar';barIndex=4;p.rep={'Liberty Rogues':40};p.credits=2499;
  const offer=localPassageOffer(),id=offer.id,fix=locationKey(offer.hole);`);
 assert.equal(run('buyPassageTip(id)'),false);
 run("p.credits=2600;p.rep.Junkers=20;barIndex=2");assert.equal(run('buyPassageTip(id)'),false);
 run("barIndex=4;lastPortTab='market'");assert.equal(run('buyPassageTip(id)'),false);
 run("lastPortTab='bar'");assert.ok(run('buyPassageTip(id)'));
 assert.ok(run("p.credits===100&&!localPassageOffer()&&!buyPassageTip(id)&&!p.charted?.Texas"));
 run('p=JSON.parse(localStorage.getItem(slotKey(p.slot)));spawnLocal(true)');
 assert.ok(run("p.credits===100&&p.localDiscoveries[fix].position.every((v,i)=>v===offer.hole.pos[i])"));
 assert.ok(run("locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='Hudson'))&&!locationKnown(world.find(e=>e.kind==='hole'&&e.destination==='California'))"));
 assert.ok(run("Object.values(p.notebook).some(e=>e.name===offer.hole.name&&e.type==='hole')"));
 run("p.port='Houston';p.rep['Bounty Hunters Guild']=40;p.charted={Texas:true};barIndex=0");
 assert.equal(run('localPassageOffer()'),null);
});


test('the seller checks their own faction standing at the moment of sale',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');p.knownPassages={};p.visited=['Texas'];p.charted={};mode='station';lastPortTab='bar';p.credits=10000`);
 for(const [port,index,faction,minimum] of [['Houston',1,'Bounty Hunters Guild',40],['Beaumont Base',2,'Junkers',20],['Beaumont Base',3,'Liberty Rogues',40]]){
  run(`p.port=${JSON.stringify(port)};barIndex=${index};p.rep.Junkers=90;p.rep['Liberty Rogues']=90;p.rep['Bounty Hunters Guild']=90;p.rep[${JSON.stringify(faction)}]=${minimum-1}`);
  assert.equal(run('localPassageOffer()'),null);
  run(`p.rep[${JSON.stringify(faction)}]++`);
  const id=run('localPassageOffer().id');
  run(`p.rep[${JSON.stringify(faction)}]--`);
  assert.equal(run(`buyPassageTip(${JSON.stringify(id)})`),false);
  assert.equal(run('p.credits'),10000);
 }
});
