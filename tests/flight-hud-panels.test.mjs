import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

test('Backspace closes each open panel and reopens both from folded flight',()=>{
 const {run}=game();
 run("const berth=world.find(e=>e.kind==='station');focusId=berth.id;maneuver('goto',berth);flight.showSchematic=true;flight.weaponPanel=true");
 const state=()=>run('foldedFlightPanels()'),key=()=>run("keyFlight('Backspace',{})");
 assert.equal(state(),0);
 for(const side of ['target','status']){
  run("doAction('hudpanel:"+side+"')");
  assert.equal(state(),side==='target'?1:2);
  assert.match(run("consoleMarkup('Ship')"),new RegExp('Expand '+(side==='target'?'target':'weapons')+' panel'));
  key();assert.equal(state(),3);
  assert.ok(run("flight.auto===berth.id&&flight.autoMode==='goto'&&target()===berth&&flight.weaponPanel&&flight.showSchematic"));
  key();assert.equal(state(),0);
 }
 run("flight.consolePage='Ship'");key();
 assert.ok(run("flight.consolePage===null&&target()===berth&&foldedFlightPanels()===3"));
});

test('folded targeting and both supplies still dispatch to real flight controls',()=>{
 const {run}=game();
 run("doAction('hudpanel:target');doAction('hudpanel:status');p.bats=p.bots=3;p.shield=20;p.hull=45");
 run("doAction('flightcmd:KeyF');doAction('flightcmd:KeyG')");
 assert.ok(run('p.bats===1&&p.bots===1&&p.shield>20&&p.hull>45'));
 run("const pod=add('salvage','Drifting alloy',V.add(flight.pos,[0,0,25]),{good:'Water',amount:1,r:3,scale:2});focusId=pod.id");
 assert.match(run('compactTargetTools(pod)'),/data-action="tractortarget"/);
 run("doAction('tractortarget')");
 assert.ok(run('!!pod.tractor&&foldedFlightPanels()===3'));
});

test('a pilot keeps its independent panel switches on cold Continue and portable restore',async()=>{
 const first=game();
 first.run("doAction('hudpanel:status')");
 const bytes=first.storage.get('sirius.pilot.3.free');
 assert.equal(JSON.parse(bytes).foldedPanels,2);
 const second=game({storage:first.storage,startFree:false});
 second.run("startPilot('free')");
 assert.ok(second.run("mode==='flight'&&foldedFlightPanels()===2"));
 const fresh=game({startFree:false});
 const portable=JSON.stringify({format:'rook-meridian-pilot-3',pilot:JSON.parse(bytes)});
 await fresh.run(`let importPicker;document.createElement=()=>importPicker={click(){},files:[{size:100,text:async()=>${JSON.stringify(portable)}}]};restorePilot();importPicker.onchange()`);
 fresh.run("startPilot('free')");
 assert.ok(fresh.run("mode==='flight'&&foldedFlightPanels()===2"));
 const legacy=JSON.parse(bytes);delete legacy.foldedPanels;
 fresh.storage.set('sirius.pilot.3.free',JSON.stringify(legacy));
 fresh.run("startPilot('free')");
 assert.equal(fresh.run('foldedFlightPanels()'),0);
});

test('cockpit numerals keep a registered, solid edge against bright planets even on dashed pitch marks',()=>{
 const {run}=game();
 run(`flight.view='cockpit';flight.pitch=0;
 const glyphs=[],styles=[];let dashed=false;
 const ink=new Proxy({
  save(){styles.push(dashed)},restore(){dashed=styles.pop()},
  setLineDash(pattern){dashed=!!pattern.length},
  strokeText(...args){glyphs.push({edge:true,dashed,args})},
  fillText(...args){glyphs.push({edge:false,dashed,args})}
 },{get:(obj,k)=>obj[k]??(()=>{})});
 drawFlightInstruments(1440,900,ink);`);
 const glyphs=JSON.parse(run('JSON.stringify(glyphs)'));
 assert.ok(glyphs.some(g=>g.args[0].startsWith('SPD ')));
 assert.ok(glyphs.some(g=>g.args[0]==='-10'&&!g.edge&&g.dashed));
 for(let i=0;i<glyphs.length;i+=2){
  const edge=glyphs[i],letter=glyphs[i+1];
  assert.ok(edge.edge&&!edge.dashed&&!letter.edge);
  assert.deepEqual(edge.args,letter.args);
 }
});

test('a side pillar moves the caption only as far as the glass above its bracket',()=>{
 const {run}=game();
 run('const pane=(x,y,r,h)=>x-r>=1240&&x+r<=1380&&y-h>=80');
 assert.equal(run('glassCaptionX(pane,1260,200,45)'),1287);
 assert.equal(run('glassCaptionX(pane,1360,200,45)'),1333);
 assert.equal(run('glassCaptionX(pane,1234,200,45)'),1285);
 assert.equal(run('glassCaptionX(pane,1300,200,45)'),1300);
 assert.equal(run('glassCaptionX(pane,1200,200,45)'),1200);
 assert.equal(run('glassCaptionX(null,1260,200,45)'),1260);
});
