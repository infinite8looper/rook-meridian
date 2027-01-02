import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

// The Choir gunboat fight through the shipped flight, input and HUD code.
function pursuit(){
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshHud=updateFlightHud;
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:'Omicron Minor',port:null,cellCustody:'Rook',
  mission:{source:'story',index:11,step:2,n:0,system:'Omicron Minor',lairRevision:1,lairChart:2,colonyWing:1}});
  spawnLocal();enterFlight();Math.random=seeded('task plate');
  const state=lairState(),r=state.colonyRescue,first=colonyFoes().filter(e=>e.colonyWatch===0),scout=first[1];
  const task=()=>currentTask(),cap=input=>taskControl(currentTask().action,input)?.cap;
  // Follow the order exactly as printed, through the pilot's own controls.
  const obey=()=>{const press=taskControl(currentTask().action,'keyboard').press;keyFlight(press.split(':')[1],{})};
  const reveal=()=>{r.clock=5;r.revealed[0]=1;state.phase='fight';scout.cloak=0;scout.pos=V.add(flight.pos,[0,0,300]);scout.vel=[0,0,20];updateLairFlight(.01)};`);
 return run;
}

test('before contact the plate asks for a look behind, and says when there is nothing to press',()=>{
 const run=pursuit();
 assert.equal(run('task().goal'),'Stay with Kade');
 assert.equal(run("task().action.command+'/'+cap('keyboard')"),'behind/HOLD V');
 run("keys.add('KeyV')");
 assert.equal(run('task().state'),'wait');
 assert.equal(run('taskControl(task().action)'),null);
});

test('following each printed order selects, tracks and fires on the attacker',()=>{
 const run=pursuit();run('reveal();focusId=expeditionShip("kade").id');
 assert.equal(run("[task().state,task().action.verb,cap('keyboard')].join('/')"),'act/Target/N');
 run('obey()');
 assert.ok(run('target()===colonyObjective(state)&&isHostile(target())'));
 assert.equal(run("[task().state,task().action.verb,cap('keyboard')].join('/')"),'act/Track/Enter');
 run('obey()');
 assert.ok(run("flight.autoMode==='track'&&flight.auto===focusId"));
 assert.equal(run("[task().state,task().action.verb,cap('keyboard')].join('/')"),'hold/Fire on/HOLD J');
 run("keys.add('KeyJ')");
 assert.equal(run('task().action.verb'),'Keep firing on');
});

test('the rear seat asks the pilot to face forward because Track cannot fire from there',()=>{
 const run=pursuit();run("reveal();focusId=scout.id;pilotCommand('goto');keys.add('KeyV')");
 assert.equal(run('keyboardTrackSight()'),null);
 assert.equal(run("task().action.verb+'/'+cap('keyboard')"),'Face forward/RELEASE V');
 // The Look back switch latches the seat. Pressing V again would not turn it.
 run("keys.delete('KeyV');flight.rearLook=true");
 assert.equal(run("cap('keyboard')"),'TAP');
});

test('danger comes first and keeps the task it interrupted',()=>{
 const run=pursuit();run('reveal();focusId=scout.id;p.shield=maxShield()*.2;p.bats=3');
 assert.equal(run("[task().state,cap('keyboard'),task().goal].join('/')"),'danger/F/Fight off the Choir');
 run('obey()');
 assert.ok(run('p.shield>maxShield()*.3'));
 assert.equal(run('task().state'),'act');
 // With an empty rack there is nothing to press, so the task keeps the plate.
 run('p.shield=maxShield()*.2;p.bats=0');
 assert.equal(run('task().action.verb'),'Track');
 run("flight.gunLimitedAt=simTime;keys.add('KeyJ')");
 assert.equal(run('task().action.verb'),'Release the trigger');
});

test('each input device sees its own control',()=>{
 const run=pursuit();run('reveal();focusId=scout.id');
 assert.equal(run("['keyboard','pad','touch'].map(cap).join('/')"),'Enter/LB + ↑/TAP');
 run("pilotCommand('goto')");
 assert.equal(run("['keyboard','pad','touch'].map(cap).join('/')"),'HOLD J/HOLD RT/HOLD');
 // Holding the plate is a real trigger. It is not tied to the Controls panel.
 run("beginConsoleHold(7,'KeyJ',{closest:s=>s==='.order-plate'})");
 assert.ok(run("pilotHeld('KeyJ')&&flight.consoleSight"));
});

test('the way home names the port, then the time left, then the landing request',()=>{
 const run=pursuit();run("state.phase='homeward';const port=laneRoutePort('Toledo');clearFlightTarget()");
 assert.equal(run("task().action.command"),'select');
 run("focusId=port.id");
 assert.equal(run("[task().action.verb,task().action.object,cap('keyboard')].join('/')"),'Go to/Juniper Beacon/Enter');
 run("obey();flight.vel=V.mul(V.unit(V.sub(port.pos,flight.pos)),300)");
 assert.equal(run('task().state'),'wait');
 assert.match(run('task().progress'),/^about \d+ (s|min)$/);
 run("clearFlightTarget();manualFlight(false);state.phase='berth';focusId=port.id");
 assert.equal(run("task().action.verb+'/'+cap('keyboard')"),'Request landing/Enter');
});

test('Orders repeats the plate, and the fight leaves the plate when it ends',()=>{
 const run=pursuit();run('reveal();focusId=scout.id;refreshHud()');
 assert.match(run("$('#objectivebox').innerHTML"),/<b>Fight off the Choir<\/b>.*\[Enter\] or \[1\] to track/);
 assert.equal(run('ui.orderPlate.parts.cap.textContent'),'Enter');
 assert.equal(run('ui.dataset.taskMode'),'goto');
 run("p.mission=null;refreshHud()");
 assert.match(run('currentTask().id'),/^free-/);
 assert.notEqual(run('ui.orderPlate.parts.goal.textContent'),'Fight off the Choir');
 run("mode='station'");
 assert.equal(run('currentTask()'),null);
});

test('a refusal is printed on the plate and a command that worked is not',()=>{
 const run=pursuit();
 // Notices are silenced by the shared harness. Post one the way notify does.
 run(`reveal();focusId=scout.id;refreshHud();
  const post=text=>{flight.view='chase';flight.deckNotice={text,until:Date.now()+2600};taskPressedAt=Date.now();refreshHud();return ui.orderPlate.parts.goal.textContent};
  flight.view='chase';refreshHud();`);
 assert.equal(run("post('Select a port, gate or lane to dock.')"),'Select a port, gate or lane to dock.');
 // News that happens to follow a view or steering key is not an answer to it.
 run('taskPressedAt=0');
 assert.equal(run("['F5','KeyV','KeyJ','KeyW'].some(code=>refusable.has(code))"),false);
 assert.equal(run(`flight.deckNotice={text:'Ore released · B to tractor',until:Date.now()+2600};refreshHud();ui.orderPlate.parts.goal.textContent`),'Fight off the Choir');
 run("pilotCommand('goto')");
 assert.equal(run("post('Tracking')"),'Fight off the Choir');
});

test('no touch label names a key the phone does not have',()=>{
 const run=pursuit();
 for(const cap of JSON.parse(run("JSON.stringify(Object.keys(taskCommands).map(command=>taskControl({command},'touch').cap))")))assert.match(cap,/^(TAP|HOLD|)$/);
});

test('free flight suggests a step without asking for one',()=>{
 const run=pursuit();
 run("p=newPilot('free');spawnLocal();enterFlight();clearFlightTarget();flight.lastHit=undefined;world=world.filter(e=>!isHostile(e)&&!areaTractorCargo(e));refreshHud()");
 assert.equal(run("[task().state,task().action.verb,cap('keyboard')].join('/')"),'idle/Open Contacts/L');
 run("focusId=world.find(e=>e.kind==='gate').id;refreshHud()");
 assert.equal(run("[task().state,task().action.verb,cap('keyboard')].join('/')"),'idle/Take/Enter');
 assert.match(run('task().progress'),/ to go$/);
 // Mining: close in, then fire, then draw the ore aboard.
 run("const rock=world.filter(e=>e.kind==='rock'&&e.ore!==0)[0];focusId=rock.id;flight.pos=V.add(rock.pos,[0,0,-rock.r-gun().range-900]);refreshHud()");
 assert.equal(run("task().action.verb+'/'+cap('keyboard')"),'Approach/Enter');
 run("flight.pos=V.add(rock.pos,[0,0,-200]);refreshHud()");
 assert.equal(run("task().action.verb+'/'+cap('keyboard')"),'Fire on/HOLD J');
});

test('a bearing never reads as distance remaining',()=>{
 const run=pursuit();run('reveal();focusId=scout.id;flight.yaw=flight.pitch=0');
 const words=JSON.parse(run("JSON.stringify([[300,0,0],[-300,0,0],[0,0,300],[0,0,-300],[0,300,0]].map(at=>{scout.pos=V.add(flight.pos,at);return taskBearing(scout).replace(/^[\\d.,]+ k?m /,'')}))"));
 assert.deepEqual([...words].sort(),['above','ahead','astern','to port','to starboard']);
});

test('a refused berth is not asked for again',()=>{
 const run=pursuit();
 run(`p=newPilot('classic');Object.assign(p,{chapter:6,system:allStory()[6].steps[9].system||allStory()[6].system,port:null,mission:{source:'story',index:6,step:10,n:0,system:allStory()[6].steps[10].system||allStory()[6].system,krellRevision:3}});p.system=p.mission.system;spawnLocal();enterFlight();
  const berth=obj();flight.dockRefused={id:berth.id,at:simTime};flight.order={text:'Land',hint:''}`);
 assert.notEqual(run("contactTask(berth,'').action.command"),'dock');
});

test('a homing missile puts the decoy key on the plate until a decoy draws it off',()=>{
 const run=pursuit();run('reveal();focusId=scout.id;p.cm=3;refreshHud()');
 run("launchBolt(V.add(flight.pos,[0,0,-600]),[0,0,200],{who:'enemy',radius:3,ttl:9,track:2,damage:5});refreshHud()");
 assert.equal(run("task().action.verb+'/'+cap('keyboard')+'/'+cap('touch')+'/'+task().state"),'Drop a decoy/Y/TAP/danger');
 assert.equal(run('task().goal'),'Fight off the Choir');
 run("bolts.at(-1).decoy=1;refreshHud()");
 assert.notEqual(run('task().action.command'),'decoy');
 run("bolts.at(-1).decoy=null;p.cm=0;refreshHud()");
 assert.notEqual(run('task().action.command'),'decoy');
 assert.equal(run('task().progress'),'No decoys left');
 run("updateRadio(.05);bolts=[];updateRadio(.05);refreshHud()");
 assert.equal(run('task().progress'),'Missile clear');
 run('simTime+=3.1;refreshHud()');
 assert.notEqual(run('task().progress'),'Missile clear');
});

test('outside, a marker under the overhead console moves below it',()=>{
 const run=pursuit();
 run("ui.orderPlate={};flight.view='chase';ui.rearBoxes=[{left:0,right:430,top:0,bottom:48},{left:0,right:430,top:47,bottom:105},{left:0,right:150,top:270,bottom:375}]");
 assert.ok(run('outsideViewTop(200)>105&&outsideViewTop(200,47)>105+47'),'the brackets and the name clear the metal as well');
 assert.ok(run('outsideViewTop(100)<270'),'the ship console at the foot is not overhead');
 assert.equal(run('outsideViewTop(600)'),40);
 run("flight.view='cockpit'");assert.equal(run('outsideViewTop(200)'),40);
});

test('the unclear orders have a goal of their own',()=>{
 const run=pursuit();
 const goal=text=>run(`missionGoal(${JSON.stringify(text)})`);
 run("p.mission.expeditionState=null");
 assert.equal(goal('Take up the customs watch'),'Fly to Ward’s customs post');
 assert.equal(goal('Hold the inbound heading'),'Fly toward Eisenmark until it calls');
 assert.equal(goal('Enter the lair and return through the collapsing hole'),'Take the power cell and escape');
 assert.equal(goal('Fly the unpowered ore lane · ring 3 of 5'),'Reach Bellwether through ore ring 3 of 5');
 assert.equal(goal('Land at Foundry'),'Land at Foundry');
});

test('outside Alder’s radius the plate brings the pilot back before it names another raider',()=>{
 const {run,context,updateFlightHud}=game({startFree:false});context.refreshHud=updateFlightHud;
 run(`p=newPilot('classic');Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1,borderSurvey:1});
  p.mission={source:'story',index:2,step:3,n:0,system:p.system,willardRevision:7};
  spawnLocal();enterFlight();
  Object.assign(passageState(),{phase:'travel',mark:4,convoyOrders:true,entrance:true});buildStage(false);
  const lead=passageShip('lead');lead.pos=passagePoint(-34010,-200,62219);passageShip('wing').pos=V.add(lead.pos,[120,50,0]);
  flight.pos=V.add(lead.pos,[0,40,-120]);updatePassage(.05);updatePassage(.05);
  const raider=world.find(e=>e.passageFoe&&!e.dead);
  flight.pos=V.add(lead.pos,[0,1700,0]);raider.pos=V.add(flight.pos,[0,0,500]);focusId=raider.id;updatePassage(.05);refreshHud()`);
 assert.ok(run('!!raider&&passageState().outside'));
 assert.match(run('currentTask().goal'),/Return to Alder/);
 assert.match(run("currentTask().action.verb+' '+currentTask().action.object"),/^Join formation with .*Alder/);
 run("doAction(taskControl(currentTask().action,'keyboard').press);refreshHud()");
 assert.ok(run("flight.autoMode==='formation'&&flight.auto===lead.id"));
 run("flight.pos=V.add(lead.pos,[0,200,0]);updatePassage(.05);refreshHud()");
 assert.doesNotMatch(run('currentTask().goal'),/Return to Alder/);
});

test('an order to listen never sends the pilot to an empty map',()=>{
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
  const orderTask=(hint,text='Stay with the surviving escort.')=>flightOrderTask({goal:text},null,null,{text,hint})`);
 assert.equal(run("orderTask('Listen for Ward on the far side of the gate.').action.object"),'and listen');
 assert.equal(run("orderTask('Launch window open.','Stay near Night Ferry. Wait for Orrel’s survey fix.').action.object"),'and listen');
 assert.equal(run("orderTask('Watch for fighters.','Evade fire while Kade marks the generators.').action.verb"),'Keep moving');
 assert.ok(run("orderTask('Fly on.').unresolved"));
 assert.equal(run("orderTask('Fly on.').action.command"),'map');
 assert.equal(run("p.mission={source:'story',index:0,step:0,n:0,system:p.system};orderTask('Fly on.').action.verb"),'Stand by');
});

