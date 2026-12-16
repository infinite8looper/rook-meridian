import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function intercept(){
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2};
 spawnLocal();enterFlight();const gate=laneRoutePort('gate:New York');
 flight.pos=V.add(gate.pos,[199,0,0]);const s=outlawState(),u=s.ice;
 updateOutlaw(.1);updateOutlaw(3.01);const pilot=outlawShip('kade'),mair=outlawShip('cutter0');
 const readPose=e=>[e.pos.slice(),e.vel.slice(),e.yaw,e.pitch,e.roll||0];`);
 return run;
}

test('the warrant pairs approach Rook, then follow four separate rotated seats after the lead hails',()=>{
 const run=intercept();
 run(`flight.pos=[0,0,0];flight.yaw=.62;flight.pitch=-.13;flight.roll=-.21;flight.direction=V.basis(flight.yaw,flight.pitch,flight.roll);
 pilot.pos=[7000,200,300];pilot.yaw=-.45;pilot.pitch=.29;pilot.roll=.32;
 u.sent=true;const lead=outlawShip('wing0'),second=outlawShip('wing2');
 second.pos=[0,0,2050];flyIceInterception(second,s,1);const soughtPlayer=second.pos[2]<2050&&second.pos[0]===0;
 lead.pos=[2000,0,0];updateOutlaw(.01);const waiting=!u.hail;lead.pos[0]-=.05;updateOutlaw(.01);
 const actual=[],expected=[[75,15,1000],[-75,0,1000],[75,0,-500],[-75,15,-500]];
 for(let i=0;i<4;i++){
  const host=i%2?pilot:flight,captain=outlawShip('wing'+(2*i)),mate=outlawShip('wing'+(2*i+1));
  const point=mountToWorld(expected[i],host.pos,i%2?V.basis(pilot.yaw,pilot.pitch,pilot.roll):flight.direction,1);
  captain.pos=V.add(point,[1,0,0]);flyIceInterception(captain,s,.1);
  const slot=mountToWorld([45,0,-14],captain.pos,V.basis(captain.yaw,captain.pitch,captain.roll),1);
  mate.pos=V.add(slot,[1,0,0]);flyIceInterception(mate,s,.1);
  actual.push(dist(captain.pos,point),dist(mate.pos,slot));
 }`);
 assert.ok(run('soughtPlayer&&waiting&&u.hail'));
 assert.ok(run('actual.every(error=>error<1e-8)'));
});

test('both cutter captains complete their cruise-to-Rook order near two kilometres and retain the completed order across Continue',()=>{
 const run=intercept();run(`u.sent=u.hail=true;flight.pos=[0,0,0];
 const second=outlawShip('cutter2');mair.pos=[0,0,6000];second.pos=[6000,0,0];
 for(let i=0;i<130;i++){flyIceInterception(mair,s,.1);flyIceInterception(second,s,.1)}
 const finished=[mair,second].map(e=>dist(e.pos,flight.pos)),where=mair.pos.slice();
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 save();startPilot('classic');const current=outlawState(),restored=outlawShip('cutter0');
 flight.pos=[8000,0,0];flyIceInterception(restored,current,.1);`);
 assert.ok(run('finished.every(d=>d<2000&&d>=1958)'));
 assert.ok(run('dist(restored.pos,where)===0&&V.len(restored.vel)===0&&current.ice.arrivals[4]&&current.ice.arrivals[5]'));
});

test('the range call and five-second EtherComm fire independently, and each side goes hostile on its own completed line',()=>{
 const run=intercept();run(`u.hail=u.sent=true;u.heard.push('answerWrit');flight.pos=[0,0,0];pilot.pos=[0,100,0];
 mair.pos=[4000,0,0];updateOutlaw(.1);const edge=!u.aidContact;
 mair.pos[0]-=.01;updateOutlaw(.1);const nearby=u.aidContact&&u.calls.includes('shelter')&&!u.calls.includes('driveOrder');
 s.age=u.battleAt+5;updateOutlaw(.001);const independent=u.calls.includes('driveOrder')&&!u.heard.includes('shelter');
 const guard=outlawShip('wing3');mair.pos=V.add(guard.pos,[0,0,1]);u.heard.push('join');updateOutlaw(.01);
 const split=iceOpponent(guard,s)===pilot&&iceOpponent(mair,s)?.outlawFoe;
 u.heard.push('receipt');const mutual=iceOpponent(guard,s)===mair;
 `);
 assert.ok(run('edge&&nearby&&independent&&split&&mutual'));
});

test('a victory before cutter contact immediately releases the second pair and delays the two leaders for seven seconds',()=>{
 const run=intercept();run(`u.sent=u.hail=u.battle=s.engaged=true;u.battleAt=s.age;
 const two=outlawShip('cutter2');flight.pos=pilot.pos.slice();
 for(const e of [mair,pilot,two])e.vel=[0,0,0];
 const positions=[mair,pilot,two].map(e=>e.pos.slice());
 for(const e of outlawGroup().filter(e=>e.outlawFoe))hurt(e,1e6,1e6,'laser',false);
 const immediate=u.departure&&u.homeAge===0&&u.calls.includes('invite')&&!u.aidContact;
 for(let i=0;i<69;i++){updateOutlaw(.1);for(const e of [mair,pilot,two])moveOutlaw(e,.1)}
 const delays=dist(mair.pos,positions[0])===0&&dist(pilot.pos,positions[1])===0&&dist(two.pos,positions[2])>10;
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 save();startPilot('classic');const restored=outlawState(),age=restored.ice.homeAge;
 const next=outlawShip('kade'),before=next.pos.slice();updateOutlaw(.2);moveOutlaw(next,.2);
 const dispatched=dist(before,next.pos)>0;
 `);
 assert.ok(run('immediate&&delays&&dispatched&&Math.abs(age-6.9)<1e-8'));
});

test('an incoming cutter casualty and the pending exchange survive the early victory and the transfer to the berth',()=>{
 const run=intercept();
 run(`u.sent=u.hail=u.battle=s.engaged=true;u.battleAt=s.age;
 u.heard.push('answerWrit','shelter');u.aidContact=true;u.calls.length=0;
 for(const e of outlawGroup().filter(e=>e.outlawFoe))hurt(e,1e6,1e6,'laser',false);
 u.firstShot=u.joined=true;hurt(outlawShip('cutter1'),1e6,1e6,'laser',false);
 u.heard.push('invite');updateOutlaw(.05);
 const transferred=p.mission.step===5&&p.lanternMissing.includes('cutter1')&&!world.some(e=>e.lanternGuide==='cutter1');
 u.heard.push('decline');updateLanternClearance(.05);
 const followup=u.calls.includes('join');
 delete u.departureAt;u.calls.length=0;u.heard.push('mineClear');
 updateLanternClearance(.05);const oldBerth=u.berthOpen&&!u.calls.includes('join');
 `);
 assert.ok(run('transferred'));
 assert.ok(run('followup&&oldBerth'));
});

test('the surveyed warrant leader and cutters retain their source hull floors until the physical hail and Lantern reply',()=>{
 const run=intercept();run(`
 const impact=(e,player=false)=>hurt(e,1e5,1e5,'laser',player);
 const lead=outlawShip('wing0');u.sent=true;impact(lead);
 const warrantBefore=lead.health;flight.pos=V.add(lead.pos,[1999,0,0]);updateOutlaw(.01);impact(lead);
 const warrantAfter=lead.dead;
 u.joined=u.battle=true;
 const crew=outlawGroup().filter(e=>e.outlawRole.startsWith('cutter'));
 for(const e of crew)impact(e);const first=crew.map(e=>e.health);
 crew[1].health=7;impact(crew[1],true);const below=crew[1].health;
 for(const e of outlawGroup().filter(e=>e.outlawFoe))impact(e);
 u.heard.push('invite');updateOutlaw(.05);
 const guides=world.filter(e=>e.lanternGuide),mate=guides.find(e=>e.lanternGuide==='cutter1');
 u.pilotBerthOpen=true; // Pilot clearance and the completed control transmission are independent.
 for(const e of guides)impact(e);const approaching=guides.map(e=>[e.lanternGuide,e.maxHealth,e.health,e.dead||false]);
 u.heard.push('mineClear');updateLanternClearance(.05);impact(mate);
 const released=u.berthOpen&&mate.dead&&p.lanternMissing.includes('cutter1');`);
 assert.equal(run('warrantBefore'),run('lead.maxHealth*.01'));assert.ok(run('warrantAfter'));
 assert.deepEqual([...run('first')],[27,27,27,27]);assert.equal(run('below'),7);
 assert.deepEqual(JSON.parse(run('JSON.stringify(approaching)')),[['cutter0',270,27,false],['kade',630,63,false],['cutter1',270,7,false],['cutter2',270,27,false],['cutter3',270,27,false]]);
 assert.ok(run('released'));
});

test('a recorded missing cutter stays missing after Continue and an early pilot attack still opens the casualty branch',()=>{
 const run=intercept();run(`
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 u.sent=true;hurt(outlawShip('wing0'),1e5,1e5,'laser',true);const challenged=u.firstShot&&u.battle&&!outlawShip('wing0');
 u.joined=true;hurt(outlawShip('cutter2'),1e5,1e5,'laser',false);save();startPilot('classic');
 const active=outlawState(),early=active.ice.firstShot&&!outlawShip('cutter2')&&active.lost.includes('cutter2');
 delete active.ice.firstShot;save();startPilot('classic');const previous=outlawState();
 const retainedMissing=!outlawShip('cutter2')&&previous.lost.includes('cutter2');
 const other=outlawShip('cutter1');hurt(other,1e5,1e5,'laser',false);`);
 assert.ok(run('challenged&&early&&retainedMissing&&other.health===other.maxHealth*.1&&!other.dead'));
});

function reachLantern(){
 const run=intercept();run(`u.muster=u.hail=u.sent=u.battle=s.engaged=true;
 for(const e of outlawGroup().filter(e=>e.outlawFoe))hurt(e,1e5,1e5,'laser',false);
 u.heard.push('invite');updateOutlaw(.05);u.homeAge=15;u.calls.length=0;radio=null;
 const port=laneRoutePort('Mactan Base'),frame=berthFrame(port),guide=id=>world.find(e=>e.lanternGuide===id);
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);`);
 return run;
}

test('the mine calls Rook strictly inside 2 km and releases pending F3 strictly inside Kade’s independent 3 km boundary',()=>{
 const run=reachLantern();run(`guide('kade').pos=V.add(port.pos,[3000,0,0]);flight.pos=V.add(port.pos,[2000,0,0]);
 updateLanternClearance(.05);const edge=u.signalAt==null&&!u.pilotBerthOpen;
 flight.pos[0]-=.01;updateLanternClearance(.05);const called=u.signalAt!=null&&!u.pilotBerthOpen;
 flight.pos=frame.exit.slice();focusId=port.id;keyFlight('F3',{});const held=!!u.waiting&&!flight.sequence;
 save();startPilot('classic');const ice=p.mission.outlaw.ice;const resumed=ice.waiting&&ice.pilotBerthOpen===false;
 guide('kade').pos=V.add(port.pos,[2999.99,0,0]);updateLanternClearance(.05);
 const released=ice.pilotBerthOpen&&!ice.waiting&&mode==='approach'&&!ice.berthOpen&&flight.sequence.port.name===port.name;
 const ageBefore=ice.homeAge;approachFrame(.05);const singleTick=Math.abs(ice.homeAge-ageBefore-.05)<1e-8;
 const poseAt=flight.pos.slice(),timeAt=flight.sequence.t;save();startPilot('classic');
 const physicalResume=mode==='approach'&&flight.sequence?.port.name===port.name&&flight.sequence.t===timeAt&&dist(flight.pos,poseAt)===0;`);
 assert.ok(run('edge&&called&&held&&resumed&&released&&singleTick&&physicalResume'));
});

test('Rook can dock before the lookout calls, with wingmen boarding on its reply and Kade receiving a separate saved 30-second wait',()=>{
 const run=reachLantern();run(`flight.pos=V.add(port.pos,[3500,0,0]);guide('kade').pos=V.add(port.pos,[2999.9,0,0]);
 updateLanternClearance(.05);const clearAndQuiet=u.pilotBerthOpen&&u.signalAt==null&&!u.berthOpen;
 guide('kade').pos=V.add(port.pos,[3500,0,0]);flight.pos=frame.exit.slice();updateLanternClearance(.05);focusId=port.id;keyFlight('F3',{});
 const immediate=mode==='approach'&&!u.waiting&&!u.berthOpen;
 u.heard.push('mineClear');approachFrame(.01);const time=u.kadeDockOrderAt,wingman=guide('cutter3');
 guide('kade').pos=frame.exit.slice();guide('kade').vel=[0,0,0];wingman.pos=frame.exit.slice();wingman.vel=[0,0,0];
 guideSurveyedLantern(wingman,port,.01);const clearMouth=!wingman.npcPort;
 flight.pos=V.add(frame.exit,[0,800,0]);wingman.pos=frame.exit.slice();guideSurveyedLantern(wingman,port,.01);const ready=!!wingman.npcPort;
 u.homeAge=time+29.9;guideSurveyedLantern(guide('kade'),port,.01);const held=!guide('kade').npcPort;
 save();startPilot('classic');const ice=p.mission.outlaw.ice,kadeGuide=guide('kade');
 const savedClock=ice.kadeDockOrderAt===time&&Math.abs(ice.homeAge-time-29.9)<1e-8;
 ice.homeAge=time+30.01;guideSurveyedLantern(kadeGuide,laneRoutePort('Mactan Base'),.01);const admitted=!!kadeGuide.npcPort;`);
 for(const name of ['clearAndQuiet','immediate','clearMouth','ready','held','savedClock','admitted'])assert.ok(run(name),name);
});

test('an older held F3 with Kade’s approach already seen retains the clearance if Kade is now outside the boundary',()=>{
 const run=reachLantern();run(`const kadeGuide=guide('kade');kadeGuide.pos=V.add(port.pos,[3400,0,0]);
 flight.pos=frame.exit.slice();focusId=port.id;keyFlight('F3',{});
 u.signalAt=u.homeAge;delete u.pilotBerthOpen;u.calls.push('mineLight','mineClear');
 save();startPilot('classic');const ice=p.mission.outlaw.ice;
 const historical=ice.waiting&&ice.pilotBerthOpen==null&&!ice.berthOpen;
 updateLanternClearance(.05);const restored=ice.pilotBerthOpen&&!ice.waiting&&mode==='approach'&&!ice.heard.includes('mineClear');`);
 assert.ok(run('historical&&restored'));
});


test('the eighth warrant loss repairs only Kade. A later Continue or repeated departure observation preserves subsequent damage',()=>{
 const run=intercept();run(`u.sent=u.hail=u.battle=s.engaged=true;
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 pilot.health=.19*pilot.maxHealth;pilot.shield=2;mair.health=177;mair.shield=5;
 const wing=outlawGroup().filter(e=>e.outlawFoe);
 for(const e of wing.slice(1))hurt(e,1e5,1e5,'laser',false);
 const beforeFinal=!u.departure&&pilot.health===.19*pilot.maxHealth;hurt(wing[0],1e5,1e5,'laser',false);
 const patched=u.departure&&Math.abs(pilot.health/pilot.maxHealth-.89)<1e-9&&pilot.shield===2&&mair.health===177&&mair.shield===5;
 pilot.health-=15;const after=pilot.health;save();startPilot('classic');beginIceDeparture(outlawState());
 const single=outlawShip('kade').health===after;`);
 assert.ok(run('beforeFinal&&patched&&single'));
});

test('Lantern orders distinguish the queued collar from the timed invitation after Kade lands',()=>{
 const run=reachLantern();
 assert.match(run('assignmentText()'),/Bell.*Lantern Anchor.*Dock/);
 run("flight.pos=frame.exit.slice();guide('kade').pos=V.add(port.pos,[3100,0,0]);holdLanternBerth(port);save();startPilot('classic')");
 assert.match(run('assignmentText()'),/queued.*Kade arrives/);
 run("const ice=p.mission.outlaw.ice;ice.waiting=false;ice.berthOpen=true;ice.kadeDockedAt=0;ice.homeAge=34.01");
 assert.match(run('assignmentText()'),/32 s before Kade departs/);
});
