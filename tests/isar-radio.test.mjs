import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function incident(){
 const run=game(true);
 run(`p=newPilot('classic');spawnLocal();enterFlight();
 p.mission={source:'story',index:0,step:1,n:0,system:p.system,foundryRevision:5};
 buildStage(false);flight.pos=V.add(isarSite(),[0,0,100]);radio=null;
 const heard=[],clock=seconds=>{for(let i=0;i<Math.round(seconds*20);i++){updateRadio(.05);updateIsarIncident(.05)}};
 AudioDeck.speak=(line,speaker,offset)=>heard.push([speaker,line,offset]);
 const clearWing=()=>{for(const e of world.filter(e=>e.isarFoe&&!e.dead))hurt(e,1e6);clock(.1)};
 const channel=()=>p.mission.isar.channel;`);
 return run;
}

test('a fast interception queues the relief call before the cutters without delaying the search',()=>{
 const run=incident();
 run('clock(46.1);clearWing()');
 assert.equal(run('p.mission.isar.phase'),'search');
 assert.equal(run("channel().calls.join(',')"),'bridge,relief,corridor');
 assert.equal(run("world.filter(e=>e.isarRole==='rescue').length"),2);
 run('clock(29.1)');
 assert.equal(run('p.mission.isar.phase'),'lane');
 assert.equal(run("channel().heard.join(',')"),'arrival0,arrival6,arrival12,arrival18,arrival25,arrival32,arrival38,bridge,relief,corridor,sweep,debris');
 assert.equal(run('radio.flightOrder'),'depot');
 assert.ok(run(`heard.length===13&&heard.every(([speaker,line],i)=>{
  const cue=isarChannelLines[[...channel().heard,...channel().calls][i]];
  return speaker===cue[0]&&line===cue[1]
 })`));
});

test('a recorded call can run past a cue and resume from its playhead without losing the next speaker',()=>{
 const run=incident();
 run(`clock(16);let busy=false;
 const capture=AudioDeck.speak;AudioDeck.speak=(...args)=>{busy=args[0]===isarTrafficCalls[3][2];capture(...args)};
 AudioDeck.isSpeaking=()=>busy;AudioDeck.recordedTime=()=>5.75;
 clock(9.2);save();const saved=JSON.stringify(p);`);
 assert.equal(run('radio.flightOrder'),'arrival18');
 assert.equal(run("channel().calls.join(',')"),'arrival18,arrival25');
 run(`readStore=()=>JSON.parse(saved);startPilot('classic');clock(.1)`);
 assert.equal(run('heard.at(-1)[2]'),5.75);
 assert.equal(run('radio.flightOrder'),'arrival18');
 run('busy=false;clock(.1)');
 assert.equal(run('radio.flightOrder'),'arrival25');
 assert.equal(run('heard.at(-1)[2]'),0);
});

test('losing Ward clears the former relief call and starts a clean combat checkpoint',()=>{
 const run=incident();
 run(`clock(46.1);clearWing();recordIsarLoss(world.find(e=>e.isarKey==='ward'))`);
 assert.equal(run('p.mission.isar.phase'),'combat');
 assert.equal(run('channel()'),undefined);
 assert.equal(run('radio.line'),run('isarControlCalls.restore[1]'));
 run('clock(12.1)');
 assert.equal(run('radio.flightOrder'),'relief');
 assert.equal(run("channel().calls.join(',')"),'relief');
});

test('formation arrival preserves Ward’s identification and the log explains the delay without revealing the attack',()=>{
 const run=incident();
 run(`let busy=true;AudioDeck.isSpeaking=()=>busy;say(step().radio);clock(3)`);
 assert.equal(run('radio.speaker'),'Ward');
 assert.equal(run('p.mission.isar.time'),0);
 assert.match(run('assignmentText()'),/freighters.*right of way/);
 assert.doesNotMatch(run('assignmentText()'),/Vigil|attack/);
 run('busy=false;clock(.1)');
 assert.equal(run('radio.flightOrder'),'arrival0');
 run('clock(46.2)');
 assert.match(run('assignmentText()'),/Vigil.*Attackers left.*5/);
 run('clearWing()');
 assert.match(run('assignmentText()'),/Rescue crews.*29 s/);
 run('clock(29.1)');
 assert.match(run('assignmentText()'),/still searching.*Juniper Reach.*Dock/);
 assert.match(run('p.log[0]'),/No reply.*cutters are staying to search/);
 assert.doesNotMatch(run("p.log.join(' ')"),/no survivors/);
});

test('rounds still leaving as the last raider dies never turn the relief patrol on the pilot',()=>{
 const run=incident();
 run(`clock(100);for(const [i,e] of world.filter(e=>e.isarFoe&&!e.dead).entries())if(i)hurt(e,1e6);
 const foe=world.find(e=>e.isarFoe&&!e.dead),patrol=world.find(e=>e.isarKey==='relief1');
 foe.pos=V.add(flight.pos,[0,0,250]);foe.vel=[0,0,0];flight.direction=V.basis();flight.yaw=flight.pitch=0;focusId=foe.id;
 const shoot=()=>{flight.gunTimers=[];flight.energy=100;bolts=[];firePrimary();return bolts.find(b=>b.who==='player')};
 const last=shoot();hurt(foe,1e6);clock(.05);
 patrol.pos=V.add(flight.pos,[0,0,180]);patrol.vel=[0,0,0];simTime+=.3;
 const late=shoot(),before=patrol.shield;`);
 assert.ok(run("p.mission.isar.phase==='search'&&last.patrolCrossfire&&patrol&&patrol.isarAlly&&!foe.watched"));
 run('applyProjectileImpact(late,{entity:patrol,point:patrol.pos})');
 assert.ok(run('patrol.shield<before&&!patrol.aggressed&&!isHostile(patrol)'));
 // Choosing the patrol, or firing once the pause has passed, is still an attack.
 assert.ok(run('focusId=patrol.id;!shoot().patrolCrossfire'));
 assert.ok(run('focusId=null;!!shoot().patrolCrossfire'));
 assert.ok(run('simTime+=2;!shoot().patrolCrossfire'));
 run('applyProjectileImpact(shoot(),{entity:patrol,point:patrol.pos})');
 assert.ok(run('patrol.aggressed&&isHostile(patrol)'));
});