test('an open touch console never hides its tabs behind the order plate',()=>{
 const run=pursuit();
 run(`const seat={style:{}};ui.orderPlate=seat;flight.consolePage='Combat';
  const panel={offsetHeight:200};ui.deck={center:{offsetHeight:200,querySelector:()=>panel}};
  const where=()=>{const at=name=>Number(seat.seat.match(new RegExp('(?:^|;)'+name+':([-0-9.]+)px'))[1]);
   return {top:at('top')-at('height')/2,bottom:at('top')+at('height')/2}};`);
 // A landscape phone, leaned toward the centre glass of each hull.
 for(const name of ['fighter','courier','hauler','scout']){
  const at=height=>JSON.parse(run(`panel.offsetHeight=${height};
   seatOrderPlate({fit:{frame:'${name}'},width:1481,height:833,left:-740,top:-559,roll:0},844,390);JSON.stringify(where())`));
  const edge=JSON.parse(run(`JSON.stringify(flightDecks['${name}'].center.map(q=>q[1]))`)),y=q=>195-559+833*q/394;
  const low=y(Math.max(...edge)),deep=low-y(Math.min(...edge)),inside=at(200),risen=at(300);
  assert.ok(risen.bottom<=low-deep*1.5+.2,name+' covers the open console');
  assert.ok(risen.top>0&&risen.bottom-risen.top>=44,name+' loses the order');
  assert.ok(inside.bottom>risen.bottom,name+' leaves the metal for a console inside the glass');
  run('flight.consolePage=null');assert.deepEqual(at(300),inside,name+' moves without an open console');
  run("flight.consolePage='Combat'");
 }
});

