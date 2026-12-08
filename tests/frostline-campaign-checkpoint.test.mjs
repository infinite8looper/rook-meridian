import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function rendezvousPilot(){
 const {run}=game();
 run(`mountViewer=()=>{};
 p=newPilot('classic');Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1,credits:31607});
 p.cargo.Gold=3;
 p.mission={source:'story',index:10,step:5,system:p.system,ferryOrigin:'Texas',foldCrossed:true,rescueRevision:1};
 spawnLocal();enterFlight();let s=expeditionState(),r=s.vigilArray;
 const row=()=>campaignSave(campaignCheckpoints[1]),backup=()=>campaignSave(campaignCheckpoints[1],true);
 const loadRecord=id=>{doAction('saves');doAction('loadpilot:'+id);s=expeditionState();r=s.vigilArray};
 const reopen=()=>{save();startPilot('classic');s=expeditionState();r=s.vigilArray};
 const tick=()=>{updateRadio(.1);updateFlight(.1)};
 const until=(condition,advance=tick)=>{for(let i=0;i<1500&&!condition();i++)advance();if(!condition())throw Error('Timed out in '+s.phase)};
 // The collector and its six fighters have fallen. The surviving watch is still on its run-in.
 Object.assign(r,{clock:150,deployed:8,watchArrived:10,departed:150});
 s.lost=['dish','screen0','screen1','screen2','screen3','screen4','screen5','selvedge2'];
 rescuePhase('muster');const cruiser=expeditionShip('strider'),kade=expeditionShip('kade');
 flight.pos=V.add(cruiser.pos,[4100,800,0]);flight.throttle=0;flight.speed=0;
 kade.pos=V.add(cruiser.pos,[4400,0,0]);expeditionShip('selvedge0').missileStock=1;
 const cross=()=>{flight.pos=V.add(cruiser.pos,[-4100,800,0]);kade.pos=V.add(cruiser.pos,[2499,0,0]);kade.vel=[0,0,0];tick()};
 const near=(a,b)=>dist(a,b)<.001;`);
 return run;
}

