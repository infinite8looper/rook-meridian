import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function junction(){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:1,system:'New York',port:null});
  p.mission={source:'story',index:1,step:ClassicStory[1].steps.findIndex(st=>st.kind==='custody'),
   ashbyRevision:9,system:p.system,n:0,prisoner:true};
  startHomebound();homeboundState().laneMarked=true;homeboundState().spoken.push('why');spawnLocal();enterFlight();
  let s=custodyState();flight.pos=escortLaneExit(0).pos.slice();
  s.leg=1;s.wardExit=0;updateFlight(.02);
  const out=()=>escortLaneExit(1);
  const outside=d=>{flight.pos=V.add(out().pos,[0,d,0]);flight.vel=[0,0,0];};
  function engage(){for(let i=0;i<105&&s.phase==='contact';i++)updateFlight(.05)}`);
 return run;
}

for(const complete of [true,false])test('Juniper carries only unfinished custody calls past a retry · '+(complete?'heard':'interrupted'),()=>{
 const run=junction();
 run(`const home=homeboundState();home.checkIn=true;radio=null;
  playHomewardCall(home,'condition');engage();`);
 assert.ok(run("s.phase==='ambush'&&radio.homeward==='condition'"));
 if(complete)run("updateRadio(15);playJuniperChannel(s)");
 else run("say('Medical emergency','Ship computer',3);updateRadio(15)");
 run(`outside(999);updateCustodyEscort(.02);save();startPilot('classic');
  doAction('retryslatedock');s=custodyState();
  for(let i=0;i<4;i++)hurt(custodyShip('pursuer'+i),1e5);
  updateCustodyEscort(.02)`);
 assert.equal(run('s.phase'),'outbound');
 assert.equal(run("s.channel.filter(key=>key==='condition').length"),complete?0:1);
 assert.ok(run("s.channel.includes('warning')"));
});

test('the naval exit endangers Ward only while the retrieval wing is fighting, with a saved retry at Juniper',()=>{
 const run=junction();
 assert.equal(run('s.phase'),'contact');
 run('outside(999);updateFlight(.02)');
 assert.equal(run('mode'),'flight');
 run("flight.pos=V.add(escortLaneExit(0).pos,[0,180,0]);engage();");
 assert.ok(run("s.phase==='ambush'&&s.patrolCount===1&&!!p.mission.juniperCheckpoint"));
 run('outside(1001);updateFlight(.02);save();startPilot("classic");s=custodyState();outside(1000);updateCustodyEscort(.02)');
 assert.equal(run('mode'),'flight');
 run('outside(999);updateFlight(.02)');
 assert.ok(run("page==='slateDiversion'&&p.mission.slateDiverted==='juniper'&&!homeboundWing()"));
 run('startPilot("classic")');
 assert.equal(run('page'),'slateDiversion');
 run('doAction("retryslatedock");s=custodyState()');
 assert.ok(run("mode==='flight'&&s.phase==='ambush'&&dist(flight.pos,escortLaneExit(0).pos)<1000&&p.mission.prisoner&&!!homeboundWing()&&world.filter(e=>e.custodyRole&&!e.custodyAlly&&!e.dead).length===4"));
});

test('the fourth retrieval loss immediately clears the pilot, repairs only Ward’s hull once, and lets an ordered relief launch finish',()=>{
 const run=junction();
 run(`engage();const w=homeboundWing();w.health=.1*w.maxHealth;w.shield=9;
  s.scrambleAt=s.time+.8;
  for(let i=0;i<4;i++)hurt(custodyShip('pursuer'+i),1e5);
  outside(999);updateCustodyEscort(.02);`);
 assert.ok(run("s.patrolCount===1&&s.phase==='outbound'&&obj()===custodyLane(1,0)&&!p.mission.juniperCheckpoint&&mode==='flight'"));
 assert.equal(run('w.health/w.maxHealth'),.85);
 assert.equal(run('w.shield'),9);
 run('save();startPilot("classic");s=custodyState();updateCustodyEscort(.79)');
 assert.ok(run("s.patrolCount===5&&world.filter(e=>e.vesselClass==='Juniper patrol'&&e.routeDestination===custodyFort().id).length===4"));
 assert.equal(run('homeboundWing().health/homeboundWing().maxHealth'),.85);
});

test('an older in-flight fight restores at the junction with prior losses, damaged survivors and prisoner custody',()=>{
 const run=junction();
 run(`engage();hurt(custodyShip('pursuer3'),1e5);custodyShip('pursuer1').health=23;
  outside(1050);delete p.mission.juniperCheckpoint;save();startPilot('classic');s=custodyState();
  outside(990);updateFlight(.02);startPilot('classic');doAction('retryslatedock');`);
 assert.ok(run("mode==='flight'&&!transit&&p.mission.prisoner&&!custodyShip('pursuer3')&&custodyShip('pursuer1').health===23"));
 assert.ok(run('dist(flight.pos,escortLaneExit(0).pos)<1000&&dist(flight.pos,custodyShip("pursuer1").pos)<5000'));
});

test('the junction recorder uses the live ship position when the pilot still has an earlier berth on file',()=>{
 const run=junction();
 run("p.port='Manhattan';engage();");
 assert.ok(run("s.phase==='ambush'&&p.mission.juniperCheckpoint.port===null&&dist(p.mission.juniperCheckpoint.loc.pos,flight.pos)<1"));
});