test('an order pairs its verb with the kind of place it names',()=>{
 const {run}=game();
 const said=(verb,object)=>run(`(a=>a.verb+' '+a.object+' '+a.command)(naturalOrder({verb:'${verb}',object:'${object}',command:'dock'}))`);
 assert.equal(said('Dock with','survey hole'),'Take the survey hole dock');
 assert.equal(said('Dock at','Meridian jump gate'),'Take Meridian jump gate dock');
 assert.equal(said('Dock with','relay'),'Enter the relay dock');
 assert.equal(said('Dock at','Enter the airlock'),'Enter the airlock dock');
 assert.equal(said('Dock at','Verdant Gate'),'Dock at Verdant Gate dock');
 assert.equal(said('Dock at','Copper Reach'),'Dock at Copper Reach dock');
 assert.equal(said('Go To','survey fix'),'Go to the survey fix dock');
 assert.equal(said('Approach','light 10'),'Approach light 10 dock');
});

test('a long leg gives its range until the ship is up to cruise speed',()=>{
 const {run}=game();
 run(`p=newPilot('classic');spawnLocal();enterFlight();
  const port=world.find(e=>e.kind==='station');port.pos=V.add(flight.pos,[60000,0,0]);`);
 assert.match(run('flight.vel=[60,0,0];taskArrival(port)'),/km to go$/);
 assert.match(run('flight.vel=[565,0,0];taskArrival(port)'),/^about 2 min$/);
 run('port.pos=V.add(flight.pos,[6000,0,0])');
 assert.match(run('flight.vel=[60,0,0];taskArrival(port)'),/^about 2 min$/);
});

