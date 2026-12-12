import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

test('a normal receiver acquires ship and loot contacts at 2.5 km, drops distant locks, and retains navigation marks',()=>{
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];updateEnvironment(0);
  const contact=makeEnemy([0,0,2400]),loot=add('salvage','Copper',[0,0,2506],{r:5,good:'Copper'});
  const marker=add('waypoint','Course fix',[0,0,24000]);
  const port=add('station','Far port',[0,0,15000]);
  const task=makeEnemy([0,0,12000],true);
  findTarget(true);
  const locked=focusId===contact.id;
  contact.pos[2]=2500+contact.r;const atEdge=bandContacts('Ships').includes(contact);
  contact.pos[2]+=.1;updateEnvironment(0);
  const cleared=focusId==null,missing=!bandContacts('Ships').includes(contact);
  const after=bandContacts('All');loot.pos[2]=2505;
  const foundLoot=bandContacts('Loot').includes(loot);`);
 assert.equal(run('locked&&atEdge&&cleared&&missing'),true);
 assert.equal(run('!after.includes(loot)&&foundLoot'),true);
 assert.equal(run('after.includes(port)&&after.includes(marker)&&after.includes(task)'),true);
});
test('receiver attenuation at either ship still limits ordinary contacts inside the hardware range',()=>{
 const {run}=game();
 run(`world=[];hazardZones=[];
  const freighter=add('traffic','Ore ship',[0,0,1800],{r:8});flight.pos=[0,0,0];
  const cloud={name:'Test cloud',kind:'nebula',r:500,pos:flight.pos.slice()};
  hazardZones=[cloud];updateEnvironment(0);const pilotHidden=!sensorVisible(freighter);
  cloud.pos=freighter.pos.slice();updateEnvironment(0);const targetHidden=!sensorVisible(freighter);
  hazardZones=[];updateEnvironment(0);const acquired=sensorVisible(freighter);`);
 assert.equal(run('pilotHidden&&targetHidden&&acquired'),true);
});

test('radar separates contacts across the outer 1.5 km and keeps distant broadcast marks at its rim',()=>{
 const {run}=game();
 run(`flight.pos=[0,0,0];flight.direction=V.basis();const echo=d=>radarPosition({pos:[d,0,0]})[0];`);
 assert.equal(run('echo(1250)'),.5);
 assert.equal(run('echo(2000)'),.8);
 assert.equal(run('echo(9000)'),1);
});

test('long-range seekers distinguish an ordinary contact from a transmitted objective',()=>{
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];flight.direction=V.basis();
  p.secondary=U.secondaries.findIndex(s=>s.registry==='Hornet');
  const contact=makeEnemy([0,0,2980]);const passive=missileReadiness(contact);
  objectiveId=contact.id;const transmitted=missileReadiness(contact);
  contact.pos[2]=3001;const beyond=missileReadiness(contact);`);
 assert.equal(run('passive'),'NO HOSTILE TARGET');
 assert.equal(run('transmitted'),'MISSILE READY');assert.equal(run('beyond'),'OUT OF RANGE');
});

test('losing an ordinary formation leader releases the autopilot and stale contact controls cannot follow it',()=>{
 const {run}=game();
 run(`world=[];hazardZones=[];flight.pos=[0,0,0];
  const freighter=add('traffic','Convoy tender',[0,0,2100],{r:6});focusId=freighter.id;
  maneuver('formation',freighter);const joined=flight.auto===freighter.id;
  freighter.pos[2]=2600;updateEnvironment(0);
  const lost=flight.auto==null&&flight.autoMode==null&&focusId==null;
  mode='menu';page='contacts';
  for(const action of ['goto','lock','contactwing'])doAction(action+':'+freighter.id);
  const stillOpen=mode==='menu'&&page==='contacts'&&flight.auto==null&&focusId==null;
  const wreck=add('wreck','Known fix',[0,0,4800],{r:4});rememberLocation(wreck);
  environment.sensorRange=400;doAction('goto:'+wreck.id);`);
 assert.ok(run('joined&&lost&&stillOpen'));
 assert.ok(run("mode==='flight'&&flight.auto===wreck.id"));
});

test('a surveyed static wreck stays selected while sensors cannot resolve its hull',()=>{
 const {run}=game();
 run(`hazardZones=[{name:'Receiver noise',kind:'sensor interference',pos:flight.pos.slice(),r:600,loss:.8}];
  const wreck=add('wreck','Purchased bearing',V.add(flight.pos,[0,0,9200]),{r:10});rememberLocation(wreck,'Purchased coordinates');
  focusId=wreck.id;updateEnvironment(0);`);
 assert.ok(run('!sensorVisible(wreck)&&chartContactVisible(wreck)&&target()===wreck'));
 run('wreck.dead=true;updateEnvironment(0)');assert.ok(run('!target()'));
});

test('a launch target is checked at the chart and again when leaving the hangar',()=>{
 const {run}=game();
 run(`p.port='Manhattan';mode='station';const visitor=world.find(e=>e.kind==='traffic');
  visitor.pos=V.add(flight.pos,[0,0,4500]);navigationAction('chartgoto',visitor.id);
  const rejected=!p.launchTarget;p.launchTarget=visitor.name;finishLaunch();
  const lost=p.launchTarget==null&&focusId!==visitor.id;`);
 assert.ok(run('rejected&&lost'));
});

test('Hearth range and contact order refer to the landing ring even over a giant planet',()=>{
 const {run}=game();
 run(`p=newPilot('classic');p.port=null;spawnLocal();enterFlight();
  const earth=laneRoutePort('Manhattan'),ring=contactFix(earth);
  flight.pos=V.add(ring,[0,500,0]);navChoice=earth.id;focusId=earth.id;
  const farther=add('station','Outer landing office',V.add(flight.pos,[0,850,0]),{r:40});
  const contacts=bandContacts('Solars'),label=displayDistance(500),center=displayDistance(dist(earth.pos,flight.pos));
  const info=contactSummary(earth);contactBand='Solars';contactsPage();const list=ui.innerHTML;
  paintTargetStatus=()=>{};targetStatusPage();`);
 assert.ok(run('center!==label&&contacts.includes(earth)&&contacts.indexOf(earth)<contacts.indexOf(farther)'));
 assert.ok(run("info.includes(label)&&!info.includes(center)&&list.includes(label)&&ui.innerHTML.includes(label)"));
});
