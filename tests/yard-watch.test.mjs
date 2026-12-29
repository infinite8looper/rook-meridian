import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function arrive(promise){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');
 Object.assign(p,{chapter:7,system:'Honshu',port:null,yardPromise:'${promise}',mission:{source:'story',index:7,step:2,n:0,system:'Honshu',yardRevision:2}});
 spawnLocal();enterFlight();
 let s=expeditionState(),r=s.heartwaterFlight;
 yardShip('onda').pos=V.add(heronCradle,[900,30,60]);r.heard.push('harbourOrder','veilGuns');updateYardFlight(.1);
 let contact=yardObjective();
 const scan=(d=140)=>{contact=yardObjective();flight.pos=V.add(contact.pos,[0,0,d]);focusId=contact.id;scanTarget()};
 const resume=()=>{save();startPilot('classic');s=expeditionState();r=s.heartwaterFlight;contact=yardObjective()};
 const action=()=>sensorAction(contact,dist(flight.pos,contact.pos));`);
 assert.equal(run('s.phase'),'watch');
 run('scan(651)');
 assert.ok(run('action()[2]&&!r.shortRoll&&r.firstFlash==null&&!p.mission.yardWatchConfirmed'));
 return run;
}

test('One signal fires both scaffold pulses even after a reload and a turn away',()=>{
 const run=arrive('warn');
 run('scan(650);updateYardFlight(.4)');
 assert.ok(run("contact.watchAddress==='lamps'&&action()[2]&&yardLampLevel(s)===1"));
 run('scan();resume()');
 assert.ok(run("s.phase==='watch'&&yardLampLevel(s)===1&&action()[2]"));
 run('updateYardFlight(1.3);scan()');
 assert.ok(run("s.phase==='watch'&&!yardLampLevel(s)&&action()[2]"));
 run('flight.pos=V.add(contact.pos,[0,0,900]);focusId=null;updateYardFlight(.9)');
 assert.ok(run("contact.dead&&p.yardWatchResult==='warn'"));
 run('updateYardFlight(.2)');
 assert.ok(run("p.mission.yardWatchConfirmed&&s.phase==='assault'&&yardLampLevel(s)===1"));
 assert.ok(run("!signalYardWatch(contact)&&!sensorAction(contact,140)"));
 run('updateYardFlight(1.6)');
 assert.equal(run('yardLampLevel(s)'),0);
});

test('Reading the clock reveals a different scan point and the missing apprentice survives a reload',()=>{
 const run=arrive('roll');
 run('const clock=contact;scan()');
 assert.ok(run("clock.dead&&clock.watchAddress==='clock'&&r.shortRoll&&!p.mission.yardWatchConfirmed"));
 assert.ok(run("!signalYardWatch(clock)&&!sensorAction(clock,140)&&getE(objectiveId).watchAddress==='radiator'"));
 run('resume()');
 assert.ok(run("contact.watchAddress==='radiator'&&dist(contact.pos,clock.pos)>200&&action()[1]==='Sweep radiator'"));
 run('scan(651)');
 assert.equal(run('s.phase'),'watch');
 run('scan()');
 assert.ok(run("p.mission.yardWatchConfirmed&&s.phase==='assault'&&!yardLampLevel(s)"));
});

for(const promise of ['roll','warn'])test('A pressure failure restores the start of the watch · '+promise,()=>{
 const run=arrive(promise);
 run('scan();updateYardFlight(131);s=expeditionState();r=s.heartwaterFlight;contact=yardObjective()');
 assert.ok(run("s.phase==='watch'&&r.remaining===130&&!r.shortRoll&&r.firstFlash==null&&!p.mission.yardWatchConfirmed"));
 assert.equal(run('contact.watchAddress'),promise==='roll'?'clock':'lamps');
});

for(const choice of ['warn','roll'])test('The receiver stays attached to its working fixture and the notebook keeps the outcome · '+choice,()=>{
 const run=arrive(choice);
 run(`const yard=laneRoutePort('Yukawa Shipyard');
 const lights=[];
 const draw=()=>{lights.length=0;drawYardGantry(yard,{mesh(){},glow(pos,ink,size){lights.push({pos,size})}},V.basis(yard.yaw||0,yard.pitch||0,yard.roll||0),s.age)};
 const note=()=>notebookNote({id:'onda-pass'});
 const model=Landmarks.quietLandingYard();
 // A lens sits inside the housing. Check the glass or face spans it
 // on all three axes, including cylinders without centre vertices.
 const mounted=()=>{
   const lens=watchLens(contact.watchAddress),points=[];
   for(let i=0;i<model.p.length;i+=3){
     const v=V.sub(model.p.slice(i,i+3),lens);
     if(V.len(v)<.112)points.push(v);
   }
   return [0,1,2].every(axis=>points.some(q=>q[axis]<-.01)&&points.some(q=>q[axis]>.01));
 };
 draw()`);
 assert.ok(run('mounted()&&model.p.every(Number.isFinite)&&model.n.every(Number.isFinite)'));
 assert.ok(run('model.surfaceAtlas==="art/quiet-gantry.webp"&&model.uv.length===model.p.length/3*2'));
 assert.ok(run('model.uv.every(v=>v===-1||v>=0&&v<=1)&&model.uv.some(v=>v>.5)'));
 assert.ok(run('lights.some(l=>dist(l.pos,contact.pos)<.001)'));
 run('scan();contact=yardObjective();updateYardFlight(.3);draw()');
 assert.ok(run('mounted()&&lights.some(l=>dist(l.pos,contact.pos)<.001)'));
 if(choice==='warn')assert.equal(run('lights.filter(l=>l.size>15).length'),3);
 assert.ok(run('!p.yardWatchResult'));
 run('updateYardFlight(2.5);if(s.phase==="watch")scan();resume()');
 assert.match(run('note()'),choice==='warn'?/sister/:/radiator/);
});

test('the watch prompt on the glass names the moved scan key',()=>{
 const run=arrive('warn');
 run(`const glassText=[],glass={save(){},restore(){},setLineDash(){},strokeText(){},fillRect(){},fillText(text){glassText.push(text)}};
 const prompt=()=>{glassText.length=0;drawWatchMarks(960,540,glass,()=>true,[],s);return glassText.join(' ')};
 flight.pos=V.add(contact.pos,[0,0,300]);focusId=contact.id`);
 assert.match(run('prompt()'),/\[O\] [A-Z]/);
 assert.match(run("swapPilotKey('KeyO','KeyP');prompt()"),/\[P\] [A-Z]/);
});
