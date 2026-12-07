import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function departure(){
 const {run}=game();
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'New York',port:'Buffalo Base',chapter:10,vigilSurvey:1,hearthSurvey:1,cressetSurvey:1});
 p.mission={source:'story',index:10,step:4,n:0,system:p.system,ferryOrigin:'Texas',rescueRevision:1};
 spawnLocal();stationPage('concourse');doAction('launch');finishApproach();
 const state=()=>expeditionState(),book=()=>state().vigilFold,crew=()=>expeditionShips().filter(striderWatchMember);
 const lead=()=>expeditionShip('striderFighter'),relay=()=>world.find(e=>e.cressetRelay);
 const until=fn=>{for(let i=0;i<3300&&!fn();i++)updateFlight(.1);if(!fn())throw Error('Flight timed out: '+JSON.stringify([book()?.clock,crew().length,flight.autoMode,lead()&&dist(lead().pos,relay().pos),lead()&&dist(lead().pos,flight.pos)]))};
 const reopen=()=>{save();startPilot('classic')};until(()=>book().splitAt!=null);`);
 return run;
}

test('Rook can follow the five-ship flight to the visible Ithaca wreck and keep watching on Continue',()=>{
 const run=departure();
 run(`const track=lead();focusId=track.id;keyFlight('F4',{});
 const assembled=crew().length===5&&flight.auto===track.id;
 until(()=>dist(lead().pos,relay().pos)<1800);until(()=>dist(lead().pos,relay().pos)<=1000.001);
 until(()=>dist(flight.pos,lead().pos)<500);
 const at=lead().pos.slice(),relayRange=dist(relay().pos,at);
 const slot=()=>JSON.stringify(crew().map(q=>[q.expeditionRole,q.pos,q.vel,q.health]));
 const before=slot();reopen();const restored=before===slot()&&getE(flight.auto)===lead();
 until(()=>book().clock>180);const watched=crew().length===5&&dist(at,lead().pos)<.001&&book().watchLife===50;
 const hole=rescuePortal();flight.auto=null;focusId=hole.id;flight.pos=V.add(hole.pos,[0,0,68]);keyFlight('F3',{});
 const crossed=transit?.e===hole;until(()=>!transit);`);
 assert.ok(run('assembled&&restored&&watched&&crossed'));
 assert.ok(run('Math.abs(relayRange-1000)<.001'));
 assert.equal(run('expeditionLeg()'),'rescueFence');
});

test('watch lifetime uses a one-second heartbeat, pilot facing and range, and a selected escort protects the whole group across Continue',()=>{
 const run=departure();
 run(`function view(range,angle){flight.pos=V.sub(lead().pos,[Math.sin(angle*Math.PI/180)*range,0,Math.cos(angle*Math.PI/180)*range]);flight.yaw=flight.pitch=flight.roll=0}
 function sample(range,angle,life=25){view(range,angle);book().watchLife=life;updateStriderWatchLife(state(),1);return book().watchLife}
 const limits=[sample(2500,180),sample(2500.1,180),sample(3999.9,34.99),sample(3999.9,35.01),sample(4000,0),sample(4000.1,0)];
 const member=expeditionShip('selvedge2');clearFlightTarget();view(9000,180);
 book().watchLife=15;updateStriderWatchLife(state(),1);
 const atZero=book().watchLife===0&&crew().length===5;
 focusId=member.id;updateStriderWatchLife(state(),1);const retained=book().watchLife===0&&crew().length===5;
 reopen();const focused=target()?.expeditionRole==='selvedge2';clearFlightTarget();
 book().clock=40.25;view(9000,180);updateBadlandsFold(state(),.74);const beforeBeat=crew().length;
 updateBadlandsFold(state(),.02);const afterBeat=crew().length;
 reopen();const kept=crew().length===0&&!!expeditionShip('kade')&&!!expeditionShip('ward')&&state().lost.length===0;`);
 assert.ok(run('atZero&&retained&&focused&&kept'));
 assert.deepEqual(Array.from(run('limits'),x=>Math.round(x*1000)/1000),[50,23.999,50,10,50,10]);
 assert.deepEqual([run('beforeBeat'),run('afterBeat')],[5,0]);
});

test('an older departure already underway can lose the unobserved group while Rook waits at Buffalo',()=>{
 const run=departure();
 run(`until(()=>book().clearedQuay);clearFlightTarget();
 delete book().watchLife;delete book().watchDeparted;reopen();
 const before=crew().length,oldStep=p.mission.step;
 until(()=>book().watchLife<50&&book().watchLife>0);
 const partial=book().watchLife,clock=book().clock;reopen();
 const continued=partial===book().watchLife&&clock===book().clock;
 until(()=>book().watchDeparted);reopen();
 const after=crew().length,unchanged=p.mission.step===oldStep&&expeditionLeg()==='rescueShortcut'&&state().lost.length===0;`);
 assert.ok(run('continued&&unchanged'));
 assert.deepEqual([run('before'),run('after')],[5,0]);
});
