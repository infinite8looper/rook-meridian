import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function crossing(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
 p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:6};
 spawnLocal();enterFlight();updateWitness(.1);renderer.cam=flightCamera(0);
 const tend=key=>doAction('rell:'+key),lighter=()=>witnessShip('lighter');
 const reload=()=>{save();startPilot('classic')};
 const near=n=>{flight.pos=V.add(lighter().pos,[0,n,0])};
 near(150);tend('file');tend('join');
 const link=()=>witnessState().link;
 const waitFor=heard=>{for(let i=0;i<650&&witnessState().heard<heard;i++){near(120);updateLocalWorld(.1)}};
 const finish=()=>{for(let i=0;i<400&&step().kind==='witness';i++)updateLocalWorld(.1)};`);
 return run;
}

test('Rell needs a continuous short-range copy and his live reply, including after reload',()=>{
 const run=crossing();
 assert.ok(run("!witnessCameraActive()&&getE(flight.auto)===lighter()&&flight.autoMode==='formation'&&!link().filed"));
 run("updateWitness(4);near(231);updateWitness(.1);near(230);updateWitness(3);tend('file')");
 assert.ok(run('link().seconds===3&&!link().seal&&!link().filed'));
 run("reload();near(230);updateWitness(3);const receipt=link().seal;tend('file')");
 assert.ok(run('receipt&&!link().filed&&getE(flight.auto)===lighter()'));
 run("waitFor(6);near(231);tend('file')");
 assert.ok(run('!link().filed&&witnessState().heard===6'));
 run("near(125);tend('file');tend('keep');reload()");
 assert.ok(run("link().filed&&!link().private&&link().seal===receipt"));
 run('finish()');
 assert.ok(run("p.sunwardWitness==='saved'&&p.rellReceipt.seal===receipt&&step().willardMeeting==='moon'"));
 assert.ok(run("!bolts.some(b=>b.witnessVolley)&&!p.rellTurret&&!flight.auto&&world.filter(e=>e.witnessDeparture).length===3"));
});

for(const result of ['private','late'])test('the patrol proceeds without a timely relay · '+result,()=>{
 const run=crossing();
 run("waitFor(6);near(150)");
 if(result==='private')run("tend('keep');reload();near(180);tend('file')");
 else run("waitFor(7);near(120);tend('file')");
 assert.ok(run('link().seal&&!link().filed'));
 run('finish()');
 assert.ok(run("p.sunwardWitness==='silence'&&!p.rellReceipt&&step().willardMeeting==='moon'"));
});

for(const sign of [true,false])test('the personal receiver keeps the pilot’s '+(sign?'signed':'private')+' account across a declined roster',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,system:'California',port:'California Minor',
 sunwardWitness:'saved',rellReceipt:{seal:'SR–200',logged:11},willardInvited:true});
 p.mission={source:'story',index:2,step:2,system:p.system,n:0,willardRevision:6};
 spawnLocal();stationPage('bar');doAction('warning:open');doAction('warning:withhold');
 const advance=()=>doAction('warning:next');advance();advance();`);
 assert.ok(run("!p.rellStatement&&ui.innerHTML.includes('SR–200')&&ui.innerHTML.includes('Sign the account')"));
 run(`doAction('warning:${sign?'next':'withhold'}');for(let i=0;i<12&&!p.mission.canteenPhase;i++)advance();
 doAction('warning:decline');advance();save();startPilot('classic');`);
 assert.equal(run('p.rellStatement.signed'),sign);
 assert.match(run('rellStatementLog()'),sign?/signed account/:/only copy/);
 assert.ok(run("!p.mission&&p.willardBookmark.phase==='reoffer'&&!p.lonnerBulletin"));
 run("stationPage('bar');doAction('acceptstory');advance();doAction('warning:accept');advance();advance()");
 assert.ok(run("p.lonnerBulletin&&ui.innerHTML.includes('canteen-wire')&&rellStatementLog().includes('SR–200')"));
});

