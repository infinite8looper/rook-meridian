import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/play/seed-chapter.mjs';

test('swaps are bijective and logical controls follow the active layout, including holds',()=>{
 const {run}=game();
 run(`swapPilotKey('KeyN','KeyJ');swapPilotKey('F2','KeyO');swapPilotKey('KeyB','KeyD');
 const cue=(command,input='keyboard')=>taskControl({command},input);
 `);
 assert.ok(run('Object.keys(pilotBindings).every(k=>pilotLogical(pilotPhysical(k))===k)'));
 assert.equal(run("cue('select').cap"),'J');
 assert.equal(run("cue('fire').cap"),'HOLD N');
 assert.equal(run("cue('fire').press"),'flighthold:KeyJ');
 assert.equal(run("cue('goto').cap"),'Enter');
 assert.equal(run("cue('goto').key"),'O');
 assert.equal(run("cue('scan').cap"),'1');
 assert.equal(run("cue('scan','pad').cap"),'LB + L3');
 assert.equal(run("cue('goto','touch').cap"),'TAP');
 assert.equal(run("cue('single').cap"),'Shift+D');
 assert.equal(run("cue('single').press"),'flightcmd:tractorone');
 assert.equal(run("flightHint('N → F2 · Press O or Shift+B')"),'[J] → [O] · Press [1] or [Shift+D]');
 assert.equal(run("flightHint('Flight B at Pad J · press J')"),'Flight B at Pad J · press [N]');
 assert.equal(run("pilotLabels.set('KeyJ','Z');cue('select').cap"),'Z');
 assert.equal(run("swapPilotKey('KeyJ','Escape')"),false);
 assert.equal(run("pilotLogical('Escape')"),'Escape');
});

test('a cue names the touch switch on a phone and leaves initials alone',()=>{
 const {run}=game();
 run("swapPilotKey('KeyN','KeyJ');swapPilotKey('F2','KeyM')");
 const hint=(text,touch)=>run(`ui.dataset.taskTouch='${touch}';flightHint(${JSON.stringify(text)})`);
 for(const [text,phone] of [
  ['Objective (N) → Dock (F3) at the relay.','Objective → Dock at the relay.'],
  ['N → F2 to approach','Objective → Go To to approach'],
  ['Ore released · B to tractor','Ore released · Tractor all'],
  ['Shift + N or Controls → Nav','Controls → Nav'],
  ['Esc to cancel','Free flight to cancel']
 ])assert.equal(hint(text,true),phone);
 for(const text of ['License issued to M. Fenn','P.S. Wynn','G.47, punched into the back','Ridge Station · Sector F4'])
  for(const touch of [true,false])assert.equal(hint(text,touch),text);
 assert.equal(hint('Select with N. Hold here',false),'Select with [J]. Hold here');
});

test('player schematic uses fitted sockets, actual equipment and stable coordinates through a turn',()=>{
 const {run}=game();
 run(`const inspectFitRows=()=>{
  const rows=[],frame=statusGeometry(flight,V.basis(),rows);
  return installedSystems(rows).map(m=>({...m,point:frame.project(m.anchor),stats:schematicReadings(flight,m)}));
 };
 const rows=inspectFitRows(),first=rows.find(m=>m.key==='0'),boost=rows.find(m=>m.type==='thruster');`,30000);
 assert.ok(run("first.name===gun().name&&first.stats.some(([k,v])=>k==='Range'&&v===gun().range+' m')"));
 assert.ok(run("boost.name===hardwareSpec('thruster').name&&boost.stats.some(([k])=>k==='Drain')"));
 assert.ok(run("rows.some(m=>m.type==='shield')"));
 assert.ok(run(`flight.pos=[130,-200,41];flight.direction=V.basis(1,.4,-.7);
 inspectFitRows().every((m,i)=>m.key===rows[i].key&&dist(m.point,rows[i].point)<1e-5)`,30000));
});

test('a moved key held through a menu lets go of its control on release',()=>{
 const {run}=game(),source=readFileSync(new URL('../src/input.js',import.meta.url),'utf8');
 // Install the shipped document listeners on an event recorder.
 run(`const keyListeners={},realListen=document.addEventListener;
 document.addEventListener=(type,fn)=>(keyListeners[type]??=[]).push(fn);
 (function(){${source.slice(0,source.indexOf('try{renderer=new SpaceRenderer'))}})();
 document.addEventListener=realListen;
 const baseQuery=document.querySelector;document.querySelector=q=>/dialog|\\[open/i.test(q)?null:baseQuery(q);
 ui.querySelector=()=>null;
 const press=(type,code,repeat=false)=>{for(const fn of keyListeners[type])fn({code,repeat,target:null,preventDefault(){}})};
 swapPilotKey('KeyW','KeyN');mode='menu';page='pause';press('keydown','KeyN');
 mode='flight';press('keydown','KeyN',true);`);
 assert.ok(run("keys.has('KeyW')"));
 run("press('keyup','KeyN')");
 assert.equal(run('keys.size'),0);
 // Reassigning while a key is down still releases the control it engaged.
 run("press('keydown','KeyN');swapPilotKey('KeyW','KeyW');press('keyup','KeyN')");
 assert.equal(run('keys.size'),0);
});

test('key cues leave item names, titles and the binding instructions alone',()=>{
 const {run}=game();
 run("for(const [a,b] of [['KeyB','KeyG'],['KeyA','KeyL'],['KeyO','KeyP'],['Tab','KeyM'],['F2','KeyT']])swapPilotKey(a,b)");
 for(const text of ['Recovered Suncannon B · equipment locker','Skyblast B Turret','Night Ferry O','Dispatch → A borrowed suit · optional rescue.'])
  assert.equal(run('flightHint('+JSON.stringify(text)+')'),text);
 assert.equal(run("flightHint('Tractor all · B')"),'Tractor all · [G]');
 assert.equal(run("flightHint('Use B within 1.5 km · Hold A or D to strafe')"),'Use [G] within 1.5 km · Hold [L] or [D] to strafe');
 assert.equal(run("flightHint('Strafe (A / D)')"),'Strafe ([L] / [D])');
});

test('closing a reader mid-drag or losing a mouse capture does not disable rotation',()=>{
 const {run}=game();
 run(`const surfaceListeners={},captured=new Set();let turns=0;
 rotateScope({style:{},addEventListener:(type,fn)=>surfaceListeners[type]=fn,
  setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id)},()=>turns++,()=>{});
 const touchScope=(type,pointerId,clientX,pointerType='touch',buttons=1)=>surfaceListeners[type]({pointerId,clientX,pointerType,buttons,clientY:0,button:0,preventDefault(){},stopPropagation(){}});
 touchScope('pointerdown',2,0);touchScope('pointermove',2,30);
 captured.clear(); // Chrome releases a detached element and tells the document
 touchScope('pointerdown',3,0);touchScope('pointermove',3,30);touchScope('pointerup',3,30);`);
 assert.equal(run('turns'),2);
 // A revoked mouse capture keeps turning until the button comes up.
 run(`touchScope('pointerdown',1,0,'mouse');captured.clear();touchScope('lostpointercapture',1,0,'mouse');
 touchScope('pointermove',1,30,'mouse');touchScope('pointermove',1,60,'mouse',0);touchScope('pointermove',1,90,'mouse')`);
 assert.equal(run('turns'),3);
});
