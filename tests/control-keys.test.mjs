import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

const prefsKey='sirius.prefs.3';
const boot=flightKeys=>game({storage:new Map([[prefsKey,JSON.stringify({volume:.35,flightKeys})]])}).run;
const reachable="Object.keys(pilotBindings).every(code=>pilotLogical(pilotPhysical(code))===code)&&new Set(Object.keys(pilotBindings).map(pilotPhysical)).size===Object.keys(pilotBindings).length";

test('a damaged key preference returns every control to its own key and keeps the other settings',()=>{
 const damaged={
  'two controls on one key':{KeyN:'KeyJ'},
  'a broken cycle':{KeyN:'KeyJ',KeyJ:'KeyB',KeyB:'KeyJ'},
  'a key outside the cockpit':{KeyN:'Escape',KeyJ:'KeyN'},
  'a value that is not a key':{KeyN:7,KeyJ:'KeyN'},
  'a list':['KeyJ'],text:'KeyJ',nothing:null
 };
 for(const [name,map] of Object.entries(damaged)){
  const run=boot(map);
  assert.ok(run(reachable),name);
  assert.equal(run("'flightKeys' in prefs"),false,name);
  assert.equal(run('prefs.volume'),.35,name);
  assert.ok(run(`swapPilotKey('KeyN','KeyJ')&&${reachable}`),name);
 }
});

test('saved swaps, longer cycles and older preferences load unchanged',()=>{
 for(const map of [{KeyN:'KeyJ',KeyJ:'KeyN'},{F2:'KeyO',KeyO:'Tab',Tab:'F2'}]){
  const run=boot(map);
  assert.deepEqual(JSON.parse(run('JSON.stringify(prefs.flightKeys)')),map);
  assert.ok(run(reachable));
 }
 const older=game({storage:new Map([[prefsKey,'{"volume":0.2,"invert":true}']])}).run;
 assert.ok(older(`prefs.volume===.2&&prefs.invert&&pilotKey('KeyN')==='N'&&${reachable}`));
 const extra=boot({KeyN:'KeyJ',KeyJ:'KeyN',KeyRetired:'KeyB'});
 assert.deepEqual(JSON.parse(extra('JSON.stringify(prefs.flightKeys)')),{KeyN:'KeyJ',KeyJ:'KeyN'});
});

test('the refused key notice lists the real choices on the toast and the cockpit glass',()=>{
 const run=boot({F2:'KeyO',KeyO:'F2',Tab:'KeyA',KeyA:'Tab',F5:'Space',Space:'F5'});
 const shipped=fs.readFileSync(new URL('../src/simulation.js',import.meta.url),'utf8').match(/^function notify\(.*$/m)[0];
 run(`${shipped}
 p=newPilot('free');p.port=null;spawnLocal();enterFlight();flight.view='cockpit';
 captureFlightKey({code:'Digit5',preventDefault(){}});`);
 const words='Choose a letter, 1–4, Tab or Space';
 assert.equal(run("$('#toast').textContent"),words);
 assert.ok(run('flight.deckNotice.literal'));
 assert.equal(run('flight.deckNotice.text'),words);
 run("notify('Route saved · N then F2')");
 assert.equal(run("$('#toast').textContent"),'Route saved · [N] then [O]');
});

test('cards name the moved keys, touch and pad cards name the controls and the history names no key',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{chapter:8,system:'Frostline',port:null});
 p.yardBells=newYardBells();swapPilotKey('F2','KeyT');swapPilotKey('KeyO','KeyP');swapPilotKey('KeyN','KeyJ');`);
 assert.match(run('yardBellLog()'),/Select objective \[J\], Go To \[T\], then Scan \[P\]/);
 assert.equal(run("withoutKeys('Resume the assignment (N → F3).')"),'Resume the assignment (Objective → Dock).');
 assert.equal(run("withoutKeys('Rescue cradle tuned · Shift + N or Controls → Nav to locate a lifeboat.')"),'Rescue cradle tuned · Controls → Nav to locate a lifeboat.');
 assert.equal(run("withoutKeys('Use Tractor target (Shift+B) at Berth B, 20 m (east).')"),'Use Tractor target at Berth B, 20 m (east).');
 run("ui.dataset.taskTouch='true'");
 assert.match(run('yardBellLog()'),/Select objective, Go To, then Scan\. Stay/);
 run("ui.dataset.taskTouch='false';padActive=true;stick.active=true");
 assert.match(run('yardBellLog()'),/Select objective, Go To, then Scan\. Stay/);
 run("padActive=false;stick.active=false;p.log=[];log('Bells · '+yardBellNote());logPage()");
 const history=run("ui.innerHTML").split('Flight history')[1];
 assert.match(history,/Select objective, Go To, then Scan\. Stay/);
 assert.match(run('p.log[0]'),/objective \(N\)/,'the stored entry is left alone');
});

test('no dockside tip or recorded line names a movable key',()=>{
 const {run}=game();
 const named=/\bF[2-5]\b|\bTab\b|\((?:Shift ?\+ ?)?[A-Z]\)|\bShift ?\+|\b(?:[Pp]ress|[Hh]old) [A-Z]\b/;
 for(const line of JSON.parse(run('JSON.stringify(Object.values(foundryResidentLines))')))assert.doesNotMatch(line,named);
 const catalog=JSON.parse(fs.readFileSync(new URL('../assets/voice-catalog.json',import.meta.url),'utf8'));
 for(const {line,text} of catalog)assert.doesNotMatch(line+' '+text,named);
});

test('the scan report button and the ferry card name the moved keys',()=>{
 const {run}=game();
 run(`p=newPilot('classic');swapPilotKey('KeyO','KeyP');swapPilotKey('KeyB','KeyG');
 p.port=null;spawnLocal();enterFlight();
 const manifest={id:'manifest-check',name:'Freighter',freightSlot:0,pos:[0,0,300]};`);
 assert.match(run('scanReportBody(manifest)'),/title="\[P\] · Scan selected ship"/);
 assert.match(run('morningPreflight({patrolCall:{ward:true}})'),/Tractor nearby salvage \[G\] to build net worth/);
});
