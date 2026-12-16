import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function crossing(){
 const run=game(true);
 run(`p=newPilot('classic');p.chapter=1;p.ashbyClearance=true;p.redMesaSurvey=1;p.reachWorks=1;
 spawnLocal();enterFlight();const entry=laneRoutePort('gate:Colorado');
 p.mission={source:'story',index:1,step:2,n:0,system:'Colorado',ashbyRevision:9};
 arrive('Colorado',{e:entry,previous:'New York',axis:[0,0,1]});
 const resume=()=>{save();const stored=JSON.stringify(p);readStore=()=>JSON.parse(stored);startPilot('classic')}`);
 return run;
}

test('the real Red Mesa approach reaches the customs hold and the objective stays on Ward’s escort across a reload',()=>{
 const run=crossing();
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.match(run('assignmentText()'),/Go To .*200 m/);
 run(`keyFlight('KeyN',{});keyFlight('F2',{});
 for(let i=0;i<380;i++)updateFlight(.05);`);
 assert.match(run('assignmentText()'),/Stay within 200 m .*opens in/);
 run(`for(let i=0;i<600;i++)updateFlight(.05);
 const before=watchArrivalSeconds(watchShip('survey'));resume()`);
 assert.ok(run("before>10&&watchArrivalSeconds(watchShip('survey'))===before"));
 assert.match(run('assignmentText()'),/Lane exit in/);
 run(`for(let i=0;i<900&&p.mission.customs.release==null;i++)updateFlight(.05);
 const released=obj()?.watchRole;
 focusId=watchShip('tools').id;resume()`);
 assert.equal(run('released'),'survey');
 assert.ok(run("target()===watchShip('tools')&&obj()===watchShip('survey')"));
 assert.match(run('assignmentText()'),/Objective .*selects the fighter/);
 run("keyFlight('KeyN',{});keyFlight('KeyO',{})");
 assert.match(run('assignmentText()'),/Cargo only .*700 m/);
 assert.ok(run('!p.mission.bondedReport&&!p.mission.customs.scans.length'));
 run(`keyFlight('F2',{});for(let i=0;i<400&&!inInspectionRange(target());i++)updateFlight(.05)`);
 assert.match(run('assignmentText()'),/In range .*Scan/);
 run("keyFlight('KeyO',{})");
 assert.match(run('assignmentText()'),/Ward orders the pilot to stop/);
 assert.ok(run("p.mission.customs.phase==='order'&&p.mission.bondedReport.includes('Fenn')"));
});

test('the Watch panel has three live arrival estimates before inspection and keeps each row at release',()=>{
 const run=crossing();
 run(`flight.pos=watchAxes().post.slice();updateCustoms(26);updateCustoms(18);
 const list={children:[],dataset:{},insertBefore(row,before){
  this.children=this.children.filter(r=>r!==row);
  this.children.splice(before?this.children.indexOf(before):this.children.length,0,row)
 }};
 const scan={},output={},host={querySelector:q=>q==='.live-returns'?list:q==='.watch-readout'?output:scan,querySelectorAll:()=>[]};
 document.createElement=()=>({dataset:{},setAttribute(){},appendChild(el){this.lastChild=el}});
 const refresh=()=>{list.lastUpdate=-Infinity;updateLiveReturns(host)};
 refresh();const rows=list.children.slice();
 const seconds=()=>rows.map(r=>r.lastChild.textContent);
 const eta=seconds();`);
 assert.ok(run("rows.length===3&&rows.every(r=>r.disabled)&&eta.every(t=>t.includes('Exit'))&&bandContacts('Watch').length===0&&scan.disabled"));
 run(`for(const spec of watchConvoy())moveWatchCivilian(watchShip(spec.role),3);
 updateCustoms(3);refresh()`);
 assert.ok(run('seconds().every((t,i)=>t!==eta[i])'));
 run(`for(const spec of watchConvoy())moveWatchCivilian(watchShip(spec.role),60);
 updateCustoms(.1);refresh()`);
 assert.ok(run("rows.every(r=>!r.disabled&&list.children.includes(r))&&bandContacts('Watch').length===3"));
});

