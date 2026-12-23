import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function pilot(kept,arrival,statement){
 const {run,context,updateFlightHud}=game();
 context.refreshOrders=updateFlightHud;
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:13,pardonGranted:true,orderContact:${kept},passageArrival:'${arrival}',passageStatement:${JSON.stringify(statement)},wardReply:'iona',mission:null});
 const visit=(system,port)=>{p.system=system;p.port=port;spawnLocal();stationPage('concourse')};
 const readMail=()=>doAction('dock:bar'),send=key=>doAction('copydesk:'+key);
 const news=()=>availablePortReports().find(r=>r.id==='green-copy');
 visit('New York','Manhattan');`);
 return run;
}

for(const [kept,arrival,statement,path,decision] of [
 [true,'both','read','service','file'],[false,'leader','listen','service','seal'],
 [false,'both','listen','civil','seal'],[true,'leader',undefined,'civil','file']
]){
 test('the Larch file follows '+[kept,arrival,statement,path,decision].join(' / ')+' through docked saves',()=>{
  const run=pilot(kept,arrival,statement);
  const ask=key=>{
   assert.ok(run(`ui.innerHTML.includes('data-action="copydesk:${key}"')`),key+' must be visible');
   run(`send('${key}')`);
  };
  const resume=()=>{
   const before=run('JSON.stringify(p.secondCopy)');
   run("startPilot('classic');readMail()");
   assert.equal(run('JSON.stringify(p.secondCopy)'),before);
  };
  assert.match(run('ui.innerHTML'),/A letter for Elias Rook/);
  const start=run('p.credits');
  run("send('civil');readMail();send('finish')");
  assert.equal(run('p.secondCopy'),undefined);
  assert.match(run('ui.innerHTML'),arrival==='both'?/answering to Captain/:/his hat on my knee/);
  if(path==='service'){
   if(!kept){
    run("send('call')");assert.equal(run('p.secondCopy'),undefined);
    ask('envelope');resume();assert.match(run('ui.innerHTML'),/bottom drawer/);
   }
   ask('call');resume();assert.match(run('ui.innerHTML'),/Orrel/);
  }else{
   ask('civil');resume();
   assert.match(run('ui.innerHTML'),/Waystation Nine/);
   run("send('permit')");assert.equal(run('p.secondCopy.step'),'register');
   run("visit('New York','Newark Station');readMail()");
  }
  ask('permit');
  assert.match(run('secondCopyLog()'),/Pale Reach Station/);
  run("visit('California','Willard Research Station');readMail()");
  ask('short');resume();ask('bond');ask('crew');resume();
  assert.match(run('ui.innerHTML'),statement==='read'?/signature is on the scan I sent Kade/:statement==='listen'?arrival==='both'?/called her captain/:/missing washer/:/pressure marks/);
  ask('carry');assert.match(run('ui.innerHTML'),/Foundry/);
  run("visit('New York','Pittsburgh');readMail()");
  assert.equal(run('news()'),undefined);
  ask(decision);resume();
  assert.match(run('ui.innerHTML'),/Wren/);
  assert.equal(run('!!news()'),decision==='file');
  if(decision==='file')assert.doesNotMatch(run('news().body.join()'),/Iona|Tes |Alder|Orrel/);
  ask('test');ask('near');resume();
  run("send('finish')");assert.equal(run('p.secondCopy.step'),'near');
  assert.match(run('ui.innerHTML'),/Return · open/);
  ask('far');run("send('finish')");assert.equal(run('p.secondCopy.step'),'control');
  ask('yard');resume();assert.match(run('ui.innerHTML'),/Yard · open/);
  ask('yard');assert.match(run('ui.innerHTML'),/Return · locked/);
  ask('finish');resume();
  assert.equal(run('p.secondCopy.step'),'done');
  assert.equal(run('p.orderContact'),kept);
  assert.equal(run('p.credits'),start);
  const record=run('secondCopyLog()');
  assert.match(record,arrival==='both'?/Iona took the first tow/:/tipped his hat/);
  assert.match(record,path==='civil'?/without calling the service/:/Orrel lifted/);
  assert.match(record,decision==='file'?/printed the correction/:/family box/);
  run("send('finish');for(let i=0;i<65;i++)log('Receipt '+i);save();startPilot('classic');logPage()");
  assert.ok(run('ui.innerHTML.includes(secondCopyLog())'));
  assert.equal(run('secondCopyLog()'),record);
 });
}
test('an earlier, unrecorded or independent pilot gets no invented history',()=>{
 const run=pilot(true,'both','read');
 for(const change of ["p.chapter=12","p.slot='free'","delete p.orderContact","delete p.passageArrival","delete p.pardonGranted","p.mission={source:'story',index:12}"]){
  assert.ok(run(`(()=>{const old=p;p={...old};${change};const empty=!secondCopyPage()&&!secondCopyLog()&&!secondCopyBody('bar');p=old;return empty})()`));
 }
});

test('plotting the letter selects the local berth, then the charted gate and the receiving port after transit',()=>{
 const run=pilot(false,'leader','listen');
 run("p.visited=['New York','California'];readMail();send('civil');doAction('copycourse')");
 assert.equal(run('p.launchTarget'),'Newark Station');
 run("startPilot('classic');launch();finishApproach()");
 assert.equal(run('getE(focusId).name'),'Newark Station');
 run("dockAt(laneRoutePort('Newark Station'));readMail();send('permit');doAction('copycourse')");
 assert.equal(run('routeEnd'),'California');
 assert.equal(run('getE(focusId).destination'),'California');
 run("startPilot('classic');launch();finishApproach();arrive('California')");
 assert.equal(run('getE(focusId).name'),'Willard Research Station');
 assert.equal(run('p.secondCopy.course'),undefined);
 run("dockAt(laneRoutePort('Willard Research Station'));readMail();send('crew');send('carry');doAction('copycourse')");
 assert.equal(run('routeEnd'),'New York');
 run("launch();finishApproach();arrive('New York')");
 assert.equal(run('getE(focusId).name'),'Pittsburgh');
});

test('a concurrent job or an unrelated stop cannot take a new route from the personal correspondence',()=>{
 const run=pilot(true,'both','read');
 run("readMail();send('call');send('permit');p.mission={source:'job'};routeEnd='Colorado';p.launchTarget='Denver';doAction('copycourse')");
 assert.equal(run('routeEnd'),'Colorado');
 assert.equal(run('p.launchTarget'),'Denver');
 assert.doesNotMatch(run("secondCopyBody('bar')"),/copycourse/);
 run("p.mission=null;visit('New York','Trenton Outpost');readMail();doAction('copycourse')");
 assert.equal(run('routeEnd'),'Colorado');
});

test('filing can be clipped and archived, and operating the switches in either order respects the independent return test',()=>{
 const run=pilot(true,'both','read');
 run(`readMail();send('call');send('permit');visit('California','Willard Research Station');readMail();send('crew');send('carry');
 visit('New York','Pittsburgh');readMail();send('file');doAction('dock:news');doAction('readnews:green-copy');doAction('clipnews:green-copy');
 startPilot('classic');readMail();send('test');send('yard');send('finish');`);
 assert.match(run('clippingArchive()'),/reopens six hire accounts/);
 assert.equal(run('p.secondCopy.step'),'control');
 run("send('far');send('near');send('finish')");
 assert.ok(run('p.secondCopy.verified&&!p.secondCopy.yard&&p.secondCopy.far'));
 run("send('yard');send('far');send('finish')");
 assert.equal(run('p.secondCopy.step'),'control');
 run("send('far');send('finish')");
 assert.equal(run('p.secondCopy.step'),'done');
});

test('taking work after plotting a letter cancels only the personal course',()=>{
 const run=pilot(true,'both','read');
 run("p.visited=['New York','California'];readMail();send('call');send('permit');doAction('copycourse')");
 assert.equal(run('p.secondCopy.course'),'desk');
 run("doAction('job:0')");
 assert.equal(run('p.mission.source'),'job');
 assert.equal(run('p.secondCopy.course'),undefined);
 assert.equal(run('p.launchTarget'),undefined);
 assert.equal(run('secondCopyPage().stop'),'desk');
});

test('a new chart selection supersedes both local and intersystem mail targets',()=>{
 const run=pilot(true,'both','read');
 run("p.visited=['New York','California'];readMail();send('civil');doAction('copycourse');mapChoice='California';doAction('route')");
 assert.equal(run('routeEnd'),'California');
 assert.equal(run('p.launchTarget'),undefined);
 run("visit('New York','Newark Station');readMail();send('permit');doAction('copycourse');doAction('chartgoto:'+laneRoutePort('Pittsburgh').id)");
 assert.equal(run('p.launchTarget'),'Pittsburgh');
 assert.equal(run('p.secondCopy.course'),undefined);
 assert.equal(run('routeEnd'),null);
});

for(const channel of ['civil','service'])test('compare the two halves of the permit in flight · '+channel,()=>{
 const run=pilot(true,'both','read');
 run("p.visited=['New York','California'];readMail()");
 if(channel==='civil')run("send('civil');visit('New York','Newark Station');readMail()");
 else run("send('call')");
 run("send('permit');doAction('copycourse');launch();finishApproach()");
 assert.ok(run("consoleMarkup('Nav').includes('Larch tally')"));
 run("doAction('larch:scan')");
 assert.ok(run("!p.secondCopy.matched"));
 run("arrive('California');maneuver('dock',laneRoutePort('Willard Research Station'));p.secondCopy.offset=-1;p.secondCopy.missed=true;save();startPilot('classic')");
 assert.equal(run('larchOffset(p.secondCopy)'),-1);
 assert.ok(run("flight.autoMode==='dock'&&getE(flight.auto)===laneRoutePort('Willard Research Station')"));
 run("doAction('console:Larch')");
 assert.ok(run("larchReader().includes('larch:scan')&&!larchReader().includes('larch:left')"));
 run("doAction('larch:scan');doAction('larch:scan')");
 assert.ok(run("p.secondCopy.matched&&!p.secondCopy.missed&&larchOffset(p.secondCopy)===0"));
 assert.ok(run("p.secondCopy.matched&&p.secondCopy.offset===0&&p.secondCopy.step==='drawer'"));
 assert.equal(run('p.secondCopy.course'),undefined);
 assert.match(run('secondCopyLog()'),/Twenty-seven/);
 run("dockAt(laneRoutePort('Willard Research Station'));readMail()");
 assert.match(run('ui.innerHTML'),/print from my cockpit/);
 run("send('crew');save();startPilot('classic')");
 assert.ok(run("!larchReaderAvailable()&&secondCopyLog().includes('print from my cockpit')"));
});

test('the Larch comparison is private to a completed pilot with the permit and no competing job',()=>{
 const run=pilot(true,'both','read');
 assert.equal(run('larchReaderAvailable()'),false);
 run("readMail();send('call');send('permit')");
 for(const change of ["p.slot='free'","p.mission={source:'job'}","p.secondCopy.step='yard'","delete p.orderContact"]){
  assert.ok(run(`(()=>{const old=p;p={...p,secondCopy:{...p.secondCopy}};${change};const hidden=!larchReaderAvailable()&&!larchReader();p=old;return hidden})()`));
 }
});

test('replotting the permit crossing retires other mail without losing the new sector destination',()=>{
 const run=pilot(false,'leader','listen');
 run(`p.visited=['New York','California'];readMail();send('civil');
 visit('New York','Newark Station');readMail();send('permit');
 p.hearthPost={card:{taken:true,departureTarget:'Pittsburgh'}};p.launchTarget='Pittsburgh';
 p.fennClaim={course:true};routeEnd='Colorado';doAction('copycourse');doAction('copycourse');startPilot('classic')`);
 assert.ok(run("p.hearthPost.card.taken&&!p.hearthPost.card.departureTarget&&!p.fennClaim.course"));
 assert.ok(run("routeEnd==='California'&&p.secondCopy.course==='desk'&&p.launchTarget===p.secondCopy.departureTarget"));
});

test('a time card or two ferry tickets turn up with the tally after the campaign',()=>{
 const run=pilot(true,'both','read');
 run("p.secondCopy={step:'crew'};const sheet=()=>secondCopyPage().text.join(' ')");
 assert.doesNotMatch(run('sheet()'),/pay stub|ferry tickets/);
 assert.match(run("p.passageStandby='pay';sheet()"),/pay stub/);
 assert.match(run("p.passageStandby='leave';sheet()"),/two ferry tickets/);
 assert.doesNotMatch(run("p.passageArrival='leader';sheet()"),/pay stub|ferry tickets/);
});
test('the green sheet remembers the report or private letter after the flight record is gone',()=>{
 const run=pilot(true,'both','listen');
 run("p.secondCopy={step:'crew'};const sheet=()=>secondCopyPage().text.join(' ')");
 assert.doesNotMatch(run('sheet()'),/damage report|sew that button|kept the letter/);
 assert.match(run("p.passageDamage={crew:'both',copy:'office'};sheet()"),/blue carbon of my damage report/);
 assert.match(run("p.passageDamage={crew:'lead',copy:'crew'};sheet()"),/sew that button/);
 for(const crew of ['both','wing'])assert.match(run(`p.passageDamage.crew='${crew}';sheet()`),/Iona.*kept the letter/);
});

test('the plotted letter guides both helm inputs through the gate and on to the receiving bar',()=>{
 const run=pilot(false,'both','read');
 assert.ok(run("ui.innerHTML.includes('paid work at Dispatch')"));
 run(`p.visited=['New York','California'];readMail();send('civil');doAction('copycourse');
  const orders=()=>{refreshOrders();return $('#objectivebox').innerHTML};
  const helm=()=>{refreshOrders();const b=$('#pump-helm');return b.hidden?null:b.dataset.action};
  launch();finishApproach();save();startPilot('classic');focusId=null`);
 assert.match(run('orders()'),/Waystation Nine.*Ask at the bar/);
 assert.match(run('helm()'),/^copyhelm:relay.*KeyN$/);
 run('const select=helm();doAction(select);doAction(select)');
 assert.ok(run("target().name==='Newark Station'&&!flight.auto"));
 run("const dock=helm();focusId=null;doAction(dock)");
 assert.ok(run("!target()&&!flight.auto"));
 run("keyFlight('KeyN',{});doAction(helm())");
 assert.ok(run("flight.auto===target().id&&flight.autoMode==='dock'&&!helm()"));
 run("dockAt(target());readMail();send('permit');doAction('copycourse');launch();finishApproach()");
 assert.match(run('orders()'),/Pale Reach.*F3 direct.*Gate to Sunward/);
 run("doAction(helm())");
 assert.ok(run("flight.localCourse?.itinerary.length>0&&getE(flight.localCourse.destination)?.destination==='California'"));
 assert.match(run('orders()'),/Pale Reach.*Gate to Sunward.*lane leg/);
 assert.ok(run("!helm()&&consoleMarkup('Nav').includes('Larch tally')"));
 run("doAction('console:Larch');doAction('larch:scan');doAction('console:close')");
 assert.ok(run("p.secondCopy.matched&&!helm()&&getE(flight.localCourse.destination)?.destination==='California'"));
 run("arrive('California');save();startPilot('classic');focusId=null");
 assert.match(run('orders()'),/Pale Reach.*bar/);
 run("doAction(helm());doAction(helm())");
 assert.equal(run("getE(flight.localCourse?.destination||flight.auto)?.name"),'Willard Research Station');
 run("const port=getE(flight.localCourse?.destination||flight.auto);dockAt(port);launch();finishApproach()");
 assert.ok(run("!secondCopyGuide()&&!p.secondCopy.berth"));
});

test('mail directions require an explicit plot and yield to new work or a changed course',()=>{
 const run=pilot(true,'both','read');
 run("readMail();send('civil');launch();finishApproach()");
 assert.ok(run("!secondCopyGuide()"));
 run("dockAt(laneRoutePort('Manhattan'));readMail();doAction('copycourse');launch();finishApproach()");
 assert.ok(run("secondCopyGuide()?.control"));
 run("const stale=secondCopyGuide().control.action;cancelMailCourses();doAction(stale)");
 assert.ok(run("!secondCopyGuide()&&!flight.auto"));
});

test('direct F3 keeps the address in view and ignores a stale best path command',()=>{
 const run=pilot(true,'both','read');
 run("p.visited=['New York','California'];readMail();send('call');send('permit');doAction('copycourse');launch();finishApproach();keyFlight('KeyN',{})");
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
 assert.match(run("secondCopyGuide().hint"),/F3 direct/);
 run("const earlier=secondCopyGuide().control.action;keyFlight('F3',{});doAction(earlier)");
 assert.ok(run("!flight.localCourse&&getE(flight.auto)?.destination==='California'"));
 assert.match(run("secondCopyGuide().hint"),/Crossing to Sunward/);
 assert.ok(run("!secondCopyGuide().control&&!p.secondCopy.matched"));
});
