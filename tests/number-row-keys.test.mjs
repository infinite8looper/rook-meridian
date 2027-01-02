import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

// The shipped document listeners, driven by key events with the real modifiers.
function helm(storage){
 const {run}=game(storage?{storage}:{}),source=readFileSync(new URL('../src/input.js',import.meta.url),'utf8');
 run(`const keyListeners={},realListen=document.addEventListener;
  document.addEventListener=(type,fn)=>(keyListeners[type]??=[]).push(fn);
  (function(){${source.slice(0,source.indexOf('try{renderer=new SpaceRenderer'))}})();
  document.addEventListener=realListen;
  const baseQuery=document.querySelector;document.querySelector=q=>/dialog|\\[open/i.test(q)?null:baseQuery(q);
  ui.querySelector=()=>null;
  var orders=[],opened=[];pilotCommand=id=>{orders.push(id)};openPage=id=>{opened.push(id)};
  firePrimary=mount=>{orders.push('fire '+mount)};
  var mods=new Set(),prevented=0;
  var event=(type,code,extra={})=>{for(const fn of keyListeners[type])fn({code,repeat:false,shiftKey:mods.has('ShiftLeft'),altKey:mods.has('AltLeft'),target:null,preventDefault(){prevented++},...extra})};
  var down=(code,extra)=>{if(/^(Shift|Alt)/.test(code))mods.add(code);event('keydown',code,extra)},up=code=>{mods.delete(code);event('keyup',code)},tap=code=>{down(code);up(code)};
  mode='flight';`);
 const sent=()=>JSON.parse(run('JSON.stringify(orders.splice(0))'));
 return {run,sent};
}

test('1 to 4 give the helm orders and F2 to F5 still do',()=>{
 const {run,sent}=helm();
 run("for(const code of ['Digit1','Digit2','Digit3'])tap(code);flight.view='cockpit';tap('Digit4')");
 assert.deepEqual(sent(),['goto','dock','wing']);assert.equal(run('flight.view'),'chase');
 run("for(const code of ['F2','F3','F4','F5'])tap(code)");
 assert.deepEqual(sent(),['goto','dock','wing']);assert.equal(run('flight.view'),'cockpit');
 assert.deepEqual(['F2','F3','F4','F5'].map(code=>run(`pilotKey('${code}')`)),['1','2','3','4']);
 assert.equal(run('keys.size'),0);
 // Both keys reach one seat. It stays held until both are up.
 run("swapPilotKey('KeyJ','F2');down('Digit1');down('F2');up('F2')");
 assert.ok(run("keys.has('KeyJ')"));
 run("up('Digit1')");assert.equal(run('keys.size'),0);
});

test('number pad, backquote and Option chords never reach the helm, whichever key comes up first',()=>{
 const {run,sent}=helm();
 run("p.ship=U.ships.findIndex(s=>s.mounts>=2&&s.turrets>=1);p.mounts=[0,0];p.turretMounts=[U.guns.findIndex(g=>g.turret)];p.weaponStandby={}");
 run("tap('Numpad2')");assert.deepEqual(sent(),['fire 1']);
 run("down('Backquote');down('Digit2');up('Backquote');down('Digit2',{repeat:true});up('Digit2')");
 assert.deepEqual(sent(),['fire 1']);assert.equal(run('keys.size'),0);
 run("down('AltLeft');down('Digit2');up('AltLeft');down('Digit2',{repeat:true});up('Digit2')");
 assert.deepEqual(sent(),[]);assert.equal(run('keys.size'),0);
 assert.equal(run("weaponEnabled('1')"),false);assert.equal(run("weaponEnabled('0')"),true);
 run("prevented=0;down('AltLeft');down('Digit2');up('Digit2');up('AltLeft')");assert.equal(run('prevented'),1,'the browser never types the Option character');assert.equal(run("weaponEnabled('1')"),true);
 // Guns come first and turrets follow, as the weapon list and the number pad count them.
 const turret=run('ship().mounts+1');
 assert.equal(run("weaponMounts().find(m=>m.key==='t0').shortcut"),'Alt+'+turret);
 run(`down('AltLeft');down('Digit${turret}');up('Digit${turret}');up('AltLeft')`);
 assert.equal(run("weaponEnabled('t0')"),false);
 run("tap('Digit7');tap('Digit9')");assert.deepEqual(sent(),[]);
 assert.ok(run('Math.max(...U.ships.map(s=>s.mounts+s.turrets))')<=9,'every hardpoint has an Option key');
});

test('a digit pressed during a Shift boost gives its order and the boost goes on',()=>{
 const {run,sent}=helm();
 run("p.weaponStandby={};flight.view='cockpit';down('ShiftLeft');for(const code of ['Digit1','Digit2','Digit3','Digit4'])tap(code)");
 assert.deepEqual(sent(),['goto','dock','wing']);assert.equal(run('flight.view'),'chase');
 assert.ok(run("keys.has('ShiftLeft')&&keys.size===1&&Object.keys(p.weaponStandby).length===0"));
 run("down('Digit1');up('ShiftLeft');down('Digit1',{repeat:true});up('Digit1')");
 assert.deepEqual(sent(),['goto']);assert.equal(run('keys.size'),0);
 // Boosting does not spoil the weapon chord either.
 run("down('ShiftLeft');down('AltLeft');tap('Digit1');up('AltLeft')");
 assert.deepEqual(sent(),[]);assert.ok(run("!weaponEnabled('0')&&keys.has('ShiftLeft')"));run("up('ShiftLeft')");
 // Option with anything else is still the browser's.
 run("prevented=0;down('AltLeft');tap('KeyN');tap('Digit0');mode='menu';page='pause';tap('Digit1');up('AltLeft')");
 assert.equal(run('prevented+keys.size'),0);
});