test('the armed 2500 m Kade crossing files a separate Zone 21 pilot; Continue keeps the actual survivors',()=>{
 const run=rendezvousPilot();
 run(`kade.pos=cruiser.pos.slice();updateFrostlineMuster(s,0);const beforeCall=!row();
 kade.pos=V.add(cruiser.pos,[4400,0,0]);until(()=>r.heard.includes('fence'));
 flight.pos=V.add(cruiser.pos,[800,0,0]);kade.pos=V.add(cruiser.pos,[2500,0,0]);updateFrostlineMuster(s,0);
 const edge=!row()&&s.phase==='muster'&&r.alongside;
 flight.pos=V.add(cruiser.pos,[4100,800,0]);cross();const filing=row();
 const initial=flight.pos.slice(),storedKey=campaignCheckpoints[1].key,bytes=localStorage.getItem(storedKey);
 p.credits+=210;reopen();`);
 assert.equal(run("JSON.stringify([beforeCall,edge,filing?.name,s.phase])"),JSON.stringify([true,true,'Mission 11: Route to Zone 21','fence']));
 assert.ok(run("s.phase==='fence'&&near(flight.pos,initial)&&!expeditionShip('selvedge2')&&expeditionShip('selvedge0').missileStock===1"));
 run(`doAction('saves');const listed=ui.innerHTML.includes('loadpilot:campaign-33105');loadRecord('campaign-33105');
 const sourceRoster=()=>expeditionShips().filter(e=>!e.expeditionFoe).length===11&&
  expeditionShips().filter(e=>e.gateOriginal).length===8&&!expeditionShip('dish')&&!expeditionShip('battery0')&&!expeditionShip('screen0');
 const pilotAt=slateSurveyPoint(60436,-384,19823),same=(a,b)=>dist(a,b)<1e-6;
 const axis=V.unit(V.sub(slateSurveyPoint(60436,-384,19822),pilotAt));
 const fleet=surveyFormation([60040,-400,19577],[.8,0,-.6,0]),lambda=surveyFormation([60575,-300,18978],[.7,0,-.7,0]);
 const posed=['strider','tender','cruiserEscort0','cruiserEscort1','cruiserEscort2'].every((key,i)=>
  same(expeditionShip(key).pos,fleet.position([[-100,0,0],[100,0,0],[-55,50,188],[55,50,189],[-110,60,225]][i])))&&
  [[0,0,0],[-45,0,14],[45,0,14],[-90,0,26]].every((seat,i)=>same(expeditionShip('selvedge'+i).pos,lambda.position(seat)));
 const correct=()=>mode==='flight'&&!p.port&&same(flight.pos,pilotAt)&&flight.speed===0&&
  same(V.basis(flight.yaw,flight.pitch,flight.roll)[2],axis)&&
  same(expeditionShip('kade').pos,slateSurveyPoint(60540,-350,21055))&&same(expeditionShip('ward').pos,slateSurveyPoint(60495,-350,21069))&&
  rescueObjective()===rescueGate()&&s.phase==='fence';
 const freshlyLoaded=correct()&&sourceRoster()&&p.credits===31607&&expeditionShip('selvedge0').missileStock>1;
 const replaced=backup().pilot.credits;loadRecord('campaign-33105');
 const repeated=backup().pilot.credits===replaced;
 const beforePos=expeditionShip('selvedge0').pos.slice(),leadPos=expeditionShip('strider').pos.slice();
 until(()=>r.clock>=9.8);const leadMoves=dist(expeditionShip('strider').pos,leadPos)>100&&same(expeditionShip('selvedge0').pos,beforePos);
 reopen();until(()=>r.clock>=16);const delayedMoves=dist(expeditionShip('selvedge0').pos,beforePos)>10&&r.approachOrder;
 p.hull=0;mode='dead';respawn();s=expeditionState();r=s.vigilArray;const retry=correct()&&sourceRoster();
 loadRecord('before-rendezvous');`);
 assert.ok(run('listed&&freshlyLoaded&&posed&&repeated&&replaced===31817'));
 assert.ok(run('leadMoves&&delayedMoves&&retry'));
 assert.ok(run("near(flight.pos,initial)&&!expeditionShip('selvedge2')&&p.credits===31817&&localStorage.getItem(storedKey)===bytes"));
});

test('only a recorded old rendezvous retry becomes a named save, and its deletion stays honored',()=>{
 const run=rendezvousPilot();
 run(`const unrelated=JSON.stringify({id:'unrelated',name:'Untouched'});localStorage.setItem(buffaloSaveKey,unrelated);
 doAction('saves');const empty=!row();mode='flight';r.heard.push('fence');cross();
 const recorded=s.frostlineCheckpoint;localStorage.removeItem(campaignCheckpoints[1].key);
 p.credits+=1000;doAction('saves');const migrated=row();
 doAction('deletepilot:campaign-33105');doAction('saves');`);
 assert.ok(run("empty&&migrated.pilot.credits===31607&&migrated.created===recorded.last&&!row()&&localStorage.getItem(buffaloSaveKey)===unrelated"));
});

test('a cargo ejection before the first flight tick is recoverable, even if a later load fails',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');
 const index=U.goods.findIndex(g=>g.name==='Gold');doAction('cargo');document.getElementById('eject-quantity-'+index).value='1';doAction('jettison:'+index);
 const changed=r.clock===0&&p.cargo.Gold===2&&world.some(e=>e.kind==='salvage'&&e.good==='Gold');
 loadRecord('campaign-33105');const before=localStorage.getItem(campaignCheckpoints[1].backup),put=localStorage.setItem;
 localStorage.setItem=(key,value)=>{if(key===slotKey('classic'))throw Error('quota');put(key,value)};
 const denied=loadNamedPilotSave('before-rendezvous')===false;
 localStorage.setItem=put;const survived=localStorage.getItem(campaignCheckpoints[1].backup)===before;
 loadRecord('before-rendezvous');`);
 assert.ok(run("changed&&denied&&survived&&p.cargo.Gold===2&&r.clock===0"));
});

test('malformed and unrelated retries in an older pilot cannot create a Route to Zone 21 entry',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();const point=s.frostlineCheckpoint,recordKey=campaignCheckpoints[1].key;
 localStorage.removeItem(recordKey);
 const changes=[q=>delete q.mission.expeditionState.ships,q=>delete q.mission.expeditionState.ships.ward,
  q=>q.mission.source='job',q=>q.mission.index=8,q=>q.mission.step=6,q=>q.slot='free',q=>q.system='Texas',
  q=>q.loc.pos.pop(),q=>q.mission.expeditionState.ships.kade.pitch=null];
 const rejected=changes.every(change=>{const q=JSON.parse(JSON.stringify(point));change(q);s.frostlineCheckpoint=q;doAction('saves');return localStorage.getItem(recordKey)===null});`);
 assert.ok(run('rejected'));
});

