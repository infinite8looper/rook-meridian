// Start with a purchase and two units of staged free salvage. Use the
// Contacts tractor, a pinned offer and the autopilot to deliver the mixed lot.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {game,portableFormat} from './seed-chapter.mjs';
const {run}=game();
run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('free');arrive('New Tokyo');p.port='Shinagawa Station';p.credits=12000;p.visited=[p.system];
 spawnLocal();stationPage('market');
 const fuel=U.goods.findIndex(g=>g.name==='H-Fuel'),yard='Yokohama Shipyard',n='H-Fuel';
 const take=qty=>recoverCommodity(add('salvage',n+' canister',flight.pos.slice(),{amount:qty,good:n,r:3,scale:2}));
 const act=doAction;
 tradeCommodity(fuel,4,false);launch();finishApproach()`);

const folder=process.argv[2];
if(folder)mkdirSync(folder,{recursive:true});
function record(name){
 const pilot=JSON.parse(run("save();localStorage.getItem(slotKey('free'))"));
 if(folder)writeFileSync(join(folder,name+'.json'),JSON.stringify({format:portableFormat,pilot})+'\n',{flag:'wx'});
}
run("jettison(fuel,2);save();startPilot('free');take(2)");
record('recover');
run("act('contacts');act('contactband:Loot')");
assert.ok(run("p.cargo[n]===4&&p.basis[n]===54"));
assert.ok(run("getE(navChoice)?.good===n&&ui.innerHTML.includes('Tractor 2 units')"));
run("act('contactpull:'+navChoice);for(let i=0;i<40;i++)updateFlight(.05)");
assert.ok(run("p.cargo[n]===6&&p.basis[n]===72&&p.credits===11568"));
record('compare');
run(`act('cargo');act('tradebid:cargo'+fuel);act('tradebid:pin'+encodeURIComponent(JSON.stringify([p.system,yard])));
 act('back');act('log');act('tradebid:locate')`);
assert.ok(run("page==='map'"));
assert.ok(run('getE(chart.selected)?.name===yard'));
run(`act('lanedock:'+chart.selected);
 const start=simTime;let ridden=false;
 for(let tick=0;tick<3600&&mode==='flight';tick++){updateFlight(.05);if(transit?.lane)ridden=true}
 const elapsed=simTime-start;if(mode==='approach')finishApproach();`);
console.log(run("JSON.stringify([elapsed,ridden,mode,p.port,p.cargo[n],p.credits])"));
assert.ok(run("ridden&&p.port===yard&&p.cargo[n]===6"));
record('sell');
run("stationPage('market');act('stock:hold');act('pickware:'+fuel);counter.qty=6;act('transact')");
assert.ok(run("p.credits===12324&&!p.cargo[n]&&p.tradeLead.receipts===756&&p.tradeLead.stockCost===432"));
console.log(run("JSON.stringify([p.credits,p.tradeLead])"));
