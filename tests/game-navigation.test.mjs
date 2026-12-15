import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';
import {npcPortFixture} from './helpers/flight-fixtures.mjs';

const formationLaneFixture=`world=[];let entry=add('lane','Entry',[0,0,0],{r:42}),exit=add('lane','Exit',[0,0,1800],{r:42});entry.mate=exit.id;exit.mate=entry.id;let leader=add('traffic','Wing leader',[0,0,0],{r:6,model:0,faction:'Zoners',yaw:0,pitch:0,vel:[0,0,40]});flight.pos=[-36,0,-54];flight.vel=[0,0,40];flight.yaw=flight.pitch=flight.roll=0;flight.auto=leader.id;flight.autoMode='formation';`;
test('nearby formation couples without teleporting and resumes following at lane exit',()=>{
 const run=game();run(formationLaneFixture+`let before=flight.pos.slice();startNpcLane(leader,entry);updateTransit(0)`);
 assert.equal(run('transit.formation'),run('leader.id'));assert.ok(run('dist(before,flight.pos)')<1e-9);
 run('for(let i=0;i<600&&transit;i++)updateFlight(1/120)');assert.equal(run('transit'),null);assert.equal(run('leader.npcLane'),null);assert.equal(run('flight.auto'),run('leader.id'));assert.equal(run('flight.autoMode'),'formation');assert.ok(run('dist(V.sub(flight.pos,leader.pos),[-36,0,-54])')<1e-6);assert.ok(run('dist(flight.vel,leader.vel)')<1e-6);
});
test('a fractional final tick releases both ships together without advancing just the leader',()=>{
 const run=game();
 run(formationLaneFixture+`startNpcLane(leader,entry);
 const ride=leader.npcLane,dt=1/120;
 ride.age=ride.duration-dt-1e-14;
 updateFlight(dt);`);
 assert.ok(run('ride.age===ride.duration&&!transit&&!leader.npcLane&&flight.auto===leader.id'));
 assert.ok(run('dist(leader.pos,ride.end)<1e-8&&dist(flight.vel,leader.vel)<1e-8'));
});
test('formation lane disruption releases player and leader at their current positions',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);for(let i=0;i<80;i++)updateFlight(1/120);let playerBefore=flight.pos.slice(),leaderBefore=leader.pos.slice();damageLane(exit,999);updateFlight(1/120)`);
 assert.equal(run('transit'),null);assert.equal(run('leader.npcLane'),null);assert.ok(run('dist(playerBefore,flight.pos)')<1e-9);assert.ok(run('dist(leaderBefore,leader.pos)')<1e-9);assert.equal(run('flight.auto'),null);
});
test('manual lane disengagement leaves the leader traveling and cannot recouple remotely',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);updateFlight(.1);let before=flight.pos.slice();manualFlight()`);
 assert.equal(run('transit'),null);assert.ok(run('leader.npcLane'));assert.equal(run('flight.auto'),null);assert.ok(run('dist(before,flight.pos)')<1e-9);
 run(`flight.auto=leader.id;flight.autoMode='formation';flight.pos=[0,0,-1000]`);assert.equal(run('joinFormationLane(leader,entry)'),false);
});
test('loss of a lane formation leader releases control without nonfinite motion',()=>{
 const run=game();run(formationLaneFixture+`startNpcLane(leader,entry);updateFlight(.1);leader.dead=true;updateFlight(.01)`);assert.equal(run('transit'),null);assert.equal(run('flight.auto'),null);assert.equal(run('flight.pos.every(Number.isFinite)&&flight.vel.every(Number.isFinite)'),true);
});