test('all four Selvedge ships retain their poses through the delayed departure and a mid-hold Continue',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');
 const watchPose=()=>Array.from({length:4},(_,i)=>{
  const ship=expeditionShip('selvedge'+i);
  return [ship.pos.slice(),ship.yaw,ship.pitch,ship.roll,ship.vel.slice()];
 });
 const departure=watchPose();
 until(()=>r.clock>=4.9);reopen();until(()=>r.clock>=9.8);
 const holding=watchPose();until(()=>r.clock>=16);
 const moved=watchPose().every((pose,i)=>dist(pose[0],departure[i][0])>100);`);
 assert.equal(run('JSON.stringify(holding)'),run('JSON.stringify(departure)'));
 assert.ok(run('moved'));
});

test('convoy followers settle on their original side and distance from the lead ship',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');r.clock=12;
 const errors=[];
 for(const [role,captain,seat] of [
  ['tender','strider',[-200,0,0]],['cruiserEscort0','strider',[-45,50,-188]],
  ['cruiserEscort1','strider',[-155,50,-189]],['cruiserEscort2','strider',[10,60,-225]],
  ['selvedge1','selvedge0',[45,0,-14]],['selvedge2','selvedge0',[-45,0,-14]],['selvedge3','selvedge0',[90,0,-26]]
 ]){
  const lead=expeditionShip(captain),ship=expeditionShip(role);
  lead.yaw=.7;lead.pitch=.3;lead.roll=-.2;lead.vel=[0,0,0];
  const goal=mountToWorld(seat,lead.pos,V.basis(lead.yaw,lead.pitch,lead.roll),1);
  ship.pos=V.add(lead.pos,[150,200,300]);ship.vel=[0,0,0];
  for(let i=0;i<200;i++)moveFrostlineConvoy(ship,s,.05);
  errors.push(dist(goal,ship.pos));
 }`);
 assert.ok(run('errors.every(metres=>metres<.1)'),run('JSON.stringify(errors)'));
});

test('each Frostline captain turns on entering its own 500 m approach sphere and retains that order on Continue',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');r.clock=18;
 const turns=[];
 for(const [role,key,fix] of [
  ['strider','cruiserTurn',slateSurveyPoint(63990,150,18110)],
  ['selvedge0','watchTurn',slateSurveyPoint(63990,300,18210)]
 ]){
  const lead=expeditionShip(role);lead.pos=V.add(fix,[501,0,0]);
  moveFrostlineConvoy(lead,s,0);turns.push(!r[key]);
  lead.pos=V.add(fix,[499,0,0]);moveFrostlineConvoy(lead,s,.01);turns.push(r[key]);
 }
 reopen();`);
 assert.ok(run('turns.every(Boolean)&&turns.length===4&&r.cruiserTurn&&r.watchTurn'));
});

test('the Frostline score follows the transmitted warning and attack order across Continue',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');
 let score;AudioDeck.tick=(dt,state)=>{score=state};
 const cue=()=>{tickSoundtrack(.05);return [score.gateChallenge,!!score.combat]};
 flight.pos=V.add(slateSurveyPoint(79750,100,13012),[0,8500,0]);
 until(()=>radio?.flightOrder==='fenceChallenge');const opening=cue();
 until(()=>r.heard.includes('fenceChallenge'));const warning=cue();
 reopen();const resumed=cue();
 until(()=>radio?.flightOrder==='fenceBreak');const underOrders=cue();
 until(()=>r.breakAt!=null);const battle=cue();
 reopen();const returned=cue();`);
 assert.equal(run('JSON.stringify([opening,warning,resumed,underOrders,battle,returned])'),
  JSON.stringify([[false,false],[true,false],[true,false],[true,false],[false,true],[false,true]]));
});

