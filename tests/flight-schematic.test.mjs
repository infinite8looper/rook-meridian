import test from 'node:test';
import assert from 'node:assert/strict';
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
 assert.equal(run("cue('goto').cap"),'O');
 assert.equal(run("cue('scan').cap"),'F2');
 assert.equal(run("cue('scan','pad').cap"),'LB + L3');
 assert.equal(run("cue('goto','touch').cap"),'TAP');
 assert.equal(run("cue('single').cap"),'Shift+D');
 assert.equal(run("cue('single').press"),'flightcmd:tractorone');
 assert.equal(run("flightHint('N → F2 · Press O or Shift+B')"),'J → O · Press F2 or Shift+D');
 assert.equal(run("flightHint('Flight B at Pad J · press J')"),'Flight B at Pad J · press N');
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
 for(const text of ['License issued to M. Fenn','P.S. Wynn','G.47, punched into the back','Keys F2–F5'])
  for(const touch of [true,false])assert.equal(hint(text,touch),text);
 assert.equal(hint('Select with N. Hold here',false),'Select with J. Hold here');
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
