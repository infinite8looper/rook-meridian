import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function prospect(){
 const {run}=game();
 run(`Math.random=seeded('Washhouse test');
  updateFlightConsole=mountViewer=overlayFlight=resizeOverlay=renderWorld=renderPortVista=()=>{};
  arrive('Leeds');
  p.shiftClock={samples:['Greywether Drift','Lampblack Bank'],next:'Washhouse Shelf'};
  placeClockMarks();
  const site=liveMining.find(f=>f.field==='Washhouse Shelf');
  flight.pos=site.pos.slice();flight.throttle=0;flight.vel=[0,0,0];
  environment=environmentAt(flight.pos);updateFrontierMining(.05);
  const contact=clockRock(site.field);focusId=contact?.id;`);
 assert.ok(run("contact?.good==='Water'&&environment.sensorRange===1250"));
 return run;
}

test('the port glass reports a precise sensor limit with the full location still available',()=>{
 const run=prospect();
 const readout=run("ui.deck={};environmentHUD()");
 assert.match(readout,/title="West Greyhaven smog · smog \/ Washhouse Shelf · ice field · SENSOR INTERFERENCE"/);
 assert.match(readout,/>SMOG \/ ICE FIELD · SENSORS 1,250 m</);
 assert.match(run("ui.deck=null;environmentHUD()"),/>West Greyhaven smog/);
 assert.equal(run("environment.labels=[];environmentHUD()"),'');
});

test('the cyan sight leads moving rocks without disclosing the yield',()=>{
 const run=prospect();
 run(`const barren=world.find(e=>!e.dead&&e.miningDrifter&&!e.ore);
 function checkLead(e){
  const speed=475,pos=aimSolution(e,speed,flight.pos,false);
  const t=dist(flight.pos,pos)/speed;
  return dist(pos,V.add(e.pos,V.mul(e.vel,t)))<1e-6&&dist(pos,e.pos)>.01&&
   aimSolution(e,speed,flight.pos,true)===e.pos&&approachLabel(e)==='Track';
 }`);
 assert.ok(run('checkLead(contact)&&checkLead(barren)'));
 assert.ok(run('environment.sensorRange=5;!aimSolution(contact)&&!canTrackContact(contact)'));
 assert.ok(run('environment.sensorRange=1250;barren.dead=true;!aimSolution(barren)&&!canTrackContact(barren)'));
});

test('F2 can turn in place, release to manual and drop a changed selection without firing',()=>{
 const run=prospect();
 run(`const start=flight.pos.slice();
 keyFlight('F2',{});
 for(let i=0;i<25;i++)updateFlight(.05)`);
 assert.equal(run('flight.autoMode'),'track');
 assert.ok(run('dist(start,flight.pos)<.1&&V.dot(flight.direction[2],V.unit(V.sub(aimSolution(contact),flight.pos)))>.97'));
 assert.ok(run("flight.throttle===0&&!contact.dead&&contact.hp==null&&flight.energy===100&&approachLabel(contact)==='Release'"));
 run("keyFlight('F2',{})");
 assert.ok(run("flight.auto==null&&approachLabel(contact)==='Track'"));
 run(`setConsolePage('Combat');consoleCommand('track');beginConsoleHold(1,'KeyJ');
 focusId=world.find(e=>e.miningDrifter&&!e.ore).id;
 for(let i=0;i<12;i++)updateFlight(.05)`);
 assert.ok(run('flight.auto==null&&flight.bankPulse==null&&flight.energy===100'));
});

test('Continue retains a selected moving rock beyond the scenery radius with the same damage and surface',()=>{
 const run=prospect();
 run(`const piece=flight.miningDrift.pieces.find(q=>q.entity===contact);
 contact.pos=piece.pos=V.add(flight.pos,[188,23,47]);
 contact.hp=10.375;
 updateFrontierMining(.05);
 function stamp(q){return JSON.stringify([q.pos,q.vel,q.yaw,q.shelfPitch,q.geologySeed,q.model,q.ore,q.r,q.hp])}`);
 assert.ok(run('!contact.dead&&dist(contact.pos,flight.pos)>site.mobile[1]'));
 const stamp=run('stamp(target())');
 run("save();doAction('slot:'+p.slot)");
 assert.equal(run('stamp(target())'),stamp);
 assert.ok(run(`const restored=target(),at=restored.pos.slice(),spin=restored.shelfPitch;
 updateFrontierMining(.05);
 !restored.dead&&dist(at,restored.pos)>0&&restored.shelfPitch!==spin`));
 assert.ok(run('focusId=null;updateFrontierMining(.05);restored.dead'));
});

test('a spent slot stays empty beside the saved cargo, including after another save',()=>{
 const run=prospect();
 run(`const index=flight.miningDrift.pieces.findIndex(q=>q.entity===contact),count=contact.ore;
 fractureRock(contact,contact.good);
 function cargo(){return world.filter(e=>!e.dead&&e.assaySource===site.field&&e.good==='Water').length}`);
 assert.ok(run('cargo()===count'));
 for(let i=0;i<2;i++){
  run("save();doAction('slot:'+p.slot);updateFrontierMining(.05)");
  assert.ok(run('!flight.miningDrift.pieces[index].entity&&cargo()===count&&p.shiftClock.samples.length===2'));
 }
});

test('a sparse scrap field keeps its own camera-relative format when saving',()=>{
 const {run}=game();
 run(`mountViewer=()=>{};arrive('Texas');
 const site=liveMining[0];flight.pos=site.pos.slice();updateFrontierMining(.05);
 flight.miningDrift.pieces[0]=null;save()`);
 assert.ok(run('chartedTexasFields()&&!p.loc.miningDrift'));
});

test('older, foreign and damaged drift data fall back to the local field without a partial restore',()=>{
 const run=prospect();
 run(`const rows=savedMiningDrift().miningDrift;
 delete flight.miningDrift;
 const oldSize=world.length;
 restoreMiningDrift();
 restoreMiningDrift({...rows,system:'New York'});
 restoreMiningDrift({...rows,field:'Lampblack Bank'});
 rows.pieces.at(-1).vel=[1,2,1e6];
 restoreMiningDrift(rows)`);
 assert.ok(run('!flight.miningDrift&&world.length===oldSize'));
 assert.ok(run('updateFrontierMining(.05);flight.miningDrift.pieces.length===site.mobile[0]'));
});