test('the live sentry calls inside 9 km; Kade and Ward form their own gate approach on the attack order',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');
 const sentry=expeditionShip('gateWatch0');sentry.pos=V.add(sentry.pos,[800,0,0]);
 flight.pos=V.add(sentry.pos,[0,9000,0]);updateFrostlineConvoy(s,0);const edge=s.phase;
 flight.pos=V.add(sentry.pos,[0,8999,0]);updateFrostlineConvoy(s,0);
 until(()=>r.breakAt!=null);
 const gate=rescueGate(),guardOrder=()=>{
  moveRescueShip(expeditionShip('kade'),.05);moveRescueShip(expeditionShip('ward'),.05);
 };
 const x=V.unit(V.sub(expeditionShip('kade').pos,gate.pos));reopen();
 for(let i=0;i<1500;i++)guardOrder();
 const k=expeditionShip('kade'),w=expeditionShip('ward'),gap=dist(k.pos,gate.pos);
 const watchSeat=mountToWorld([45,0,-14],k.pos,V.basis(k.yaw,k.pitch,k.roll),1);
 const inFormation=w.slotLeader===k.id&&dist(w.pos,watchSeat)<.1;
 const course=V.dot(x,V.unit(V.sub(k.pos,gate.pos)));
 rescuePhase('codes');for(let i=0;i<30;i++)moveRescueShip(k,.05);
 const codesGap=dist(k.pos,gate.pos);`);
 assert.equal(run('edge'),'fence');
 assert.ok(run('Math.abs(gap-1000)<.1&&inFormation&&course>.999'));
 assert.ok(run('Math.abs(codesGap-900)<.1'));
});

test('the flight orders track the live gate hack, spoken clearance and destination after Continue',()=>{
 const run=rendezvousPilot();
 run(`r.heard.push('fence');cross();loadRecord('campaign-33105');
 flight.pos=V.add(slateSurveyPoint(79750,100,13012),[0,8500,0]);
 // Run the live flight dispatcher at each gate transition. Between them only the
 // mission and its radio need time to elapse for this orders-panel regression.
 const untilOrder=condition=>until(condition,()=>{updateRadio(.1);updateRescueFlight(.1)});
 until(()=>s.phase==='prototypes');untilOrder(()=>r.breakAt!=null);r.inRange=true;
 for(const e of expeditionShips().filter(e=>e.gateOriginal)){s.lost.push(e.expeditionRole);e.dead=true}
 until(()=>s.phase==='codes');const beforeCall=rescueOrders().slice();
 untilOrder(()=>r.heard.includes('codes'));untilOrder(()=>r.clock-r.hackAt>=30);
 const during=rescueOrders().slice(),expected=Math.floor(100*(r.clock-r.hackAt)/50);
 reopen();const resumed=rescueOrders().slice();tick();
 untilOrder(()=>r.clock-r.hackAt>=49.8);const stillLocked=r.unlockedAt==null;
 until(()=>r.unlockedAt!=null);const waiting=rescueOrders().slice();
 untilOrder(()=>s.phase==='open');const cleared=rescueOrders().slice(),pointsToGate=rescueObjective()===rescueGate();`);
 assert.equal(run('beforeCall[1]'),'Listen to Ward and Kade.');
 assert.equal(run('during[0]'),'Defend Strider’s ships.');
 assert.ok(run('expected>=60&&expected<100&&during[1].endsWith(expected+"%")'));
 assert.equal(run('resumed[1]'),run('during[1]'));
 assert.ok(run('stillLocked&&r.unlockedAt-r.hackAt>=50&&r.unlockedAt-r.hackAt<50.11'));
 assert.match(run('waiting[1]'),/wait for Kade/);
 assert.ok(run('cleared[0]==="Take the Frostline gate."&&pointsToGate'));
});