const multiLaneFixture=`world=[];let port=add('station','Destination',[0,0,10000],{r:50}),a=add('lane','A',[0,0,100],{r:42}),b=add('lane','B',[3000,0,0],{r:42}),c=add('lane','C',[3000,0,100],{r:42}),d=add('lane','D',[0,0,9900],{r:42});a.mate=b.id;b.mate=a.id;c.mate=d.id;d.mate=c.id;let trader=add('traffic','Trader',[0,0,0],{r:6,model:0,yaw:0,vel:[0,0,0]});`;
test('NPC route planning finds a beneficial multi-pair path instead of a greedy direct entry',()=>{
 const run=game();run(multiLaneFixture);assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[a.id,c.id].join()'));assert.equal(run('npcRouteLane(trader,port).id'),run('a.id'));
 run('world.reverse()');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[a.id,c.id].join()'));
});
test('multi-pair routes replan around disabled lanes and exclude completed pairs',()=>{
 const run=game();run(multiLaneFixture+'damageLane(a,999)');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[c.id].join()'));
 run('a.disabledUntil=0;trader.pos=b.pos.slice();trader.routeLaneUsed=[a.id,b.id]');assert.equal(run('npcLanePlan(trader,port).entries.join()'),run('[c.id].join()'));
 run('damageLane(c,999)');assert.equal(run('npcLanePlan(trader,port).entries.length'),0);
});
test('direct traffic skips repeated searches but couples as soon as the landing ring crosses the saving threshold',()=>{
 const run=game();run(multiLaneFixture+`
  c.dead=d.dead=true;
  a.pos=[0,0,2000];b.pos=[0,0,3000];port.landingRing=[0,0,2784.99];
  const full=npcLanePlan;let calls=0;
  npcLanePlan=(...args)=>{calls++;return full(...args)};
  for(let i=0;i<120;i++)npcRouteLane(trader,port);
 `);
 assert.equal(run('calls'),1);
 assert.equal(run('trader.routeItinerary.length'),0);
 assert.equal(run('port.landingRing[2]+=.02;npcRouteLane(trader,port).id'),run('a.id'));
 assert.equal(run('calls'),2);
});
test('direct traffic reacts immediately to a repaired, unjammed, newly available or moved lane',()=>{
 for(const [before,after] of [
  ['a.disabledUntil=simTime+1','simTime+=1'],
  ['a.convoyJammed=true','a.convoyJammed=false'],
  ['trader.routeLaneUsed=[a.id,b.id]','trader.routeLaneUsed.length=0'],
  ['a.dead=b.dead=true','a.dead=b.dead=false'],
  ['b.pos[2]=110','b.pos[2]=9900'],
  ['a.mate=a.id','a.mate=b.id'],
  ['a.gridRings=b.gridRings=[c.id];c.disabledUntil=simTime+1','c.disabledUntil=0']
 ]){
  const run=game();run(multiLaneFixture+`d.dead=true;b.pos=[0,0,9900];${before}`);
  assert.equal(run('npcRouteLane(trader,port)'),null,before);
  assert.equal(run(after+';npcRouteLane(trader,port)?.id'),run('a.id'),after);
 }
});
test('traffic itineraries track the full planner through changing approaches and outages',()=>{
 const run=game();run(multiLaneFixture+`
  const pilots=[trader,...Array.from({length:4},(_,i)=>add('traffic','Pilot '+i,[0,0,0],{}))];
  let mismatch=null;
  for(let t=0;t<2000&&!mismatch;t++){
   simTime+=1/30;
   if(t%131===0)c.disabledUntil=simTime+2;
   a.convoyJammed=t%277<80;
   port.pos[2]=5000+4800*Math.sin(t/160);
   for(const [i,pilot] of pilots.entries()){
    pilot.pos[0]=i*750;
    pilot.pos[2]=3800+4000*Math.cos(t/200+i);
    pilot.routeLaneUsed=(t+i*97)%343<80?[c.id,d.id]:[];
    const expected=npcLanePlan(pilot,port).entries;
    const actual=npcRouteLane(pilot,port);
    if(expected[0]!==actual?.id||expected.join()!==pilot.routeItinerary.join())mismatch={i,t,expected,actual:pilot.routeItinerary};
   }
  }
 `);
 assert.equal(run('mismatch'),null);
});
test('lane route planning rejects detours and unnecessary coupling overhead',()=>{
 const run=game();run(multiLaneFixture+'port.pos=[0,0,200]');assert.equal(run('npcLanePlan(trader,port).entries.length'),0);assert.equal(run('npcLanePlan(trader,port).cost'),200);
});
test('ambient traffic traverses two selected lane pairs and reaches the final destination',()=>{
 const run=game();run(multiLaneFixture+`port.pos=[0,0,11000];add('station','Origin',[-1000,0,-1000],{r:50});trader.routeDestination=port.id;let entries=[];for(let i=0;i<120*90&&!trader.routeWait;i++){const prior=trader.npcLane;if(!updateNpcLane(trader,1/120))updateNpcRoute(trader,1/120);if(!prior&&trader.npcLane)entries.push(trader.npcLane.entry)}`);
 assert.equal(run('entries.join()'),run('[a.id,c.id].join()'));assert.ok(run('trader.routeWait')>0);assert.ok(run('dist(trader.pos,port.pos)')<200);
});

test('starter system instantiates all eight authored lane connections with reciprocal mates',()=>{
 const run=game();assert.equal(run(`new Set(world.filter(e=>e.kind==='lane').map(e=>e.laneRoute)).size`),8);assert.equal(run(`world.filter(e=>e.kind==='lane').every(e=>(e.throughRelay?e.gridRings.includes(e.id):getE(e.mate)?.mate===e.id)&&dist(e.pos,getE(e.mate).pos)>100)`),true);
});
test('authored lane corridors clear solid ports and the surrounding asteroid field',()=>{
 const run=game();assert.equal(run(`world.filter(e=>e.kind==='lane').every(entry=>{const exit=getE(entry.mate),axis=V.unit(V.sub(exit.pos,entry.pos)),length=dist(entry.pos,exit.pos);return world.filter(e=>['station','planet','rock'].includes(e.kind)).every(body=>{const hit=raySphere(entry.pos,axis,body.pos,body.r+50);return hit===null||hit>=length})})`),true);
});
test('authored lane network and clearances reproduce across fresh system spawns',()=>{
 const run=game();run(`let signature=()=>JSON.stringify(world.filter(e=>e.kind==='lane').map(e=>[e.name,e.pos,e.laneRoute]));let first=signature();spawnLocal()`);assert.equal(run('signature()'),run('first'));
});
test('starter-system network provides a multi-pair route from the capital to the California gate',()=>{
 const run=game();run(`let capital=world.find(e=>e.name==='Manhattan'),gate=world.find(e=>e.kind==='gate'&&e.destination==='California');let plan=npcLanePlan({pos:capital.pos,routeLaneUsed:[]},gate)`);assert.ok(run('plan.entries.length')>=2);assert.ok(run('plan.cost')<run('dist(capital.pos,gate.pos)'));
});


const localCourseFixture=multiLaneFixture+`port.pos=[0,0,11000];world=world.filter(e=>e!==trader);flight.pos=[0,0,0];flight.vel=[0,0,0];flight.yaw=flight.pitch=flight.roll=0;flight.throttle=0;spawnClock=1e9;`;
test('player best path traverses multiple lanes then stops near the final destination',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);let course=flight.localCourse;for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.equal(run('flight.auto'),null);assert.ok(run('course.used.length')>=4);assert.ok(run('dist(flight.pos,berthFrame(port).exit)')<25);assert.equal(run('p.port'),null);
});
test('manual cancellation and disruption clear a local best path without moving the player',()=>{
 for(const disrupt of [true,false]){const run=game();run(localCourseFixture+`plotLocalCourse(port);updateFlight(.1);let before=flight.pos.slice();`);run(disrupt?'damageLane(a,999);updateFlight(.01)':'manualFlight()');assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.ok(run('dist(before,flight.pos)')<1e-9);}
});
test('local best path replans if its next lane breaks before coupling',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let first=flight.localCourse.nextLane;damageLane(getE(first),999);updateFlight(.01)`);assert.notEqual(run('flight.localCourse.nextLane'),run('first'));assert.equal(run('flight.localCourse.destination'),run('port.id'));
});
test('choosing a different manual maneuver replaces a plotted local course',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);maneuver('goto',port)`);assert.equal(run('flight.localCourse'),null);assert.equal(run('flight.auto'),run('port.id'));
});


