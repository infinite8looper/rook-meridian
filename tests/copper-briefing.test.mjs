import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function meeting(options=''){
 const {run}=game({startFree:false});
 run(`mountViewer=renderPortVista=()=>{};
 p=newPilot('classic');
 Object.assign(p,{chapter:2,rank:5,system:'New York',port:'Manhattan',sunwardWitness:'saved',willardInvited:true,${options}});
 spawnLocal();startMission('story',2);p.system='California';p.port='California Minor';
 Object.assign(p.mission,{step:2,system:p.system});
 spawnLocal();stationPage('bar');
 const warn=key=>doAction('warning:'+key),more=()=>warn('next'),resume=()=>{save();startPilot('classic')};
 warn('open')`);
 return run;
}

test('the crossing comes first and the two lines about the early route order stay together',()=>{
 const run=meeting();
 assert.ok(run("p.mission.willardRevision===7&&ui.innerHTML.includes(witnessReport.saved[1])"));
 run("more();resume()");
 assert.ok(run("lastPortTab==='warning'&&copperInsert.id==='record'&&!p.rellStatement"));
 run("warn('withhold');resume()");
 assert.ok(run("copperInsert.id==='withhold'&&ui.innerHTML.includes('cleared them to travel')"));
 run('more()');
 assert.ok(run("!copperInsert&&ui.innerHTML.includes('Who had the authority')"));
 run("more()");
 assert.ok(run("ui.innerHTML.includes('People in my own building')"));
});

test('a deliberate exit leaves the room closed and an unanswered contract stays unanswered',()=>{
 const run=meeting();
 run("more();stationPage('concourse');resume()");
 assert.ok(run("lastPortTab==='concourse'&&!copperInsert&&!p.mission.warningOpen&&!p.rellStatement"));
 run("stationPage('bar');warn('open');more();for(let i=0;i<8&&!p.mission.canteenPhase;i++)more();resume()");
 assert.ok(run("p.rellStatement.signed&&lastPortTab==='warning'&&ui.innerHTML.includes('warning:accept')&&!p.lonnerBulletin"));
 run("warn('decline');more();resume()");
 assert.ok(run("!p.mission&&p.willardBookmark.revision===7&&p.willardBookmark.phase==='reoffer'"));
 run("stationPage('bar');doAction('acceptstory');more();warn('accept');more();more();resume()");
 assert.ok(run("p.lonnerBulletin&&ui.innerHTML.includes('lonner-file.webp')&&!ui.innerHTML.includes('hearth-apron-warning')"));
 run("for(let i=0;i<9&&atWillardMeeting();i++)more();resume()");
 assert.ok(run("!p.mission.warningOpen&&borderBriefingAvailable()"));
});

test('a private Willow disclosure and a postponed signature each survive a cold return',()=>{
 const run=meeting("weighHouse:{sent:'fare'}");
 assert.ok(run("ui.innerHTML.includes('warning:private')"));
 run("warn('private');more();warn('later');resume()");
 assert.ok(run("p.weighHouse.disclosure==='private'&&!p.rellStatement&&!copperInsert&&p.willardBookmark.line===2"));
 run("stationPage('bar');doAction('acceptstory');resume()");
 assert.ok(run("copperInsert.id==='record'&&ui.innerHTML.includes('Sign the account')"));
});
