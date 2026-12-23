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

test('an early answer lets the lighter pass clear, then follows it through the patrol turn',()=>{
 const {run}=game();
 const sample=run(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:6};
  spawnLocal();enterFlight();placeWitnessArrival('New York');
  let closest=Infinity,farthest=0,clear=1;
  for(let i=0;i<840;i++){
   updateFlight(.05);
   if(i===16){
    if(!sensorVisible(witnessFollowFix()))throw Error('Missing initial guidance');
    doAction('rell:join');
    if(sensorVisible(witnessFollowFix()))throw Error('Duplicate flight guide');
   }
   const lighter=witnessShip('lighter'),delta=V.sub(lighter.pos,flight.pos);
   closest=Math.min(closest,V.len(delta));
   if(witnessState().link?.seal){
    farthest=Math.max(farthest,V.len(delta));
    clear=Math.min(clear,V.dot(flight.direction[2],V.unit(delta)));
   }
  }
  return {closest,farthest,clear,leg:witnessState().freightLeg,heard:witnessState().heard};
 })()`);
 assert.ok(sample.closest>20&&sample.farthest>75&&sample.farthest<110,JSON.stringify(sample));
 assert.ok(sample.clear>.97&&sample.leg===2&&sample.heard===6,JSON.stringify(sample));
});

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

test('Orders follow Milo’s live link, preserve the decision and point to the canteen',()=>{
 const run=crossing();
 assert.match(run('assignmentText()'),/230 m .*6 s to copy/);
 run("near(120);updateWitness(6);reload();near(120)");
 assert.match(run('assignmentText()'),/Permit copied/);
 run('waitFor(6);near(120)');
 assert.match(run('assignmentText()'),/Relay permit or Keep private/);
 run("tend('file');reload()");
 assert.match(run('assignmentText()'),/Permit witnessed/);
 run("finish();dockAt(obj())");
 assert.match(run('assignmentText()'),/terraformers’ canteen.*flight record/);
});

test('a lost lighter releases its formation immediately, even across a reload',()=>{
 const run=crossing();
 run("waitFor(6);near(150);tend('keep');waitFor(7)");
 assert.match(run('assignmentText()'),/orders to fire/);
 run('const lost=lighter();lost.dead=true;witnessLoss(lost,false)');
 assert.ok(run("!flight.auto&&!flight.autoMode&&!link().wing"));
 assert.match(run('assignmentText()'),/lighter is gone.*Private permit copy/);
 run('reload()');
 assert.ok(run("!flight.auto&&!flight.autoMode&&!copperHelmControl()"));
 assert.doesNotMatch(run('assignmentText()'),/Follow Milo/);
});

test('Copper Reach travel controls hand off to the receiver and return for the landing ring',()=>{
 const run=crossing();
 assert.ok(run('!copperHelmControl()'));
 run("waitFor(6);near(120);tend('file');finish();const plot=copperHelmControl()");
 assert.equal(run('plot.label'),'Plot course to Copper Reach');
 run('doAction(plot.action);const course=flight.localCourse;doAction(plot.action)');
 assert.ok(run('course&&course===flight.localCourse&&course.destination===obj().id&&!copperHelmControl()'));
 assert.match(run('assignmentText()'),/trade lanes/);
 run(`manualFlight(false);
   flight.pos=V.add(navigationPoint(obj()),[0,1600,0]);focusId=null;doAction(plot.action);`);
 assert.ok(run("!flight.localCourse&&copperHelmControl().key==='KeyN'"));
 run('doAction(copperHelmControl().action)');
 assert.equal(run('copperHelmControl().label'),'Dock at Copper Reach');
 run('doAction(copperHelmControl().action)');
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='dock'&&!copperHelmControl()"));
});

test('the clearance clock survives restoring the lighter during Milo’s plea and the final open channel',()=>{
 const run=crossing();
 run(`waitFor(6);near(120);
 const end=witnessCallEnd(witnessState());
 const fullWindow=end-witnessState().age;
 const take=witnessRadio.plea,spoken=[];
 AudioDeck.speak=(line,name,time)=>spoken.push([line,name,time]);
 const left=()=>witnessCallEnd(witnessState())-witnessState().age;
 updateWitness(3.5);const remaining=left();reload();`);
 assert.ok(run('end===witnessCallEnd(witnessState())&&remaining===left()'));
 assert.ok(run('Math.abs(fullWindow-9.27)<.02&&witnessSeconds.plea===7.04'));
 assert.ok(run('spoken.some(([line,name,time])=>line===take[1]&&name===take[0]&&Math.abs(time-3.5)<.001)'));
 run('updateWitness(left()-2.12);spoken.length=0;reload()');
 assert.ok(run('Math.abs(left()-2.12)<.001&&!spoken.some(([line])=>line===take[1])'));
 run('updateWitness(left()-1);spoken.length=0;reload()');
 assert.ok(run('Math.abs(left()-1)<.001&&!spoken.some(([line])=>line===take[1])'));
 run('updateWitness(1.01);near(120);tend("file")');
 assert.ok(run('!link().filed&&witnessState().heard===7'));
 assert.ok(run('spoken.some(([line,,time])=>line===witnessRadio.order[1]&&time===.22)'));
 run('updateWitness(.6);spoken.length=0;reload()');
 assert.ok(run('spoken.some(([line,,time])=>line===witnessRadio.order[1]&&Math.abs(time-.82)<.001)'));
 run('delete witnessState().cue;spoken.length=0;reload()');
 assert.ok(run('spoken.some(([line,,time])=>line===witnessRadio.order[1]&&Math.abs(time-.6)<.001)'));
});

test('the receiver keeps progress separate from markup, and a sealed out-of-range copy can stay private',()=>{
 const run=crossing();
 run('const panel=()=>rellLinkBody(witnessState(),lighter());const before=panel();near(120);updateWitness(1)');
 assert.ok(run("panel()===before&&before.includes('data-rell-copy')"));
 run("waitFor(6);near(270)");
 assert.ok(run("panel().includes('data-rell-clock')&&panel().includes('rell:keep')&&!panel().includes('rell:file')"));
 run("tend('file');tend('keep')");
 assert.ok(run('link().private&&!link().filed'));
});

for(const result of ['private','late'])test('the patrol proceeds without a timely relay · '+result,()=>{
 const run=crossing();
 run("waitFor(6);near(150)");
 if(result==='private')run("tend('keep');reload();near(180);tend('file')");
 else run("waitFor(7);near(120);tend('file')");
 assert.ok(run('link().seal&&!link().filed'));
 run('finish()');
 assert.ok(run("p.sunwardWitness==='silence'&&!p.rellReceipt&&step().willardMeeting==='moon'"));
 assert.ok(run("!flight.auto&&!flight.autoMode&&copperHelmControl()?.key==='course'"));
 assert.equal(run('!!p.rellCopy'),result==='private');
 run("dockAt(obj());stationPage('bar');doAction('warning:open');doAction('warning:next');doAction('warning:next')");
 assert.ok(run("ui.innerHTML.includes('Sign the account')"));
 assert.equal(run("ui.innerHTML.includes('Permit '+p.rellCopy+' stays on your ship')"),result==='private');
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
 assert.ok(run("!p.weighHouse.sent&&!p.weighHouse.counted&&ui.innerHTML.includes('weigh:check')&&!ui.innerHTML.includes('weigh:6')"));
 run("weigh('check');reloadBar()");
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
 r("weigh('check');weigh('desk');meet();warn('private');warn('count')");
 assert.ok(r("!p.weighHouse.disclosure&&!ui.innerHTML.includes('Tell Kade the count')"));
});
for(const report of ['count','private'])for(const sign of [true,false])test('gate signature is independent of the tally · '+report+' / '+sign,()=>{
 const r=ledger(sign?'saved':'silence');
 r("visit();weigh('open');weigh('check');weigh('fare');meet();warn('next')");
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
 r("weigh('check');weigh('fare');meet()");
 assert.match(r("ui.innerHTML"),/met at the fish market/);
 assert.doesNotMatch(r("ui.innerHTML"),/when he lands/);
});