for(const [outcome,decision] of [['saved','fare'],['silence','desk']])test('Willow Reach remembers the crossing and the corrected tally · '+outcome,()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:3,system:'California',port:'Los Angeles',
 sunwardWitness:'${outcome}',rellStatement:{signed:${outcome==='saved'}}});
 spawnLocal();stationPage('concourse');const weigh=key=>doAction('weigh:'+key),funds=p.credits;
 const reloadBar=()=>{save();startPilot('classic');stationPage('bar')};
 weigh('open')`);
 assert.ok(run("!p.weighHouse&&ui.innerHTML.includes('Ask about the scales')"));
 run("doAction('dock:bar');weigh('open')");
 assert.match(run('ui.innerHTML'),outcome==='saved'?/dented cup/:/hitting the deck/);
 run("weigh('fare');weigh(5);reloadBar()");
 assert.ok(run("!p.weighHouse.sent&&ui.innerHTML.includes('What did the galley count')"));
 run("weigh(7);weigh(6);reloadBar()");
 assert.match(run('ui.innerHTML'),outcome==='saved'?/same channel/:/pilot’s signature/);
 run(`weigh('${decision}');weigh('desk');weigh('fare');weigh('stub');reloadBar()`);
 assert.equal(run('p.weighHouse.sent'),decision);
 assert.ok(run("!p.weighHouse.collected&&p.log.filter(x=>x.startsWith('Willow Reach · ')).length===1&&funds===p.credits&&!p.mission"));
 run("p.system='New York';p.port='Manhattan';spawnLocal();stationPage('bar')");
 assert.equal(run("ui.innerHTML.includes('Unroll the stub')"),decision==='fare');
 run("weigh('stub');weigh('stub');reloadBar()");
 assert.equal(run("p.log.filter(x=>x.includes('sixth fare was used')).length"),decision==='fare'?1:0);
 assert.match(run('rellStatementLog()'),decision==='fare'?/sixth fare was used/:/six marks in chalk/);
});

function ledger(outcome){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',rank:5,
  sunwardWitness:'${outcome}',willardInvited:true,port:null});
 p.mission={source:'story',index:2,step:2,system:p.system,n:0,willardRevision:6};
 spawnLocal();enterFlight();buildStage(false);
 const weigh=k=>doAction('weigh:'+k),warn=k=>doAction('warning:'+k);
 const visit=()=>{p.port='Los Angeles';stationPage('bar')};
 const reloadBar=()=>{save();startPilot('classic');stationPage('bar')};
 const meet=()=>{p.port='California Minor';stationPage('bar');warn('open');warn('next')}`);
 return run;
}
test('the log shows the berth on the local chart without changing the appointment',()=>{
 const r=ledger('saved');
 r("const meeting=obj().id;weigh('chart');openPage('log')");
 assert.ok(r("page==='log'&&ui.innerHTML.includes('weigh:chart')"));
 r("weigh('chart')");
 assert.ok(r("page==='map'&&chart.level==='local'&&chartSelectedContact().name==='Los Angeles'&&obj().id===meeting"));
 r("p.system='New York';openPage('log');weigh('chart')");
 assert.ok(r("page==='log'&&!ui.innerHTML.includes('weigh:chart')"));
});
for(const outcome of ['saved','silence'])test('the ledger keeps the correct witness, permit and both tickets · '+outcome,()=>{
 const r=ledger(outcome);
 r("visit();weigh('open');weigh('number');weigh('stamp');weigh('held')");
 assert.ok(r("!p.weighHouse.reply"));
 r(outcome==='saved'?"p.rellReceipt={seal:'SR–620'};weigh('stamp')":"p.rellCopy='SR–620';weigh('held')");
 assert.equal(r('p.weighHouse.reply'),outcome==='saved'?'stamp':'held');
 r("weigh('number');weigh('ward');weigh('cups');reloadBar()");
 assert.equal(!!r('p.weighHouse.number'),outcome==='silence');
 assert.ok(r("p.weighHouse.ward&&p.weighHouse.cups&&ui.innerHTML.includes('replacement')"));
 r("weigh('sister');weigh('brother')");
 assert.equal(r('p.weighHouse.reply'),outcome==='saved'?'sister':'brother');
 r("weigh('6');weigh('desk');meet();warn('private');warn('count')");
 assert.ok(r("!p.weighHouse.disclosure&&!ui.innerHTML.includes('Tell Kade the count')"));
});
for(const report of ['count','private'])for(const sign of [true,false])test('gate signature is independent of the tally · '+report+' / '+sign,()=>{
 const r=ledger(sign?'saved':'silence');
 r("visit();weigh('open');weigh('6');weigh('fare');meet();warn('next')");
 assert.ok(r("!p.rellStatement&&!p.weighHouse.disclosure&&ui.innerHTML.includes('Tell Kade the count')"));
 r("warn('"+report+"');warn('count');warn('private');warn('later');reloadBar();doAction('acceptstory')");
 assert.equal(r("p.weighHouse.disclosure"),report);
 assert.match(r("ui.innerHTML"),report==='count'?/galley roll/:/space there/);
 if(report==='count')r("warn('next')");
 r("warn('next')");
 assert.match(r("ui.innerHTML"),/Sign the account/);
 r("warn('"+(sign?'next':'withhold')+"');warn('private');save();startPilot('classic')");
 assert.equal(r("p.rellStatement.signed"),sign);
 assert.match(r("rellStatementLog()"),report==='count'?/Kade heard the count/:/left the bench/);
});
test('landing clears the completed detour so a direct chart reopen follows the appointment',()=>{
 const r=ledger('saved');
 r("openPage('log');weigh('chart');const market=chartSelectedContact();stack.length=0;enterFlight();dockAt(market)");
 assert.ok(r("weighHouseHere()&&step().willardMeeting==='moon'&&!chart.selected"));
 r("finishLaunch();openPage('map')");
 assert.ok(r("chart.level==='local'&&chartSelectedContact()===obj()&&obj().name==='California Minor'"));
});
test('inspect the exchange stamp at the market and return to the same count',()=>{
 const r=ledger('saved');
 r("visit();weigh('inspect');notebookReconcile();const cupKey=JSON.stringify(['artifact','haven-cup'])");
 assert.ok(r("mode==='station'&&!p.notebook[cupKey]"));
 r("weigh('open');weigh('ward');weigh('inspect');const cup=p.notebook[cupKey],preview=notebookModel(cup)");
 assert.ok(r("page==='notebook'&&notebookChoice===cupKey&&preview.depthTest&&preview.mesh.p.length>30000"));
 assert.ok(r("preview.mesh.p.every(Number.isFinite)&&preview.mesh.n.every(Number.isFinite)&&preview.mesh.n.length===preview.mesh.p.length"));
 assert.match(r('notebookNote(cup)'),/VOID/);
 r("back()");
 assert.ok(r("lastPortTab==='bar'&&p.weighHouse.ward&&!p.weighHouse.counted"));
 r("weigh('6');weigh('fare');meet()");
 assert.match(r("ui.innerHTML"),/met at the fish market/);
 assert.doesNotMatch(r("ui.innerHTML"),/when he lands/);
});