test('the weapon key is called Option on Apple hardware and Alt elsewhere',()=>{
 const {run}=game();
 for(const [platform,name] of [['MacIntel','Option'],['macOS','Option'],['iPad','Option'],['Win32','Alt'],['Linux x86_64','Alt'],['','Alt']]){
  run(`navigator.platform=${JSON.stringify(platform)}`);
  assert.equal(run('altKeyName()'),name);assert.equal(run('weaponMounts()[0].shortcut'),name+'+1');
 }
});

test('the turret description names the turret view key and follows a remap',()=>{
 const {run}=game(),text=()=>run("infoFor('gun',U.guns.find(g=>g.name==='Watchlight Turret 1'))");
 assert.match(text(),/Turret view \[U\] aims it/);
 run("swapPilotKey('KeyU','KeyG')");assert.match(text(),/Turret view \[G\] aims it/);
 run("taskInput=()=>'touch'");assert.match(text(),/Turret view aims it/);
});

test('a key map saved with function keys keeps its meaning under the number labels',()=>{
 const saved=new Map([['sirius.prefs.3',JSON.stringify({volume:.35,flightKeys:{F2:'KeyO',KeyO:'F2',F4:'F5',F5:'F4'}})]]);
 const {run,sent}=helm(saved);
 assert.deepEqual(JSON.parse(run('JSON.stringify(prefs.flightKeys)')),{F2:'KeyO',KeyO:'F2',F4:'F5',F5:'F4'});
 assert.deepEqual(['F2','KeyO','F4','F5','F3'].map(code=>run(`pilotKey('${code}')`)),['O','1','4','3','2']);
 run("scanTarget=()=>{orders.push('scan')};flight.view='cockpit';tap('KeyO');tap('Digit1');tap('F2');tap('Digit3');tap('Digit4')");
 assert.deepEqual(sent(),['goto','scan','scan','wing']);assert.equal(run('flight.view'),'chase');
 assert.equal(run("flightHint('Objective (N) → Go To (F2) · Scan (O)')"),'Objective [N] → Go To [O] · Scan [1]');
});

test('Esc hands back the helm and pauses on the next press, even where a lane or tunnel keeps the ship',()=>{
 const {run}=helm();
 run("flight.auto=null;flight.cruise=false;flight.charge=0;transit=null;tap('Escape')");
 assert.deepEqual(JSON.parse(run('JSON.stringify(opened.splice(0))')),['pause']);
 run("manualFlight=()=>{flight.auto=null};flight.auto=1;tap('Escape')");
 assert.equal(run('opened.length'),0);run("tap('Escape')");
 assert.deepEqual(JSON.parse(run('JSON.stringify(opened.splice(0))')),['pause']);
 run("manualFlight=()=>{};transit={lane:true};tap('Escape')");assert.equal(run('opened.length'),0);
 run("tap('Escape')");assert.deepEqual(JSON.parse(run('JSON.stringify(opened.splice(0))')),['pause']);
 run("delete flight.coupledAt;transit={};tap('Escape')");
 assert.deepEqual(JSON.parse(run('JSON.stringify(opened.splice(0))')),['pause'],'a jump tunnel has no helm to hand back');
});

test('7 and 8 answer a cargo demand and do nothing else',()=>{
 const {run,sent}=helm();
 run("respondPoliceOrder=answer=>{orders.push(answer)};tap('Digit7');p.policeWatch={order:{phase:'demand'}};tap('Digit7');tap('Digit8');tap('F7');tap('F8')");
 assert.deepEqual(sent(),['drop','decline','drop','decline']);
});

test('the plate asks for Enter on helm orders, and keys in text are bracketed once',()=>{
 const {run}=game();
 run("var cue=(command,input='keyboard')=>taskControl({command},input)");
 for(const command of ['goto','dock','wing'])assert.equal(run(`cue('${command}').cap`),'Enter');
 assert.equal(run("cue('goto','pad').cap"),'LB + ↑');assert.equal(run("cue('goto','touch').cap"),'TAP');
 const line=action=>run(`taskLine({action:${JSON.stringify(action)}},'keyboard')`);
 assert.equal(line({verb:'Track',object:'Choir gunboat 1',command:'goto'}),'Choir gunboat 1 · [Enter] or [1] to track');
 assert.equal(line({verb:'Fire on',object:'Choir gunboat 1',command:'fire'}),'Choir gunboat 1 · Aim and fire · Hold [J]');
 const hint=text=>run(`flightHint(${JSON.stringify(text)})`);
 for(const [raw,shown] of [['N → F2 to reach Downriver','[N] → [1] to reach Downriver'],['Dock (F3) · sign at Dispatch','Dock [2] · sign at Dispatch'],
  ['Dock aboard Night Ferry (N → F3).','Dock aboard Night Ferry ([N] → [2]).'],['Tractor target (Shift+B)','Tractor target [Shift+B]'],['Esc to cancel','[Esc] to cancel'],
  ['Gate 2 · F2 to track','Gate 2 · [1] to track'],['O. von Kessel / awaiting reply','O. von Kessel / awaiting reply'],['Lemi, T.','Lemi, T.'],['Norfolk · Sector F5 · Navy','Norfolk · Sector F5 · Navy']]){
  assert.equal(hint(raw),shown);assert.equal(hint(shown),shown);
 }
});