test('player waypoints persist per system and restore with stable coordinates',()=>{
 const run=game();run(`let mark=createWaypoint([123,45,-678]),name=mark.name;spawnLocal();let restored=world.find(e=>e.kind==='waypoint')`);assert.equal(run('restored.name'),run('name'));assert.equal(run('restored.pos.join()'),'123,45,-678');assert.equal(run('sensorVisible(restored)'),true);
 run(`p.system='Colorado';spawnLocal()`);assert.equal(run(`world.some(e=>e.kind==='waypoint')`),false);run(`p.system='New York';spawnLocal()`);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),1);
});
test('map waypoint coordinates invert pan and zoom and preserve flight altitude',()=>{
 const run=game();run(`chart.zoom=2;chart.offset=[80,-30];flight.pos[1]=77;let point=chartWaypointPosition(580,270,1000,600)`);assert.equal(run('point.join()'),'0,77,0');run('point=chartWaypointPosition(580+522,270-522,1000,600)');assert.equal(run('point.join()'),'3700,77,3700');
});
test('waypoint limits and invalid save records cannot create nonfinite contacts',()=>{
 const run=game();assert.equal(run('createWaypoint([NaN,0,0])'),null);assert.equal(run('createWaypoint([1e100,0,0])'),null);run('for(let i=0;i<8;i++)createWaypoint([i*100,0,0])');assert.equal(run('createWaypoint([900,0,0])'),null);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),8);
 run(`p.waypoints[p.system]=[{key:10,pos:[0,0,Infinity]},{key:11,pos:[5,6,7]}];spawnLocal()`);assert.equal(run(`world.filter(e=>e.kind==='waypoint').length`),1);assert.equal(run(`world.find(e=>e.kind==='waypoint').pos.join()`),'5,6,7');
});
test('removing a waypoint cancels its active course and removes its saved marker',()=>{
 const run=game();run(`let mark=createWaypoint([0,0,8000]);plotLocalCourse(mark);removeWaypoint(mark.id)`);assert.equal(run('flight.localCourse'),null);assert.equal(run('getE(mark.id)'),undefined);assert.equal(run('waypointRecords().length'),0);
});

test('player waypoints remain charted beyond sensors and accept safe keys after malformed saves',()=>{
 const run=game();run(`p.waypoints={[p.system]:[{key:Number.MAX_SAFE_INTEGER,pos:[0,0,0]}]};let distantMark=createWaypoint([49000,0,49000])`);
 assert.equal(run('Number.isSafeInteger(distantMark.waypointKey)'),true);assert.equal(run('chartContactVisible(distantMark)'),true);assert.equal(run('plotLocalCourse(distantMark)'),true);
});

test('a plotted player waypoint completes a multi-lane journey without docking',()=>{
 const run=game();run(localCourseFixture+`let mark=createWaypoint([0,0,11400]);plotLocalCourse(mark);let course=flight.localCourse;for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.equal(run('transit'),null);assert.ok(run('course.used.length')>=4);assert.ok(run('dist(flight.pos,mark.pos)')<85);assert.equal(run('p.port'),null);assert.equal(run('waypointRecords().length'),1);
});

test('uncoupled traffic keeps navigating while the player travels in a lane',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane'),trader=world.find(e=>e.kind==='traffic');trader.pos=[900,600,900];trader.vel=[0,0,30];let before=trader.pos.slice();transitStart(lane);for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('transit'));assert.ok(run('dist(before,trader.pos)')>1);assert.ok(run('trader.routeDestination'));
});
test('projectiles and physical countermeasures expire during player transit',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');transitStart(lane);launchBolt([20000,20000,20000],[0,0,100],{ttl:.2});let shot=bolts[0],lure=deployCountermeasure(null);lure.life=.2;for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('transit'));assert.ok(run('shot.age>=shot.ttl'));assert.equal(run('world.includes(lure)'),false);assert.equal(run('bolts.includes(shot)'),false);
});
test('lane-targeted projectile interrupts player coupling during the same simulation step',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();transitStart(lane);let bracket=laneBrackets(lane)[0],axis=V.basis(lane.yaw,lane.pitch)[2];launchBolt(V.sub(bracket,V.mul(axis,5)),V.mul(axis,1000),{who:'enemy',victim:lane.id,damage:200,ttl:2});updateFlight(.01)`);
 assert.equal(run('laneOffline(lane)'),true);assert.equal(run('transit'),null);assert.equal(run('flight.cruise'),false);
});
test('shield recovery and weapon cooldowns continue during lane coupling',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');p.shield=maxShield()/2;let before=p.shield;flight.missileCD=2;flight.fireCD=2;flight.energy=50;transitStart(lane);for(let i=0;i<60;i++)updateFlight(1/120)`);
 assert.ok(run('p.shield')>run('before'));assert.ok(run('flight.missileCD')<1.6);assert.ok(run('flight.fireCD')<1.6);assert.ok(run('flight.energy')>50);
});

