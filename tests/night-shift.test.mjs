import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{system:'Leeds',port:pumpPort,chapter:5,contracts:6,senetSheltered:true,cargo:{'Food Rations':holdSize()-1,Oxygen:1}});
 beginStoryInterval();spawnLocal();stationPage('dispatch');
 const pump=o=>o.steps[0].variant===2&&o.steps[0].kind==='freightRecovery';
 const pay=o=>o.steps[0].variant===2&&o.steps[0].kind==='boardPrisoner';
 const idx=jobs().findIndex(pump),original=jobs()[idx],before=p.credits,food=U.goods.findIndex(g=>g.name==='Food Rations');
 const lots=view=>recoveryLots(original,idx,view);
 const sell=key=>doAction('clearhold:'+key);`);
 return run;
}

test('A full hold blocks ordinary freight. Sell just the quoted shortfall without touching the bonded locker',()=>{
 const run=pilot();
 assert.ok(run("recoveryShortage(original)===3&&contractRestriction(original)&&!startMission('job',0,original)&&!p.mission"));
 assert.ok(run("!recoveryShortage({steps:[recoveryStep(3,1,'test')]})"));
 run(`const lot=lots('board').find(l=>l.id===food),single=lots('board').find(l=>l.qty===1);
 sell(lot.key.replace(',3,',',4,'));stationPage('market');sell(lot.key);stationPage('dispatch')`);
 assert.ok(run('load()===holdSize()&&before===p.credits'));
 run("sell(single.key);sell(lot.key);sell(single.key)");
 assert.ok(run("recoveryShortage(original)===2&&!p.cargo.Oxygen"));
 run(`showCommissionBrief(idx);const due=p.credits+2*counterQuote(U.goods[food]).sell;sell(lots('brief')[0].key)`);
 assert.ok(run("p.credits===due&&!contractRestriction(original)&&holdSize()-load()===3"));
 run("doAction('job:'+idx);sell(lot.key)");
 assert.ok(run("p.mission.def.title===original.title&&p.credits===due"));
 run("p.mission.recovery.aboard=[1];p.cargo.Oxygen=1;const active=p.mission.def");
 assert.equal(run('recoveryShortage(active)'),1);
 run("stationPage('dispatch');sell(recoveryLots(active,-1,'active')[0].key)");
 assert.equal(run('recoveryShortage(active)'),0);
});

test('The optional pump and payroll stay findable across board turns without replacing local contracts',()=>{
 const run=pilot();
 run(`const visit=()=>{const a=jobs();p.shiftSettled=true;const base=jobs();delete p.shiftSettled;
 return a.length>=base.length&&JSON.stringify(a.slice(0,base.length))===JSON.stringify(base)};
 const boards=f=>{for(boardSeed=0;boardSeed<10;boardSeed++){
   const found=jobs().filter(f);
   if(!visit()||found.length!==1||!dispatchRivals(found[0].employer,found[0].system).includes(found[0].targetFaction))return false;
 }return true}`);
 assert.ok(run("nightShiftLead()==='bearings'&&boards(pump)"));
 run("p.shiftDelivered=true");
 assert.equal(run("nightShiftLead()"),'');
 run("p.pumpReceipt={system:p.system,port:pumpPort,filed:true}");
 assert.equal(run("nightShiftLead()"),'');
 run("p.pumpReceipt.heard=true;p.notebook={pump:{type:'station',name:pumpPort,system:p.system,pumpNote:'heard'}}");
 assert.ok(run("nightShiftLead()==='payroll'&&boards(pay)"));
 run("p.notebook.pump.payrollNote='filed'");
 assert.equal(run("nightShiftLead()"),'');
});

test('The bill points at the actual station on the local chart and does not start a job',()=>{
 const run=pilot();
 run("p.port='Leeds';stationPage('concourse');doAction('pantry:tobin')");
 assert.match(run('nightShiftCard()'),/Cobalt Crossing/);
 run("doAction('shiftchart')");
 assert.ok(run("page==='map'&&chart.selected===world.find(e=>e.name===pumpPort).id&&!p.mission"));
});

test('Refreshed or refused offers cannot trade from an old quote or bypass a hostile sponsor',()=>{
 const run=pilot();
 run(`const order=lots('board')[0],shiftSponsor=original.employer,oldSeed=boardSeed;
 doAction('refreshjobs');sell(order.key)`);
 assert.ok(run("boardSeed!==oldSeed&&p.credits===before&&load()===holdSize()"));
 run(`boardSeed=oldSeed;p.arrivalStandings=true;p.rep[shiftSponsor]=-20;sell(order.key)`);
 assert.ok(run('!dispatchEmployers().length&&!jobs().length&&p.credits===before&&load()===holdSize()'));
});

test('Free flight and other ports keep their own leads and crew notes',()=>{
 const run=pilot();
 run("p.slot='free'");
 assert.equal(run('nightShiftLead()'),'');
 run("p.slot='classic';p.pumpReceipt={system:p.system,port:'Leeds',filed:true,heard:true};p.notebook={other:{name:'Leeds',system:p.system,type:'planet',pumpNote:'heard'}}");
 assert.equal(run('nightShiftLead()'),'bearings');
 run("p.shiftSettled=true");
 assert.equal(run('nightShiftLead()'),'');
});
