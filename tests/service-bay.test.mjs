import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function berth(){
 const {run}=game();
 run("mountViewer=()=>{};p=newPilot('classic');p.port='Pittsburgh';spawnLocal();stationPage('concourse')");
 return run;
}

test('a failed projector or a worn thruster alone exposes the repair counter',()=>{
 const run=berth();
 run("p.hull=maxHull();p.projectorIntegrity=0");
 assert.match(run('stationTabs()'),/data-action="service"/);
 run("doAction('service')");
 assert.match(run('ui.innerHTML'),/Projector<\/span><b>0%/);
 run("const credits=p.credits;doAction('supply:repair')");
 assert.ok(run("p.credits===credits-120&&projectorIntegrity()===1"));
 assert.doesNotMatch(run('stationTabs()'),/data-action="service"/);
 run("pilotThrusterLocker().cases[0].wear=.2");
 assert.match(run('stationTabs()'),/data-action="service"/);
 assert.match(run('serviceBody()'),/Thruster repairs/);
});

for(const type of ['bats','bots'])test('one '+type+' can be afforded without a pack and stays aboard after reload',()=>{
 const run=berth();
 run(`p.credits=repairSupplyPrice.${type};p.${type}=0;doAction('service');
  const buy=()=>doAction('onesupply:${type}');
  doAction('supply:${type}')`);
 assert.equal(run('p.'+type),0);
 run("buy();buy();startPilot('classic')");
 assert.ok(run(`p.credits===0&&p.${type}===1`));
 run(`doAction('service');doAction('sellsupply:${type}');p.${type}=ship().repairCapacity;buy()`);
 assert.ok(run(`p.credits===repairSupplyPrice.${type}&&p.${type}===ship().repairCapacity`));
 assert.equal(run("buySingleRepairSupply('missiles')"),false);
 assert.equal(run(`p.port=null;p.${type}=0;buySingleRepairSupply('${type}')`),false);
});
