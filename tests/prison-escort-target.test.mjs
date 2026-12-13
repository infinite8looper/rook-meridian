import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function blockade(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'Alaska',port:'Prison Station Mitchell',prisonSurvey:1,iversAboard:true});
 const wing=Object.fromEntries(['strider','tender','kade','ward','selvedge0'].map(role=>[role,{}]));
 p.mission={source:'story',index:10,step:8,system:p.system,rescueRevision:1,prisonWing:wing};
 spawnLocal();flight.pos=berthFrame(laneRoutePort(p.port)).exit;finishLaunch();
 const s=expeditionState(),r=s.prisonEscape;
 r.blockedAt=r.clock;r.heard.push('wakeLights');rescuePhase('blockade');
 const put=(role,d)=>{const e=expeditionShip(role);e.pos=V.add(flight.pos,[0,0,d]);return e};
 const old=put('block0',410),october=put('block1',610),near=put('north1',230),attacker=put('north0',790);
 const acquire=()=>{keyFlight('KeyR',{});return target()};
 const marked=()=>missionMarked(old)&&missionMarked(october);`);
 return run;
}

test('R covers Downriver first and hands off to nearby fighters without changing either blockade marker or the gate course',()=>{
 const run=blockade();
 assert.ok(run('marked()&&obj()===rescueGate()'));
 assert.ok(run('acquire()===attacker'));
 run("hurt(attacker,1e5,1e5,'laser',true)");
 assert.ok(run('attacker.dead&&target()===near&&marked()&&obj()===rescueGate()'));
 run("keyFlight('KeyN',{})");
 assert.ok(run('target()===rescueGate()'));
});

test('the evacuation keeps manual locks and ignores distant and hidden pursuers before returning to normal targeting',()=>{
 const run=blockade();
 run(`r.lostAt=r.clock;expeditionShip('tender').dead=true;rescuePhase('evacuate');`);
 assert.ok(run('acquire()===near'));
 run("focusId=october.id;hurt(near,1e5,1e5,'laser',true)");
 assert.ok(run('target()===october&&marked()'));
 run("attacker.cloak=1;put('north2',2750)");
 assert.ok(run('acquire()===old'));
 run("attacker.cloak=0;rescuePhase('sacrifice')");
 assert.ok(run('acquire()===old'));
});