test('the helm follows the customs assignment, rejects duplicate taps and waits for the seal',()=>{
 const run=crossing();
 assert.equal(run("ashbyHelmControl().key"),'F2');
 run(`AudioDeck.unlock=()=>{};const tap=()=>doAction(ashbyHelmControl().action);
 const first=ashbyHelmControl().action;tap();doAction(first)`);
 assert.ok(run("flight.auto===obj().id&&flight.autoMode==='goto'&&!ashbyHelmControl()"));
 run("for(let i=0;i<2000&&p.mission.customs.release==null;i++)updateFlight(.05);focusId=watchShip('tools').id");
 assert.equal(run("ashbyHelmControl().key"),'KeyN');
 run("tap();const approach=ashbyHelmControl().action;tap();for(let i=0;i<450&&!inInspectionRange(obj());i++)updateFlight(.05);doAction(approach)");
 assert.equal(run('ashbyHelmControl().key'),'KeyO');
 run("const scan=ashbyHelmControl().action;tap();doAction(scan);resume()");
 assert.match(run("ashbyLogEntry()"),/I read the declaration/);
 assert.doesNotMatch(run("ashbyLogEntry()"),/Merrit Fenn|Slate Reach/);
 assert.equal(run("ashbyHelmControl().key"),'F4');
 run("tap();doAction(scan)");
 assert.ok(run("flight.autoMode==='formation'&&!ashbyHelmControl()"));
});

test('Ward’s scan survives a cold start without naming the pilot before he speaks',()=>{
 const run=crossing();
 run(`keyFlight('F2',{});for(let i=0;i<3200&&p.mission.customs.phase!=='order';i++)updateFlight(.05);
  resume()`);
 assert.ok(run("p.mission.customs.wardScan&&!p.mission.customs.scans.includes('survey')"));
 assert.match(run('assignmentText()'),/Ward’s scan/);
 assert.match(run('ashbyLogEntry()'),/Ward sent me his scan/);
 run("acceptSurveySurrender(watchShip('survey'));updateCustoms(8);updateCustoms(8)");
 assert.doesNotMatch(run('ashbyLogEntry()'),/Merrit Fenn/);
 assert.equal(run('ashbyHelmControl()'),undefined);
 run("updateCustoms(7);resume()");
 assert.match(run('ashbyLogEntry()'),/Merrit Fenn/);
 assert.doesNotMatch(run('ashbyLogEntry()'),/tagged the second/);
});

test('Brasswater preserves the marked picket separately from a deliberately tracked contact',()=>{
 const run=game(true);
 run(`AudioDeck.unlock=()=>{};p=newPilot('classic');p.chapter=1;p.system='Colorado';p.ashbyClearance=p.reachWorks=true;
 p.mission={source:'story',index:1,step:3,n:0,system:p.system,ashbyRevision:9};spawnLocal();enterFlight();
 for(const e of world.filter(e=>e.huntRole)){e.pos=reachConvoyBerth(e.huntRole);e.vel=[0,0,0]}
 flight.pos=V.add(huntShip('guard2').pos,[0,0,120]);updateHunt(.05);
 const other=fieldGuards().find(e=>e!==obj()),marked=obj().huntRole;
 focusId=other.id;keyFlight('F2',{});
 const reload=()=>{save();const record=JSON.stringify(p);readStore=()=>JSON.parse(record);startPilot('classic')};
 reload()`);
 assert.ok(run("obj().huntRole===marked&&target().huntRole===other.huntRole&&flight.auto===target().id&&flight.autoMode==='track'"));
 assert.equal(run("ashbyHelmControl().key"),'KeyN');
 run("doAction(ashbyHelmControl().action);updateFlight(.05);doAction(ashbyHelmControl().action);reload()");
 assert.ok(run("target()===obj()&&flight.auto===obj().id&&flight.autoMode==='track'&&!ashbyHelmControl()"));
 run("manualFlight();reload()");
 assert.ok(run("flight.auto==null&&ashbyHelmControl().key==='F2'"));
});

test('the transfer receipt keeps only the reply to the lead sent from Hearth',()=>{
 const run=game();
 run("p=newPilot('classic');p.ashbyClearance=true;p.ashbyQuestion='windows'");
 assert.doesNotMatch(run("ashbyLogEntry()"),/Nine seconds|first copy/);
 run("p.chapter=1;p.concordClearance=true");
 assert.doesNotMatch(run("ashbyLogEntry()"),/Nine seconds|first copy/);
 run("p.chapter=2");
 assert.match(run("ashbyLogEntry()"),/Nine seconds/);
 assert.doesNotMatch(run("ashbyLogEntry()"),/first copy/);
 run("p.ashbyQuestion='faces'");
 assert.match(run("ashbyLogEntry()"),/first copy/);
 assert.doesNotMatch(run("ashbyLogEntry()"),/Nine seconds/);
});