test('player lane coupling preserves position velocity and bank at time zero',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=V.add(lane.pos,[12,8,-20]);flight.vel=[14,-3,75];flight.yaw=.6;flight.pitch=.2;flight.roll=.4;let before=flight.pos.slice();transitStart(lane);updateTransit(0)`);
 assert.ok(run('dist(before,flight.pos)')<1e-9);assert.ok(run('dist(flight.vel,[14,-3,75])')<1e-9);assert.equal(run('flight.roll'),.4);assert.equal(run('flight.yaw'),.6);
});
test('lane pose velocity matches measured displacement and releases continuously at sixty',()=>{
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();flight.vel=[10,0,70];transitStart(lane);let path=transit;let errors=[.1,.5,.9].map(q=>{const age=path.duration*q,epsilon=1e-5;return dist(playerLanePose(path,age).vel,V.mul(V.sub(playerLanePose(path,age+epsilon).pos,playerLanePose(path,age-epsilon).pos),1/(2*epsilon))) });updateTransit(path.duration-1e-6);let nearEnd=flight.vel.slice();updateTransit(1e-6)`);
 assert.ok(run('Math.max(...errors)')<1e-5);assert.equal(run('transit'),null);assert.ok(run('dist(nearEnd,flight.vel)')<.01);assert.ok(Math.abs(run('flight.speed')-60)<1e-8);assert.ok(run('dist(flight.pos,path.end)')<1e-9);
});
test('lane motion is frame-rate independent and longer corridors take longer',()=>{
 const positions=[];for(const hz of [30,60,144]){const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();flight.vel=[0,0,60];transitStart(lane);for(let i=0;i<${hz};i++)updateTransit(1/${hz})`);positions.push(JSON.parse(run('JSON.stringify(flight.pos)')));}
 for(const pos of positions)assert.ok(Math.hypot(...pos.map((v,i)=>v-positions[0][i]))<1e-8);
 const run=game();run(`let lane=world.find(e=>e.kind==='lane');flight.pos=lane.pos.slice();transitStart(lane);let shortDuration=transit.duration;transit=null;getE(lane.mate).pos=V.add(lane.pos,V.mul(V.sub(getE(lane.mate).pos,lane.pos),2));transitStart(lane)`);assert.ok(run('transit.duration')>run('shortDuration'));
});


test('deep-space drift crosses all six faces of the former boundary like the same drift at the origin',()=>{
 const run=game();
 run(`world=[];spawnClock=1e9;flight.yaw=0;flight.engineKill=true;
  function driftFrom(axis,sign,start){
   flight.pos=[0,0,0];flight.vel=[0,0,0];
   flight.pos[axis]=sign*start;flight.vel[axis]=sign*100;updateFlight(.1);
   return [sign*flight.pos[axis]-start,sign*flight.vel[axis],flight.yaw];
  }`);
 for(const axis of [0,1,2])for(const sign of [-1,1]){
  const center=run(`driftFrom(${axis},${sign},0)`),edge=run(`driftFrom(${axis},${sign},15999)`);
  assert.ok(edge[0]>1&&edge[0]<=10);
  assert.ok(Math.abs(edge[0]-center[0])<1e-8);
  assert.equal(edge[1],center[1]);assert.equal(edge[2],0);
 }
});
test('best path reaches a player waypoint beyond the former flight boundary',()=>{
 const run=game();run(`world=[];spawnClock=1e9;flight.pos=[0,0,15000];flight.vel=[0,0,0];flight.yaw=0;flight.throttle=0;let deepMark=createWaypoint([0,0,18000]);plotLocalCourse(deepMark);for(let i=0;i<120*45&&flight.localCourse;i++)updateFlight(1/120)`);
 assert.equal(run('flight.localCourse'),null);assert.ok(run('dist(flight.pos,deepMark.pos)')<85);assert.ok(run('flight.pos[2]')>17900);
});
test('ship-centered chart inverts to the current location even in deep space',()=>{
 const run=game();run(`flight.pos=[23000,250,-31000];chart.zoom=2.4;chart.offset=chartShipOffset(1000,600);let position=chartWaypointPosition(500,300,1000,600)`);
 assert.ok(run('dist(position,flight.pos)')<1e-8);
});


test('local course guides enumerate lane entries exits and destination in travel order',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let guides=localCourseGuides()`);
 assert.equal(run('guides.map(g=>g.entity.id).join()'),run('[a.id,b.id,c.id,d.id,port.id].join()'));assert.equal(run('guides.map(g=>g.number).join()'),'1,2,3,4,5');
});
test('course guides advance to the exit on coupling and keep numbers after release',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);transitStart(a)`);assert.equal(run('localCourseGuides()[0].entity.id'),run('b.id'));assert.equal(run('localCourseGuides()[0].number'),2);
 run('updateTransit(transit.duration)');assert.equal(run('localCourseGuides()[0].entity.id'),run('c.id'));assert.equal(run('localCourseGuides()[0].number'),3);run('manualFlight()');assert.equal(run('localCourseGuides().length'),0);
});
test('the cockpit marks the exit with the boarded direction and avoids an occupied caption',()=>{
 const run=game();
 run(localCourseFixture+`a.name='North → East';b.name='East → North';plotLocalCourse(port);transitStart(a);
 const guide=localCourseGuides()[0],printed=new Set(),text=[],occupied=[{x:500,y:274,half:100}];
 const drawing={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},
  fillText:(name,x,y)=>text.push({name,x,y})};
 let projected;
 renderer={cam:{eye:flight.pos},project:point=>{projected=point;return {x:.5,y:.5,z:700}}};
 drawCourseGuide(1000,600,drawing,guide,occupied,null,printed);`);
 assert.ok(run("projected===b.pos&&guide.entry===a&&printed.has(b.id)"));
 assert.ok(run("text.length===3&&text[1].name===a.name&&text[1].y<=259&&text[2].name.startsWith('Lane exit')"));
});
test('portrait lane captions clear the live fighter dials without moving the exit diamond',()=>{
 const run=game();
 run(localCourseFixture+`a.name='Meridian jump gate → Copper Junction · 1';plotLocalCourse(port);transitStart(a);
 const guide=localCourseGuides()[0],text=[];
 const drawing={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},stroke(){},
  fillText:(name,x,y)=>text.push({name,x,y})};
 renderer={cam:{eye:flight.pos},project:()=>({x:.5,y:.5,z:700})};
 const fit=cockpitFit(U.ships.find(s=>s.name==='Breakwater'));
 const im={};windshieldMasks.set(im,new Uint16Array(161*91));
 for(const roll of [-.023,0,.023]){
  const frame={im,fit,roll,width:1100,height:848,left:-550,top:-424};
  const clear=windshieldBox(390,844,frame);
  if(clear(195,396,135,9))throw Error('Caption falls across a dial');
  drawCourseGuide(390,844,drawing,guide,[],clear,new Set());
 }`);
 assert.equal(run('text.length'),9);
 for(let i=0;i<9;i+=3){
  assert.ok(run(`text[${i}].y===422&&text[${i+1}].y<375&&text[${i+2}].y<text[${i+1}].y`));
 }
});
test('course guides discard a missing final destination and contain no stale replan nodes',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);damageLane(a,999);updateFlight(.01)`);assert.equal(run('localCourseGuides().some(g=>g.entity.id===a.id||g.entity.id===b.id)'),false);run('port.dead=true');assert.equal(run('localCourseGuides().length'),0);
});


