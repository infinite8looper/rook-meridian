import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function sector(){
 const {run}=game();
 run(`arrive('Texas');const gate=laneRoutePort('gate:Bering'),state=p.saffronPatrols={system:'Texas',next:0,wait:{},guildHeartbeat:2.32},
  groups=()=>world.filter(e=>e.saffronPatrol&&!e.dead),pos=where=>{flight.pos=where.slice();flight.vel=[0,0,0];flight.throttle=flight.speed=0};
  pos(V.add(gate.pos,[0,450,0]));Math.random=seeded('Bering district tests')`);
 return run;
}
test('the Bering gate and lane use the original additive volumes; the six Xeno cylinders retrace the Aldrin leg',()=>{
 const run=sector();
 assert.ok(run(`beringLocalZones.length===10&&beringGateZone.radius===3000&&beringLaneZone.density===4&&hudsonLaneEnd(true,'Bering').texasRing===19&&
  regionalPopulationRequests(beringLocalZones,gate.pos).some(q=>q.zone===beringGateZone)&&
  activePatrolSegments().filter(s=>s.key.startsWith('li04/xenos4')).length===6&&
  beringXenos.legs[0][0]===beringXenos.legs.at(-1)[1]&&beringXenos.legs.slice(1).every((leg,i)=>dist(leg[0],beringXenos.legs[i][1])<2100)&&
  dist(beringTradePath.legs[0][0],laneRoutePort('LPI Sugarland').pos)<2000&&dist(beringTradePath.legs[0][1],gate.pos)<1500`));
});
test('the patrol and corporate traffic keep each original job, seat, physical course and hull across Continue',()=>{
 const run=sector();
 run(`const spawn=z=>{pos(z.center);return drawHudsonShips({zone:z,pos:flight.pos,arrival:true},z.encounters[0],state)};
  spawn(beringLocalZones.find(z=>z.role===beringXenos&&z.leg===3));const pilots=groups(),captain=pilots[0];
  spawn(beringLocalZones.find(z=>z.role===beringTradePath));const cargo=groups().filter(e=>e.hudsonOrder);
  const take=()=>JSON.stringify(groups().map(e=>[e.saffronPatrol,e.patrolLeg,e.patrolPlace,e.pilotLevel,e.health,e.pos,e.vel,e.hudsonOrder,e.cargo]));
  const prior=take();save();startPilot('free');const restored=take();`);
 assert.ok(run(`pilots.length>=3&&pilots.length<=4&&pilots.every(e=>e.faction==='Xenos'&&e.pilotLevel===(e.patrolPlace?2:3)&&e.patrolLeg===3&&e.gunLoadout.length===2)&&
  cargo.length&&cargo.every(e=>e.hudsonOrder.port==='LPI Sugarland'&&e.hudsonOrder.gate==='Bering'&&!Object.keys(e.cargo||{}).length)&&prior===restored`));
});
test('Synth haulers alone find a partner across the gate and can carry goods both ways',()=>{
 const run=sector();
 run(`const freighter=hudsonAreaRoute('transport','synth'),produce=new Set(),fromPort=new Set();for(let i=0;i<180;i++){
  produce.add(texasGateManifest(freighter,true,true,false).good);fromPort.add(texasGateManifest(freighter,false,true,false).good)}
  const duty=texasGateManifest(hudsonAreaRoute('transport','alg'),false,true,false);
  const homeward=new Set();for(let i=0;i<90;i++){
   const groupID=state.next;drawHudsonShips({zone:beringGateZone,pos:flight.pos,arrival:true},['transport'],state);
   for(const e of groups().filter(e=>e.patrolGroup===groupID)){if(e.patrolFleet==='synth'&&e.hudsonOrder.end==='Houston'&&!e.patrolPlace){
    homeward.add(e);break}e.dead=true}
   if(homeward.size)break
  }const hauler=[...homeward][0];`);
 assert.ok(run(`!hauler.hudsonOrder.good&&produce.has('Fertilizer')&&!fromPort.has('Fertilizer')&&fromPort.size===5&&produce.size===6&&duty.returnGood&&!duty.good&&
  hauler&&Object.values(hauler.cargo)[0]===799999&&hudsonGateActor(hauler).name===laneRoutePort('Houston').name`));
});
test('the legacy chart and signed battle exclusions stay intact on entry and cold Continue',()=>{
 const run=sector();
 run(`delete p.texasBeringSurvey;save();startPilot('free');const old=activePatrolSegments().length;
  populateHudsonArrival(flight.pos);const kept=!groups().length&&!p.texasBeringSurvey;
  arrive('Bering');arrive('Texas');pos(gate.pos);p.mission={source:'job',texasFieldTraffic:true,system:'Texas',step:0,def:{steps:[{kind:'bounty',leg:0}]},bounty:{sites:[flight.pos.slice()]}};
  populateHudsonArrival(flight.pos);const quiet=!groups().length;p.mission={source:'story'};const restricted=!beringTrafficActive(flight.pos);`);
 assert.ok(run('old===47&&kept&&quiet&&restricted&&p.texasBeringSurvey===1'));
});

