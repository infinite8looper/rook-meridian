import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function foundry(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');p.chapter=1;p.mission=null;
  function visit(port,tab='bar'){p.port=port;spawnLocal();stationPage(tab)}
  const act=key=>kestrelAction(key);
  const saved=()=>{save();startPilot('classic');stationPage('bar')};
  const desk=()=>p.kestrelTable;
  visit('Pittsburgh')`);
 return run;
}
test('only a returned Kestrel pilot gets the note, and only the correct port can confirm a reel',()=>{
 const run=foundry();
 run("act('take')");
 assert.equal(run('desk()'),undefined);
 run("p.homewardRecorded=true;stationPage('concourse');act('take')");
 assert.match(run('ui.innerHTML'),/fourth cup/);
 assert.equal(run('desk()'),undefined);
 run("stationPage('bar');act('take');act('label0');act('ward');act('plot')");
 assert.ok(run("desk().labels.every(x=>x===null)&&!desk().delivery&&p.launchTarget==='Newark Station'"));
 run("visit('Newark Station');act('check')");
 assert.match(run('ui.innerHTML'),/blank sleeve/);
 run("for(let i=0;i<3;i++){act('play'+i);act('label'+i)}act('check')");
 assert.match(run('ui.innerHTML'),/two ships/);
 run("act('label1');act('label2');act('label2');act('check');saved()");
 assert.ok(run("!desk().matched&&desk().labels.join()==='2,0,1'"));
 assert.match(run('ui.innerHTML'),/letting go/);
 run("p.slot='free';act('label1')");
 assert.equal(run("desk().labels.join()"),'2,0,1');
});

for(const route of ['table','ward'])test('the '+route+' handover keeps the names, the active job and Lena’s later reply across Continue',()=>{
 const run=foundry();
 run(`p.homewardRecorded=true;act('take');visit('Newark Station');
  for(const key of ['label0','label0','label1','label1','label1','label2','check'])act(key);
  saved();act('plot');`);
 assert.ok(run("desk().matched&&p.launchTarget==='Manhattan'"));
 assert.match(run('kestrelLog()'),/Suvi Pell · missing/);
 run(`visit('Manhattan');p.mission={source:'job',index:0,step:0,system:p.system,def:{steps:[{kind:'dock',targetName:'Pittsburgh'}]}};
  const job=p.mission;act('${route}');act('${route==='table'?'ward':'table'}');`);
 assert.ok(run(`p.mission===job&&desk().delivery==='${route}'&&!kestrelDesk()`));
 run("p.mission=null;p.chapter=2;visit('Pittsburgh');act('keep');saved()");
 assert.ok(run("!kestrelDesk()&&desk().read"));
 assert.match(run('kestrelLog()'),route==='table'?/brother walked/:/other side of the curtain/);
});

test('the next paid job or a new plotted course supersedes a pending letter without losing it',()=>{
 const run=foundry();
 run("p.homewardRecorded=true;act('take');act('plot');saved()");
 assert.equal(run('p.launchTarget'),'Newark Station');
 run("startMission('job',0,jobs()[0])");
 assert.ok(run("p.mission.source==='job'&&!p.launchTarget&&!desk().departureTarget&&kestrelDesk()==='Newark Station'"));
 run("p.mission=null;visit('Pittsburgh');act('plot');p.visited=['New York','Colorado'];mapChoice='Colorado';doAction('route')");
 assert.ok(run("routeEnd==='Colorado'&&!p.launchTarget&&!desk().departureTarget"));
 run("visit('Pittsburgh');act('plot');p.launchTarget='Manhattan';cancelMailCourses()");
 assert.equal(run('p.launchTarget'),'Manhattan');
});