test('late planet artwork fades from fallback to full texture without restarting on reuse',()=>{
 const run=game();run(`let path='art/planet-ice.webp';Art.images.set(path,{complete:false,naturalWidth:0});let absent=Art.opacity(path,1000);Art.images.set(path,{complete:true,naturalWidth:512});let first=Art.opacity(path,1000),middle=Art.opacity(path,1225),last=Art.opacity(path,1450),again=Art.opacity(path,2000)`);
 assert.equal(run('absent'),0);assert.equal(run('first'),0);assert.equal(run('middle'),.5);assert.equal(run('last'),1);assert.equal(run('again'),1);
});
test('entering a system preloads its spherical surfaces and cloud maps for both renderers',()=>{
 const run=game();run("Art.images.clear();p.system='Unknown Gamma';p.port=null;spawnLocal();");
 const cached=run(`world.filter(e=>e.kind==='planet').map(body=>{
  const path=planetSurfacePath(body,p.system),[relief,,cloud]=orbitalMaterials[path];
  return {name:body.name,surface:Art.images.has(path),relief:Art.images.has(relief),cloud,cloudReady:Art.images.has(cloud)};
 })`);
 assert.deepEqual(Array.from(cached,e=>e.name).sort(),['Gammu','Primus','Twin Beacon companion','Twin Beacon primary']);
 for(const body of cached){
  assert.ok(body.surface&&body.relief,body.name+' surface and relief');
  if(['Gammu','Primus'].includes(body.name))assert.ok(body.cloud&&body.cloudReady,body.name+' weather');
  else assert.equal(body.cloud,null,body.name+' photosphere');
 }
 assert.ok(run("!Art.images.has(null)&&!Art.images.has('art/disc-terran.webp')&&Art.images.size<24"));
});


test('returning from the map preserves a plotted course autopilot and camera',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);flight.cam=[1,2,3];let beforeAuto=flight.auto,beforeCourse=flight.localCourse;openPage('map');back()`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.auto'),run('beforeAuto'));assert.equal(run('flight.localCourse===beforeCourse'),true);assert.equal(run('flight.cam.join()'),'1,2,3');
 run('for(let i=0;i<120*180&&flight.localCourse;i++)updateFlight(1/120)');assert.equal(run('flight.localCourse'),null);assert.ok(run('dist(flight.pos,berthFrame(port).exit)')<25);
});
test('nested pause and map preserve formation and release held input on resume',()=>{
 const run=game();run(`let leader=world.find(e=>e.kind==='traffic');maneuver('formation',leader);openPage('pause');openPage('map');back();keys.add('KeyJ');mouse.fire=true;back()`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.auto'),run('leader.id'));assert.equal(run('flight.autoMode'),'formation');assert.equal(run('keys.size'),0);assert.equal(run('mouse.fire'),false);
});
test('returning from menus during lane travel preserves transit and its route',()=>{
 const run=game();run(localCourseFixture+`plotLocalCourse(port);let savedTransit=transit,savedCourse=flight.localCourse;openPage('pause');back()`);
 assert.equal(run('transit===savedTransit'),true);assert.equal(run('flight.localCourse===savedCourse'),true);assert.equal(run('transit.age'),0);
});
test('explicit fresh flight entry clears stale course metadata',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);enterFlight()`);assert.equal(run('flight.auto'),null);assert.equal(run('flight.autoMode'),null);assert.equal(run('flight.localCourse'),null);
});

test('locking a contact from a menu changes focus without canceling the route',()=>{
 const run=game();run(localCourseFixture+`flight.pos=[0,0,-500];plotLocalCourse(port);let savedAuto=flight.auto,savedCourse=flight.localCourse;AudioDeck.unlock=()=>{};openPage('contacts');doAction('lock:'+c.id)`);
 assert.equal(run('mode'),'flight');assert.equal(run('focusId'),run('c.id'));assert.equal(run('flight.auto'),run('savedAuto'));assert.equal(run('flight.localCourse===savedCourse'),true);
});