test('Bering assault wings leave through the physical Aldrin hole after their last fix',()=>{
 const run=sector();
 run(`const z=beringLocalZones.find(z=>z.role===beringXenos&&z.leg===0);
  const hole=laneRoutePort('hole:Hudson');pos(V.add(hole.pos,[0,600,0]));
  for(let n=0;n<20&&!groups().some(e=>e.patrolReverse);n++)
   drawHudsonShips({zone:z,pos:flight.pos,arrival:true},['patrol'],state);
  const lead=groups().find(e=>e.patrolReverse),wing=groups().filter(e=>e.patrolGroup===lead.patrolGroup);
  for(let n=0;n<1200;n++)for(const e of wing)if(!e.dead)flySaffronPatrol(e,.05);
  const exited=wing.map(e=>[e.dead,dist(e.pos,holeDockMount(hole))]);`);
 assert.ok(run('exited.every(([gone,gap])=>gone&&gap<holeDockSphereRadius)'));
});

test('the independent corridor runs to Sugarland and back to the gate, with an empty transport hold after launch',()=>{
 const run=sector();
 run(`const z=beringLocalZones.find(z=>z.role===beringTradePath);pos(V.add(z.center,[0,500,0]));
  for(let n=0;n<64&&!groups().some(e=>e.hudsonOrder?.end==='LPI Sugarland'&&!e.patrolPlace);n++)
   drawHudsonShips({zone:z,pos:flight.pos,arrival:true},['pathHauler'],state);
  const leader=groups().find(e=>e.hudsonOrder?.end==='LPI Sugarland'&&!e.patrolPlace);
  const phases=new Set(),angles=new Set();let berthSeconds;
  for(let n=0;n<12000&&!leader.dead;n++){if(leader.npcPort)phases.add(leader.npcPort.phase);if(leader.npcPort?.phase==='docked')berthSeconds=leader.npcPort.duration;
   angles.add(leader.hudsonOrder.end);flySaffronPatrol(leader,.05)}
  const res={dead:leader.dead,align:leader.hudsonOrder.aligned,cargo:leader.cargo,phases:[...phases],ends:[...angles]};`);
 assert.ok(run('berthSeconds>=20&&berthSeconds<=30&&Number.isInteger(berthSeconds)'));
 assert.deepEqual(JSON.parse(run('JSON.stringify(res)')),{dead:true,align:true,cargo:{},phases:['approach','docked','launch'],ends:['LPI Sugarland','gate']});
});

test('physical midpoints far from the Bering gate draw both path families on the real three-second Texas heartbeat',()=>{
 const run=sector();
 run(`const origins=[beringPathZones[0],beringPathZones.at(-1)];const sampled=[];
  for(const zone of origins){
   pos(zone.center);Math.random=seeded(zone.role.key);let first;
   for(let i=0;i<1200&&!first;i++){
    updateSaffronPatrols(3);
    for(const e of groups()){
     if(e.saffronPatrol.startsWith(zone.role.key)){first=e.patrolLeg;break}
     e.dead=true;
    }
    if(first===0)break;
   }
   sampled.push([dist(gate.pos,zone.center)>15000,first]);
   for(const e of groups())e.dead=true;
  }`);
 assert.deepEqual(JSON.parse(run('JSON.stringify(sampled)')),[[true,0],[true,0]]);
});
