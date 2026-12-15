// Exercise the buyer sheet, pilot log and Best path through delivery.
// Start with four aging cases on a preloaded, independent pilot.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';

const folder=process.argv[2];
if(folder)mkdirSync(folder,{recursive:true});
const {run}=game();
function record(name){
 const pilot=JSON.parse(run("save();localStorage.getItem(slotKey('free'))"));
 if(folder)writeFileSync(join(folder,name+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
}
run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('free');arrive('New Tokyo');p.port='Shinagawa Station';p.credits=12000;p.visited=[p.system];
 spawnLocal();stationPage('market');
 const meal='Luxury Food',id=U.goods.findIndex(g=>g.name===meal),port='Roppongi Station';
 const route=()=>tradeMarkets(U.goods[id],true).find(row=>row.port===port).local;
 const amount=4,cost=160,startingCash=p.credits,act=doAction;
 p.credits-=cost*amount;receiveCommodity(meal,amount,cost);p.cargoAge={[meal]:62};`);
record('quote');
run(`act('stock:hold');act('pickware:'+id);counter.qty=amount;
 act('tradebid:compare');const estimate=perishableBid(meal,amount,route());
 act('tradebid:pin'+encodeURIComponent(JSON.stringify([p.system,port])));
 launch();finishApproach();`);
assert.equal(run('p.tradeLead?.port===port'),true);
record('departure');
run(`act('log');act('tradebid:locate');`);
assert.equal(run('getE(chart.selected)?.name'),"Roppongi Station");
run(`act('lanedock:'+chart.selected);
 const start=simTime;let ridden=false;
 for(let tick=0;tick<2400&&mode==='flight';tick++){updateFlight(.05);if(transit?.lane)ridden=true}
 const elapsed=simTime-start;if(mode==='approach')finishApproach();`);
console.log(run("JSON.stringify([estimate,elapsed,ridden,p.cargo[meal],mode,p.port])"));
assert.equal(run("ridden&&p.port===port&&mode==='station'&&p.cargo[meal]===estimate.remaining&&p.tradeLead.spoiled===1"),true);
record('delivery');
run(`stationPage('market');act('stock:hold');act('pickware:'+id);act('transact');save();startPilot('free');
 stationPage('market');act('stock:hold');act('pickware:'+id);act('transact');act('transact');`);
console.log(run("JSON.stringify([p.credits-startingCash,p.tradeLead])"));
assert.equal(run('p.tradeLead.sold===3&&p.credits-startingCash===2720&&p.tradeLead.stockCost===640'),true);
record('receipt');