test('selected tractor collects only the chosen canister with one visible tether',()=>{
 const run=game();run(`world=[];let first=add('salvage','Water',forwardPoint(40),{good:'Water',r:3}),chosen=add('salvage','Food',forwardPoint(60),{good:'Food Rations',r:3});focusId=chosen.id;keyFlight('KeyB',{shiftKey:true})`);
 assert.equal(run('flight.tractorTargets.size'),1);run('updateSalvageTractor(2)');assert.equal(run('chosen.dead'),true);assert.equal(run('!!first.dead'),false);assert.equal(run('p.cargo["Food Rations"]'),1);assert.equal(run('flight.tractorTargets.size'),0);
 run(`keyFlight('KeyB',{shiftKey:false});updateSalvageTractor(2)`);assert.equal(run('first.dead'),true);assert.equal(run('p.cargo.Water'),1);
});
test('selected tractor refuses distant or incompatible targets without changing navigation',()=>{
 const run=game();run(`let originalAuto=world.find(e=>e.kind==='station');maneuver('goto',originalAuto);let cargo=add('salvage','Distant cargo',forwardPoint(1550),{good:'Water',r:3});focusId=cargo.id;collect(true)`);
 assert.equal(run('flight.auto'),run('originalAuto.id'));assert.equal(run('!!cargo.dead||!!cargo.tractor'),false);assert.equal(run('beamShots.length'),0);run('focusId=originalAuto.id;collect(true)');assert.equal(run('mode'),'flight');
});
test('selected tractor preserves excess cargo and rejects collection during transit',()=>{
 const run=game();run(`p.cargo.Water=holdSize()-1;let cargo=add('salvage','Water',flight.pos.slice(),{good:'Water',amount:4,r:3});focusId=cargo.id;collect(true);const batch=flight.tractorTargets.size;updateSalvageTractor(2)`);assert.equal(run('cargo.amount'),3);assert.equal(run('batch'),1);run(`transitStart(world.find(e=>e.kind==='lane'));p.cargo={};collect(true);collect()`);assert.equal(run('cargo.amount'),3);assert.equal(run('flight.tractorTargets.size'),0);
});

test('perishable cargo decays at a flat independent rate rather than a percentage',()=>{
 const run=game();run(`p.cargo={'Luxury Food':20,'Alien Organisms':2,MOX:4,Water:3};updatePerishables(100)`);
 assert.equal(run('p.cargo["Luxury Food"]'),19);assert.equal(run('p.cargo["Alien Organisms"]'),1);assert.equal(run('p.cargo.MOX'),4);assert.equal(run('p.cargo.Water'),3);run('updatePerishables(150)');assert.equal(run('p.cargo.MOX'),3);assert.equal(run('p.cargo["Alien Organisms"]'),0);assert.equal(run('p.cargoAge["Luxury Food"]'),50);
});
test('cargo freshness persists across saves and pauses while docked or in menus',()=>{
 const run=game();run(`p.cargo={'Luxury Food':3};updatePerishables(60);p=JSON.parse(JSON.stringify(p));mode='menu';updatePerishables(100);mode='station';p.port='Manhattan';updatePerishables(100)`);assert.equal(run('p.cargo["Luxury Food"]'),3);assert.equal(run('p.cargoAge["Luxury Food"]'),60);run(`p.port=null;mode='flight';updatePerishables(40)`);assert.equal(run('p.cargo["Luxury Food"]'),2);
});
test('jettison and recovery preserve freshness and loose canisters also decay',()=>{
 const run=game();run(`world=[];p.cargo={'Luxury Food':2};updatePerishables(70);jettison(U.goods.findIndex(g=>g.name==='Luxury Food'));let pod=world[0];updatePerishables(20);focusId=pod.id;collect(true);updateSalvageTractor(2)`);assert.equal(run('p.cargo["Luxury Food"]'),2);assert.equal(run('p.cargoAge["Luxury Food"]'),90);run(`jettison(U.goods.findIndex(g=>g.name==='Luxury Food'));let loose=world[world.length-1];updatePerishables(10)`);assert.equal(run('loose.dead'),true);assert.equal(run('p.cargo["Luxury Food"]'),0);
});
test('perishables continue decaying in a trade lane and never become negative',()=>{
 const run=game();run(`p.cargo={MOX:1};p.cargoAge={MOX:249.99};transitStart(world.find(e=>e.kind==='lane'));updateFlight(.02)`);assert.equal(run('p.cargo.MOX'),0);run('updatePerishables(10000)');assert.equal(run('p.cargo.MOX'),0);
});
test('selling the last perishable resets freshness for a later purchase',()=>{
 const run=game();run(`p.port=sys().base;mode='station';p.cargo={'Luxury Food':2};p.cargoAge={'Luxury Food':75};counter.type='goods';counter.selected.goods=U.goods.findIndex(g=>g.name==='Luxury Food');counter.stock='hold';counter.qty=2;refreshCounter=()=>{};checkout('transact')`);assert.equal(run('p.cargo["Luxury Food"]'),0);assert.equal(run('p.cargoAge["Luxury Food"]'),undefined);
});


