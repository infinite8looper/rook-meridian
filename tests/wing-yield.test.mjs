import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Rei skirts the braking pilot without dropping Division screen 7 or exceeding her turn rate',()=>{
 for(const hz of [20,24,60]){
  const run=game();
  // Rounded flight samples from the Veil battle, 0.79 s before contact.
  // Keep only the two opponents, with the live movement and hull solvers.
  const result=run(`(()=>{
   p=newPilot('classic');p.chapter=9;p.brassSpireSurvey=p.veilSurvey=p.forgeSurvey=1;
   p.system='Sigma-13';p.port=null;
   p.mission={source:'story',index:9,step:2,n:0,system:p.system,kesselRevision:2,veilCrossing:{}};
   spawnLocal();enterFlight();
   const s=expeditionState(),ally=expeditionShip('serpent5'),foe=expeditionShip('picket6');
   s.phase='screen';s.veilFleet.engaged=true;
   world=[ally,foe];hazardZones=[];spawnClock=1e8;
   simTime=110.625;clearFlightTarget();
   Object.assign(ally,{pos:[-16922,1561,-7218],vel:[40,-3,-1],yaw:1.587,pitch:-.076,t0:8});
   Object.assign(foe,{pos:[-16948,1520,-7008],vel:[11,17,-85],yaw:3,pitch:.2});
   Object.assign(flight,newFlight(),{pos:[-16861,1554,-7201],vel:[-3.75,-1,6.35],throttle:0});
   let hits=0,checks=0,gap=Infinity,turn=0;
   const impact=resolveHullImpact,fire=fireCombatSalvo;
   resolveHullImpact=(...args)=>{hits++;return impact(...args)};
   fireCombatSalvo=(e,pos,victim,dt)=>{if(e===ally&&victim===foe)checks++;return fire(e,pos,victim,dt)};
   const dt=1/${hz},frames=Math.ceil(1.3*${hz});
   for(let i=0;i<frames;i++){
    const yaw=ally.yaw;
    updateFlight(dt);
    turn=Math.max(turn,Math.abs(normAngle(ally.yaw-yaw))/dt);
    gap=Math.min(gap,dist(flight.pos,ally.pos));
   }
   return {hits,checks,frames,gap,turn};
  })()`);
  assert.equal(result.hits,0);
  assert.equal(result.checks,result.frames);
  assert.ok(result.gap>18&&result.turn<=1.700001,JSON.stringify({hz,...result}));
 }
});

test('the wing clears a crossing pilot in either direction and leaves safe bearings alone',()=>{
 const run=game();
 run(`function crossing(sign,dt){
  const wing={r:8,pos:[0,0,0],yaw:0,pitch:0};
  flight.pos=[-32*sign,0,55.2];flight.vel=[40*sign,0,0];
  let gap=Infinity;
  for(let i=0;i*dt<1.6;i++){
   const turn=1.7*dt,yaw=wing.yaw+clamp(-wing.yaw,-turn,turn);
   wing.yaw=friendlyPassYaw(wing,yaw,69,turn);
   wing.pos=V.add(wing.pos,V.mul(V.basis(wing.yaw)[2],69*dt));
   flight.pos=V.add(flight.pos,V.mul(flight.vel,dt));
   gap=Math.min(gap,dist(wing.pos,flight.pos));
  }
  return gap;
 }`);
 for(const sign of [-1,1])for(const hz of [20,60]){
  const gap=run(`crossing(${sign},1/${hz})`);
  assert.ok(gap>16,JSON.stringify({sign,hz,gap}));
 }
 assert.equal(run(`flight.pos=[0,0,40];flight.vel=[0,0,100];
  friendlyPassYaw({r:8,pos:[0,0,0],yaw:0,pitch:0},.03,69,.05)`),.03);
});