test('the raid on Verdant Reach asks for a defence, and the chase that follows says to hold fire',()=>{
 const {run,context,updateFlightHud}=game({startFree:false});
 context.refreshHud=updateFlightHud;
 run(`p=newPilot('classic');p.chapter=1;p.mission={source:'story',index:1,step:2,n:0,system:'Colorado',hunt:{phase:'signal',time:0,ships:{},down:[],leg:0}};`);
 assert.equal(run("missionGoal('Defend Verdant Reach')"),'Defend Verdant Reach');
 run('p.mission.step=3');assert.equal(run('step().kind'),'hunt');
 assert.equal(run("missionGoal('Follow the cargo')"),'Follow the tagged cargo ship. Do not fire on it');
});

test('an approach to a trade lane is not called docking',()=>{
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');p.system='New York';p.port=null;spawnLocal();enterFlight();lane=world.find(e=>e.kind==='lane');focusId=lane.id;flight.auto=lane.id;flight.autoMode='dock'`);
 assert.equal(run('contactTask(lane).action.object'),'to the trade lane');
});

// The first paid interval ends with a call in flight, often in the middle of a fight.
test('Kade’s first call puts the way to the Hearth bar on the plate',()=>{
 const {run,context,updateFlightHud}=game({startFree:false});context.refreshHud=updateFlightHud;
 const begin=system=>run(`p=newPilot('classic');Object.assign(p,{chapter:1,system:'${system}',port:null,mission:null,credits:60000,rank:3,storyWork:{chapter:1,target:15192,earned:true}});p.knownSystems=['New York','Colorado'];radio=null;routeEnd=null;
  spawnLocal();enterFlight();refreshHud()`);
 for(const system of ['New York','Colorado']){
  begin(system);
  assert.ok(run("p.storyWork.earned&&!p.ashbyInvited"));
  run('sendAshbyInvitation();radio=null;refreshHud()');
  assert.ok(run('p.ashbyInvited&&p.ashbyCourse'),system);
  assert.match(run('currentTask().goal'),/Meet Kade and Ward at the Hearth arrivals bar/);
  assert.notEqual(run('currentTask().action.command'),'contacts');
  assert.equal(run('obj()?.kind'),system==='New York'?run("invitedPort().kind"):'gate');
 }
 // A route the pilot chose first stays, and the plate takes over when it is done.
 begin('New York');
 run("routeEnd='Colorado';sendAshbyInvitation();radio=null");
 assert.equal(run('p.ashbyCourse'),undefined);assert.equal(run('routeEnd'),'Colorado');
 run('routeEnd=null;followAshbyInvitation()');
 assert.equal(run('p.ashbyCourse'),true);
});