const namedSaveFixture=`let disk=new Map();localStorage.getItem=key=>disk.get(key)||null;localStorage.setItem=(key,value)=>disk.set(key,value);localStorage.removeItem=key=>disk.delete(key);save=()=>localStorage.setItem(slotKey(p.slot),JSON.stringify(p));p.port=sys().base;mode='station';mountViewer=()=>{};`;
test('named saves are independent snapshots and loading retains the replaced pilot',()=>{
 const run=game();run(namedSaveFixture+`p.credits=1234;p.cargo={Water:3};createNamedPilotSave('Before refit');let id=namedPilotSaves()[0].id;p.credits=5678;p.cargo.Water=8;loadNamedPilotSave(id)`);
 assert.equal(run('p.credits'),1234);assert.equal(run('p.cargo.Water'),3);assert.equal(run('mode'),'station');assert.equal(run('recoveryPilotSave().pilot.credits'),5678);assert.equal(run('namedPilotSaves().length'),1);
 run(`loadNamedPilotSave('recovery')`);assert.equal(run('p.credits'),5678);assert.equal(run('recoveryPilotSave().pilot.credits'),1234);
});
test('named saves require docking enforce capacity and preserve other records on deletion',()=>{
 const run=game();run(namedSaveFixture+`p.port=null;mode='flight'`);assert.equal(run(`createNamedPilotSave('Unsafe')`),false);run(`p.port=sys().base;mode='station';for(let i=0;i<20;i++)createNamedPilotSave('Save '+i)`);assert.equal(run(`createNamedPilotSave('Overflow')`),false);assert.equal(run('new Set(namedPilotSaves().map(row=>row.id)).size'),20);run('deleteNamedPilotSave(namedPilotSaves()[0].id)');assert.equal(run('namedPilotSaves().length'),19);
});
test('invalid or unreadable named saves cannot replace an active pilot',()=>{
 const run=game();run(namedSaveFixture+`localStorage.setItem(namedSavesKey,JSON.stringify([{id:'bad',name:'bad',pilot:{slot:'free'}}]));let current=p`);assert.equal(run('namedPilotSaves().length'),0);assert.equal(run(`loadNamedPilotSave('bad')`),false);assert.equal(run('p===current'),true);run(`localStorage.setItem=()=>{throw Error('quota')}`);assert.equal(run(`createNamedPilotSave('Quota')`),false);
});
test('failure to store a recovery checkpoint leaves the active slot untouched',()=>{
 const run=game();run(namedSaveFixture+`p.credits=1234;createNamedPilotSave('Old');let id=namedPilotSaves()[0].id;p.credits=5678;save();const write=localStorage.setItem;localStorage.setItem=(key,value)=>{if(key===recoverySaveKey)throw Error('quota');write(key,value)}`);
 assert.equal(run('loadNamedPilotSave(id)'),false);assert.equal(run('readStore(slotKey(p.slot),null).credits'),5678);assert.equal(run('p.credits'),5678);
});


test('merchant docks inside a port then relaunches continuously with a new manifest',()=>{
 const run=game();run(npcPortFixture+`let initial=trader.pos.slice();updateNpcPort(trader,0)`);assert.ok(run('dist(initial,trader.pos)')<1e-9);assert.equal(run('trader.vel[2]'),30);
 run('updateNpcPort(trader,trader.npcPort.duration)');assert.equal(run('trader.docked'),true);assert.equal(run('sensorVisible(trader)'),false);assert.equal(run('getE(trader.id)'),undefined);
 run('updateNpcPort(trader,6)');assert.equal(run('trader.npcPort.phase'),'launch');assert.equal(run('trader.docked'),false);assert.equal(run('trader.routeLeg'),1);assert.equal(run('trader.cargo.Water===7'),false);
 run('updateNpcPort(trader,3)');assert.equal(run('trader.npcPort'),null);assert.ok(Math.abs(run('V.len(trader.vel)')-35)<1e-8);assert.equal(run('trader.routePrevious'),run('port.id'));assert.ok(run('dist(trader.pos,port.pos)')>run('port.r'));
});
test('docked merchants cannot be targeted damaged or attract mines',()=>{
 const run=game();run(npcPortFixture+`updateNpcPort(trader,trader.npcPort.duration);trader.health=100;trader.maxHealth=100;hurt(trader,999)`);assert.equal(run('trader.health'),100);assert.equal(run('mineTargets().includes(trader)'),false);assert.equal(run('isHostile(trader)'),false);
});
test('attacks abort visible NPC approaches while patrols retain exterior holding patterns',()=>{
 const run=game();run(npcPortFixture+`trader.retaliating=true;updateNpcPort(trader,.1)`);assert.equal(run('trader.npcPort'),null);assert.equal(run('trader.docked'),false);run('trader.patrol=true');assert.equal(run('startNpcPortVisit(trader,port)'),false);
});
test('formation releases before the leader begins its independent docking approach',()=>{
 const run=game();run(npcPortFixture+`trader.npcPort=null;flight.auto=trader.id;flight.autoMode='formation';flight.throttle=1;startNpcPortVisit(trader,port)`);assert.equal(run('flight.auto'),null);assert.equal(run('flight.throttle'),0);
});


