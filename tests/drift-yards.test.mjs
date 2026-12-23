import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function yard(){
 const {run}=game();
 run(`arrive('Tau-23');
 const racks=()=>world.filter(e=>e.driftRack),yard=k=>racks().find(e=>e.depotKey===k);
 const reload=()=>{save();startPilot(p.slot)};
 function inspect(e){
  flight.pos=V.add(e.pos,[0,-97,0]);focusId=e.id;keyFlight('KeyO',{});
  return Object.values(p.notebook||{}).find(q=>q.name===e.name);
 }
 function loose(){return world.filter(e=>e.coldStoreCase!=null&&!e.dead)}
 `);
 return run;
}

test('all four bays on nine working racks line up with their lamps, collision volumes and notebook models',()=>{
 const run=yard();
 assert.equal(run('racks().length'),9);
 const result=run(`racks().map(e=>{
  const site=depotRackSite(e),entry=inspect(e),mesh=Landmarks.coldStore(depotPart(e)),lights=[];
  drawDriftYardLights({glow(pos){lights.push(pos)}},e,coldStoreBasis(e),0);
  if(entry?.naritaMask!==15||notebookModel(entry,{}).mesh!==mesh||
     !notebookNote(entry).includes(site.good)||!mesh.p.every(Number.isFinite)||contactTree(mesh).radius>e.r)return e.name;
  for(let i=0;i<4;i++){
   const seat=coldStorePodPosition(e,i);
   const hit=projectileImpact({who:'player',damage:1},V.add(seat,[0,-60,0]),seat);
   if(hit?.mount?.slot!==i||hit.entity!==e||Math.hypot(lights[i][0]-seat[0],lights[i][2]-seat[2])>6)return e.name+' '+i;
  }
  return '';
 }).filter(Boolean).join(', ')`);
 assert.equal(result,'');
});
test('the water stock stays missing after a jump, with partial damage and a split lot preserved',()=>{
 const run=yard();
 run(`const rack=yard('cistern'),before=p.rep[rack.faction]||0;
 hitColdStore(rack,1000,true,rack.pos,2);hitColdStore(rack,4000,true,rack.pos,3);
 const after=p.rep[rack.faction],original=inspect(rack);
 hitColdStoreCase(loose()[1],50);reload();`);
 assert.equal(run('original.naritaMask'),7);
 assert.equal(run('before-after'),10);
 assert.equal(run('yard("cistern").bays.join()'),'4000,4000,3000,0');
 assert.equal(run('loose().map(e=>e.amount).join()'),'30,6');
 assert.equal(run('loose()[1].blastHitPoints'),200);
 run(`arrive('Tau-31');const absent=!activeDepotState()&&!loose().length&&!racks().length;
 arrive('Tau-23');const c=yard('cistern');hitColdStore(c,4000,true,c.pos,3)`);
 assert.ok(run('absent&&loose().length===2&&loose().every(e=>e.good==="Water")&&inspect(c).naritaMask===7'));
 assert.equal(run('p.rep[c.faction]'),run('after'));
});
test('both carriers clear every rack on two loaded legs and the gate has a clear run from either face',()=>{
 const run=yard();
 run(`const gate=world.find(e=>e.kind==='gate'),stores=racks();
 flight.pos=[-14310,190,22680];startBerylHaulage();
 const ships=world.filter(e=>e.cedarHaul?.beryl);
 let gap=Infinity;
 for(const e of stores)gap=Math.min(gap,segmentGap(...[-1,1].map(s=>builtGatePoint(gate,[0,0,s*1100])),e.pos)-e.r);
 for(let i=0;i<2450;i++){
  worldClock+=.1;
  for(const ship of ships){
   const at=ship.pos.slice();flySaffronPatrol(ship,.1);
   for(const e of stores)gap=Math.min(gap,segmentGap(at,ship.pos,e.pos)-ship.r-e.r);
  }
 }`,120000);
 assert.equal(run('ships.length'),2);
 assert.ok(run('gap')>80,run('gap'));
});
test('an old mid-flight save waits until a clean reentry for new solids',()=>{
 const run=yard();
 run(`flight.pos=yard('span2').pos.slice();save();const old=readStore(slotKey(p.slot));
 delete old.driftYards;localStorage.setItem(slotKey(p.slot),JSON.stringify(old));startPilot(p.slot)`);
 assert.equal(run('racks().length'),0);
 assert.equal(run("arrive('Tau-31');arrive('Tau-23');racks().length"),9);
});

test('the selected bay stays attached to its signal after restore and clears on release',()=>{
 const run=yard();
 run(`const e=yard('cistern');inspect(e);const rows=schematicMounts(e);`);
 assert.equal(run('contactClass(e)'),'Cargo depot');
 assert.equal(run('rows.length'),4);
 assert.ok(run('selectTargetFitting(e,rows[1]);dist(aimSolution(e),rows[1].anchor)<1e-6'));
 run("reload();const store=yard('cistern')");
 assert.equal(run("target()?.trackedGun"),'store-1');
 assert.ok(run('dist(aimSolution(store),rows[1].anchor)<1e-6'));
 assert.ok(run("hitColdStore(store,4000,true,store.pos,1);!store.trackedGun"));
});

