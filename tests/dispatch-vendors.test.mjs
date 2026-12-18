import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Hearth weights three hiring factions by their local presence and books eight to twelve postings',()=>{
 const {run}=game();
 run("mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');p.port='Manhattan';spawnLocal();const candidates=dispatchEmployers()");
 assert.equal(run('JSON.stringify(candidates.map(([i,w])=>[factionLedgerNames[i],w]))'),
  JSON.stringify([['Liberty Navy',13],['Liberty Security Force',13],['Liberty Police, Inc.',30]]));
 assert.equal(run('JSON.stringify([0,13,13.0001,26,26.0001,55.999].map(n=>drawDispatchEmployer(candidates,()=>n/56)[0]))'),'[0,0,1,1,2,2]');
 run(`const sizes=new Set(),issuers=new Set();
 for(p.dispatchVisit=0;p.dispatchVisit<200;p.dispatchVisit++){
  const plans=terminalVendorPlans();sizes.add(plans.length);
  for(const plan of plans){
   issuers.add(plan.employer);
   if(plan.minDifficulty!==0||plan.maxDifficulty!==.112387)throw Error('Wrong local difficulty');
  }
 }
 const brief=()=>JSON.stringify(terminalVendorPlans().map(({roll,...plan})=>[plan,roll()]));
 const visited=brief();save();startPilot('classic');const restored=brief();`);
 assert.equal(run("Array.from(sizes).sort((a,b)=>a-b).join('/')"),'8/9/10/11/12');
 assert.equal(run('issuers.size'),3);
 assert.ok(run('visited===restored'));
});

test('Texas terminal approval and landing clearance have different standing thresholds',()=>{
 const {run}=game();
 run("mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');p.chapter=13;p.system='Texas';spawnLocal();const port=world.find(e=>e.name==='Beaumont Base');p.port=port.name;mode='station';const applicant={rankRequired:1,employer:'Junkers'}");
 assert.ok(run("dockingAllowed(port)&&factionStanding('Junkers')===-30"));
 assert.ok(run("!terminalVendorPlans().length&&!jobs().length&&dispatchBody().includes('No resident employer')"));
 for(const standing of [-20.01,-20,-19.99,0,60]){
  run('p.rep.Junkers='+standing);
  assert.equal(run('!!contractRestriction(applicant)'),standing<=-20);
  assert.equal(run('!!terminalVendorPlans().length'),standing>-20);
 }
 run("p.rep.Junkers=-19.99;const offer=jobs().find(j=>j.rankRequired===1);p.rep.Junkers=-20");
 assert.equal(run('offer.employer'),'Junkers');
 assert.equal(run("startMission('job',0,offer)"),false);
 run("p.rep.Junkers=-19.99;startMission('job',0,offer);save();startPilot('classic')");
 assert.ok(run("p.mission.employer==='Junkers'&&p.mission.def.employer==='Junkers'"));
});

test('ports without a public terminal keep their independent commission desk and older pilots retain prior standings',()=>{
 const {run}=game();
 run("mountViewer=()=>{};renderPortVista=()=>{};p=newPilot('classic');p.chapter=13;p.system='Omicron Minor';p.port='Toledo';spawnLocal()");
 assert.equal(run('terminalVendorPlans().length'),0);
 assert.equal(run('jobs().length'),3);
 run("delete p.arrivalStandings;delete p.dispatchRevision;p.rep.Junkers=-1;p.port='Manhattan'");
 assert.equal(run('terminalVendorPlans().length'),0);
 assert.match(run("contractRestriction({employer:'Junkers'})"),/Neutral standing/);
});

test('a resident issuer hires against a local opposing faction and the encounter carries the advertised allegiance',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=13;p.system='Colorado';spawnLocal();
 const port=sys().ports.find(q=>q.name==='Ouray Base');p.port=port.name;mode='station';
 p.rep.Xenos=60;
 const rivals=dispatchRivals('Xenos');
 let bounty;for(boardSeed=0;!bounty&&boardSeed<100;boardSeed++)bounty=jobs().find(j=>j.kind==='Bounty');
 if(!bounty||bounty.employer!=='Xenos'||!rivals.includes(bounty.targetFaction))throw Error('Wrong Ouray warrant');
 startMission('job',0,bounty);finishApproach();flight.pos=obj().pos.slice();updateBounty(.1);
 const wing=world.filter(e=>e.bountyLeg===0&&!e.dead);
 `);
 assert.ok(run("wing.length>0&&wing.every(e=>e.faction===bounty.targetFaction)&&factionAccord('Xenos',bounty.targetFaction)<=-20"));
 assert.ok(run("!dispatchRivals('Bounty Hunters Guild','Omicron Gamma').includes('Nomads')"));
 assert.ok(run("Object.keys(dispatchPopulationRows).length===systems.length&&Object.values(dispatchPopulationRows).every(row=>new Set(row).size===row.length)"));
});

function goldenRest(){
 const {run}=game();
 run(`mountViewer=()=>{};renderPortVista=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:13,pardonGranted:true,system:'Bering',port:'Freeport 2',credits:103101});
 const guild='Bounty Hunters Guild';
 p.rep[guild]=-28.92;p.rep.Zoners=0;p.rep.Unioners=-66.08;
 spawnLocal();stationPage('dispatch')`);
 return run;
}

test('Golden Rest distinguishes the landing authority from its sole employer and quotes the live broker price',()=>{
 const run=goldenRest();
 assert.match(run('dispatchBody()'),/Landing authority · Free Settlers.*above −20.*Warrant Guild · -28.92.*88,000 cr/);
 run("p.credits=85000");
 assert.match(run("dispatchBody()"),/3,000 cr short/);
 run("p.credits=103101;doAction('dispatchbroker')");
 assert.ok(run("lastPortTab==='bar'&&p.credits===103101&&factionStanding(guild)===-28.92&&ui.innerHTML.includes('reconcile:Bounty%20Hunters%20Guild')"));
 run("doAction('reconcile:Bounty%20Hunters%20Guild');doAction('dock:dispatch')");
 assert.ok(run("p.credits===15101&&factionStanding(guild)===60&&dispatchEmployers().length===1&&jobs().length>0"));
 assert.doesNotMatch(run('dispatchBody()'),/dispatchbroker|dispatchlead:/);
});

test('a nearby desk lead respects admission and does not charge, accept work or launch the ship',()=>{
 const run=goldenRest();
 run("const mark='dispatchlead:'+alternateDispatch().id");
 assert.match(run('dispatchBody()'),/Select Quiet Rest for launch/);
 run("p.rep.Independent=-20;doAction(mark)");
 assert.ok(run("!p.launchTarget&&!alternateDispatch()"));
 run("p.rep.Independent=0;doAction(mark);startPilot('classic')");
 assert.ok(run("p.launchTarget==='Bering I'&&!p.mission&&p.port==='Freeport 2'&&p.credits===103101"));
 run("launch();finishApproach()");
 assert.equal(run("target()?.name"),'Bering I');
 run("dockAt(target())");
 assert.ok(run("jobs().some(job=>!contractRestriction(job))"));
});
