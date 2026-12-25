import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

const order='Incoming missile. Deploy countermeasures.';
// A real raider fires a real missile. AudioDeck only records what it was asked to play.
function raid(){
 const {run,context,updateFlightHud}=game();
 context.refreshHud=updateFlightHud;
 run(`Math.random=seeded('missile call');spawnLocal();enterFlight();radio=null;world=[];bolts=[];p.cm=3;
  const heard=[];AudioDeck.speak=(line,who)=>heard.push('voice '+who+': '+line);AudioDeck.warn=(line,who)=>heard.push('over '+who+': '+line);
  AudioDeck.cue=name=>{if(name==='alert')heard.push('alarm')};
  const raider=add('enemy','Raider',V.add(flight.pos,[0,0,400]),{ai:1,yaw:Math.PI,missileStock:9,fire:0});
  const fireMissile=()=>{const count=bolts.length,random=Math.random;raider.fire=0;raider.weaponBank=null;Math.random=()=>.01;
   try{fireCombatSalvo(raider,flight.pos,null,.05)}finally{Math.random=random}
   return bolts.slice(count).filter(b=>b.track>0&&b.who==='enemy').length};`);
 return run;
}

test('the computer calls a launch at once and its caption leaves with the missile',()=>{
 for(const end of ['bolts=[]','p.cm=3;bolts.at(-1).decoy=1','bolts.at(-1).track=0']){
  const run=raid();
  assert.equal(run('fireMissile()'),1);
  assert.deepEqual([...run('heard')].sort(),['alarm','voice Ship computer: '+order]);
  run('updateRadio(.05)');
  assert.equal(run('radio.time>0&&radio.line'),order);
  // The voice may still be finishing when the missile goes.
  run('AudioDeck.isSpeaking=()=>true;'+end+';updateRadio(.05)');
  assert.equal(run('radio.time'),0,end);
  run('updateRadio(.05)');
  assert.equal(run('radio.time'),0,end);
 }
});

test('the caption stays while a missile is still homing, and a second launch sounds the alarm again',()=>{
 const run=raid();
 run('fireMissile();updateRadio(3);fireMissile();bolts.shift();updateRadio(.05)');
 assert.equal(run('radio.time>0&&radio.line'),order);
 assert.equal(run("heard.filter(h=>h==='alarm').length"),2);
 assert.equal(run("heard.filter(h=>h!=='alarm').length"),1);
});

test('a missile never takes the caption from somebody who is speaking',()=>{
 for(const priority of [0,1,2]){
  const run=raid();
  run(`say('Half of them are down. Stay on it.','Kade',${priority});heard.length=0;fireMissile();updateRadio(.05)`);
  assert.equal(run("radio.speaker+': '+radio.line"),'Kade: Half of them are down. Stay on it.');
  assert.deepEqual([...run('heard')].sort(),['alarm','over Ship computer: '+order]);
  const left=run('radio.time');
  run('bolts=[];updateRadio(.05)');
  assert.ok(run('radio.time')>left-.1,'her line keeps its own time');
 }
});

test('the plate confirms a missile is gone for a moment, whoever holds the radio',()=>{
 const run=raid();
 run(`p.mission=null;say('Half of them are down. Stay on it.','Kade',2);fireMissile();updateRadio(.05)`);
 run('p.cm=0');
 assert.equal(run('homingMissile()!=null'),true);
 run('bolts=[];updateRadio(.05)');
 assert.equal(run('simTime-flight.missileClearAt'),0);
});