test('NPC arrival queue admits one approach at a time in request order',()=>{
 const run=game();run(npcPortFixture+`let second=add('traffic','Second',[0,0,160],{r:6,model:0,vel:[0,0,-20]}),third=add('traffic','Third',[160,0,0],{r:6,model:0,vel:[-20,0,0]});startNpcPortVisit(second,port);startNpcPortVisit(third,port);updateNpcPort(second,.2)`);
 assert.equal(run('second.npcPort.phase'),'queue');assert.ok(run('dist(second.pos,port.pos)')>run('port.r'));run('updateNpcPort(trader,trader.npcPort.duration);updateNpcPort(third,.1)');assert.equal(run('third.npcPort.phase'),'queue');run('updateNpcPort(second,.1)');assert.equal(run('second.npcPort.phase'),'approach');
});
test('departing merchants remain hidden until an occupied corridor clears',()=>{
 const run=game();run(npcPortFixture+`updateNpcPort(trader,trader.npcPort.duration);let otherShip=add('traffic','Arrival',[0,0,150],{r:6,model:0,vel:[0,0,0]});startNpcPortVisit(otherShip,port);updateNpcPort(trader,6)`);
 assert.equal(run('trader.npcPort.phase'),'launchqueue');assert.equal(run('trader.docked'),true);run('updateNpcPort(otherShip,otherShip.npcPort.duration);updateNpcPort(trader,.1)');assert.equal(run('trader.npcPort.phase'),'launch');assert.equal(run('trader.docked'),false);
});
test('only the assigned berth moves the pilot sight from the station to the doors and down the lock',()=>{
 const run=game();run(npcPortFixture+`
 flight.pos=[0,0,130];flight.vel=[0,0,0];flight.throttle=0;
 const center=contactFix(port).slice(),frame=berthFrame(port);
 const before=pilotSightFix(port);maneuver('dock',port);
 `);
 assert.ok(run('dist(before,center)===0&&dist(frame.mouth,center)>1'));
 assert.ok(run('dist(pilotSightFix(port),frame.mouth)===0&&dist(pilotSightFix(other),other.pos)===0'));
 run('updateNpcPort(trader,trader.npcPort.duration);updateFlight(.05)');
 assert.ok(run("flight.sequence?.kind==='dock'&&dist(pilotSightFix(port),frame.mouth)<.01"));
 assert.ok(run('flight.pos=frame.mouth;dist(pilotSightFix(port),frame.inside)<dist(frame.mouth,frame.inside)/2'));
 assert.ok(run('flight.pos=frame.inside;dist(pilotSightFix(port),frame.inside)<.01&&dist(contactFix(port),center)===0'));
 assert.ok(run("flight.sequence.kind='launch';dist(pilotSightFix(port),center)===0"));
});
test('player docking waits for civilian clearance then starts automatically',()=>{
 const run=game();run(npcPortFixture+`flight.pos=[0,0,130];flight.vel=[0,0,0];flight.throttle=0;maneuver('dock',port)`);
 assert.equal(run('mode'),'flight');assert.equal(run('flight.dockingWait'),run('port.id'));run(`for(let i=0;i<120*12&&mode==='flight';i++)updateFlight(1/120)`);assert.equal(run('mode'),'approach');assert.equal(run('flight.dockingWait'),null);
});
test('a pilot already cleared to wait can capture the berth after drifting away from its entry fix',()=>{
 const run=game();run(npcPortFixture+`flight.pos=[0,0,130];maneuver('dock',port);
 flight.pos=V.add(navigationPoint(port),[60,0,0]);flight.vel=[30,0,0];flight.speed=30;
 updateFlight(.05);var holding=mode==='flight'&&flight.speed<30&&flight.portRequest.port===port.id;
 updateNpcPort(trader,trader.npcPort.duration);updateFlight(.05);`);
 assert.equal(run('holding'),true);assert.equal(run('flight.sequence?.kind'),'dock');
});
test('destroyed or aborted queue members cannot reserve the corridor indefinitely',()=>{
 const run=game();run(npcPortFixture+`let next=add('traffic','Next',[0,0,150],{r:6,model:0,vel:[0,0,0]});startNpcPortVisit(next,port);trader.dead=true;updateNpcPort(next,.1)`);assert.equal(run('next.npcPort.phase'),'approach');run('next.retaliating=true;updateNpcPort(next,.1)');assert.equal(run('portCorridorBusy(port)'),false);
});


test('drive HUD exposes cruise countdown during autopilot and disruption time',()=>{
 const run=game();run(`flight.auto=world[0].id;flight.autoMode='goto';flight.charge=1.23`);assert.match(run('flightDriveStatus()'),/GO TO.*CRUISE CHARGING 1.2s/);run('p.cruiseDisabled=3.1');assert.match(run('flightDriveStatus()'),/CRUISE OFFLINE 4s/);
});
test('drive HUD distinguishes low thruster reserve from cruise and lane travel',()=>{
 const run=game();run('flight.thruster=8;flight.boost=true');assert.match(run('flightDriveStatus()'),/AFTERBURNER.*LOW THRUST/);run('flight.cruise=true');assert.equal(run('flightDriveStatus()'),'CRUISE');run(`transitStart(world.find(e=>e.kind==='lane'))`);assert.equal(run('flightDriveStatus()'),'TRADE LANE');
});

// An airborne pre-survey pilot completes the original local visit first.

test('the cockpit reports only vessels ahead in the same corridor and times the current transit',()=>{
 const run=game();
 run(npcPortFixture+`
 const queue=(name,hub)=>{const e=add('traffic',name,[0,0,170],{r:6,model:0,vel:[0,0,0]});startNpcPortVisit(e,hub);return e};
 const second=queue('Larch',port),away=queue('Elsewhere traffic',other);
 flight.pos=[0,0,130];flight.throttle=0;maneuver('dock',port);
 const late=queue('Later',port),ticket=flight.portRequest.ticket;`);
 assert.match(run('flightDriveStatus()'),/BERTH · 2 AHEAD/);
 assert.equal(run('pilotHoldCaption().full'),'AUTO DOCK · 2 AHEAD · Merchant docking');
 assert.match(run('pilotBerthQueue().text'),/Merchant docking/);
 assert.ok(run('pilotBerthQueue().hint.startsWith(Math.ceil(trader.npcPort.duration)+" s on this transit")'));
 assert.ok(run("pilotBerthQueue().ahead===2&&pilotBerthQueue().ship==='Merchant'&&pilotBerthQueue().action==='docking'"));
 run('updateNpcPort(trader,trader.npcPort.duration*.5)');
 assert.ok(run('Math.abs(pilotBerthQueue().progress-.5)<.01&&pilotBerthQueue().remaining===Math.ceil(trader.npcPort.duration*.5)'));
 run('updateNpcPort(trader,trader.npcPort.duration*.5);updateNpcPort(second,.05)');
 assert.match(run('flightDriveStatus()'),/BERTH · 1 AHEAD/);
 assert.match(run('pilotBerthQueue().text'),/Larch docking/);
 assert.equal(run('pilotHoldCaption().full'),'AUTO DOCK · 1 AHEAD · Larch docking');
 assert.ok(run("pilotBerthQueue().ahead===1&&pilotBerthQueue().ship==='Larch'&&pilotBerthQueue().progress<.1"));
 run('second.dead=true');
 assert.ok(run('!pilotBerthQueue()&&!portCorridorBusy(port)&&flight.portRequest.ticket===ticket'));
});