test('the Drift gate accepts off-axis approaches on both faces in each system and returns helm control',()=>{
 for(const [sys,dest] of [['Tau-23','Tau-31'],['Tau-31','Tau-23']])for(const face of [1,-1]){
  const {run}=game();
  run(`mountViewer=renderWorld=renderPortVista=overlayFlight=resizeOverlay=()=>{};
   Math.random=seeded('relay');arrive('${sys}');
   const gate=world.find(e=>e.kind==='gate'&&e.destination==='${dest}');
   const axis=V.mul(V.basis(gate.yaw)[2],${face});
   flight.pos=builtGatePoint(gate,[320,140,-1780*${face}]);flight.vel=[0,0,0];flight.throttle=flight.speed=0;
   const old=resolveHullImpact;let hits=0,dot=null;
   resolveHullImpact=(...a)=>{hits++;return old(...a)};
   focusId=gate.id;keyFlight('F3',{});
   for(let i=0;i<1600&&mode==='flight'&&(p.system!=='${dest}'||transit);i++){
    gameClock+=.05;updateFlight(.05);
    if(transit?.passagePhase==='out')dot=V.dot(flight.direction[2],axis);
   }
   const hold=flight.pos.slice();flight.throttle=1;
   for(let i=0;i<60;i++)updateFlight(.05);`,120000);
  assert.equal(run('p.system'),dest);
  assert.ok(run("mode==='flight'&&!transit&&dot>.9999&&dist(hold,flight.pos)>250"),sys+' '+face);
  assert.equal(run('hits'),0);
 }
});

test('Dessa needs two close inspections, a handover and a witnessed film before filing at Cedar',()=>{
 const run=yard();
 run(`mountViewer=()=>{};
 const act=k=>doAction('relief:'+k),card=()=>p.notebook?.[JSON.stringify(['artifact',couplingCardId])];
 act('accept');`);
 assert.ok(run('!p.reliefHand&&!card()'));
 run("dockAt(laneRoutePort(berylReceiver));act('accept');act('private')");
 assert.equal(run('p.reliefHand.phase'),'water');
 run(`arrive('Tau-23');flight.pos=[0,0,0];
 const tank=yard('cistern');
 openPage('log');act('scan'+tank.id);act('file');back();
 inspect(couplingContact('train'));`);
 assert.equal(run('p.reliefHand.phase'),'water');
 run("inspect(tank);reload()");
 assert.equal(run('p.reliefHand.phase'),'train');
 assert.ok(run('!card()'));
 run(`const train=couplingContact('train');train.salvaged=true;inspect(train);reload();`);
 assert.equal(run('p.reliefHand.phase'),'match');
 assert.ok(run("card()&&notebookModel(card(),{}).mesh.surfaceAtlas==='paper/relief-hand'"));
 run(`openPage('log');act('card');counter.view={key:couplingCardId};counter.heading=counter.tilt=0;act('turn');`);
 assert.ok(run("counter.view.turn.back&&ui.innerHTML.includes('Wagon 03 · 3 marks · MR')"));
 assert.match(run('ui.innerHTML'),/relief:file/);
 assert.doesNotMatch(run('ui.innerHTML'),/relief:read[1-4]/);
 run("act('turn');p.reliefHand.wrong=true;act('file');act('file')");
 assert.ok(run("page==='log'&&!p.reliefHand.wrong&&p.reliefHand.phase==='claim'"));
 run("back();arrive('Tau-31');dockAt(laneRoutePort(couplingCedar));act('public')");
 assert.ok(run('!p.reliefHand.choice'));
 run(`arrive('Tau-23');inspect(couplingContact('witness'));reload();
 arrive('Tau-31');dockAt(laneRoutePort(couplingCedar));const cash=p.credits;
 act('public');act('public');reload();arrive('Tau-23');dockAt(laneRoutePort(berylReceiver));act('private')`);
 assert.equal(run('p.credits-cash'),2800);
 assert.ok(run("p.reliefHand.choice==='public'&&notebookNote(card()).includes('corrected notice')"));
});

test('a private settlement leaves a different note and cannot be filed twice',()=>{
 const run=yard();
 run(`mountViewer=()=>{};p.reliefHand={phase:'claim'};fileCouplingCard();
 dockAt(laneRoutePort(berylReceiver));const cash=p.credits;
 doAction('relief:private');reload();doAction('relief:private');`);
 assert.equal(run('p.credits-cash'),1600);
 assert.ok(run("p.reliefHand.choice==='private'&&couplingCardNote().includes('two signatures')"));
});

test('the paper atlas places the four legible signatures on the reverse in train order',()=>{
 const run=yard();
 run(`const ink=[],make=document.createElement;
 document.createElement=tag=>{
  const canvas=make(tag),base=canvas.getContext('2d'),pen={createRadialGradient:base.createRadialGradient,save(){},restore(){},fillRect(){},scale(){},rotate(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}};
  canvas.getContext=()=>pen;
  let offset=0;
  pen.translate=(x,y)=>{if(x===0)offset=y};
  pen.fillText=text=>ink.push([offset,text]);
  return canvas;
 };
 const card=couplingPaper();document.createElement=make;`);
 assert.ok(run('card.width===1024&&card.height===2048'));
 assert.equal(run("ink.filter(([,t])=>t==='JL'||t==='MR').map(([y,t])=>y+t).join()"),'1024JL,1024JL,1024MR,1024MR');
 assert.ok(run("ink.some(([y,t])=>y===0&&t.includes('COUPLING MARKS'))"));
});
