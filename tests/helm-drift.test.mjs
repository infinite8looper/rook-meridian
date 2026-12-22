import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

for(const [order,hz,side] of [['formation',20,1],['goto',60,-1]]){
 test(`${order} at ${hz} Hz clears a rock on the old cruise heading and settles into the new seat`,()=>{
  const run=game();
  run(`world=[];spawnClock=1e6;hazardZones=[];mode='flight';
   const rate=${hz},side=${side},following='${order}'==='goto',seat=[300*side,0,0];
   const leader=add('traffic','Lead',[0,0,0],{r:6,model:0,faction:'Zoners'});
   const offset=following?[34,0,Math.max(65,vesselReach(leader)+56)]:[36,0,54];
   const rock=add('rock','Stone',[30*side,0,0],{r:50,scale:50,model:0});
   Object.assign(flight,{pos:[0,0,-270],yaw:0,pitch:0,roll:0,throttle:0,controlBank:0,direction:V.basis()});
   const directGap=segmentGap(flight.pos,seat,rock.pos)-rock.r;
   function placeLead(i){
    seat[2]=following?35*Math.min(i/rate,2):0;
    Object.assign(leader,{pos:V.add(seat,offset),vel:[0,0,following&&i<2*rate?35:0],yaw:0,pitch:0,roll:0});
   }
   placeLead(0);maneuver('${order}',leader);
   Object.assign(flight,{vel:[0,0,565],speed:565,cruise:true});
   let gap=Infinity,impacts=0;const impact=resolveHullImpact;
   resolveHullImpact=(...args)=>{impacts++;return impact(...args)};
   for(let i=0;i<10*rate;i++){
    placeLead(i);simTime+=1/rate;
    const from=flight.pos;updateFlight(1/rate);
    gap=Math.min(gap,segmentGap(from,flight.pos,rock.pos)-rock.r);
   }`);
  assert.ok(run('directGap>100'),'the sightline alone is clear');
  assert.equal(run('impacts'),0);
  assert.ok(run('gap>pilotModelRadius()&&flight.auto===leader.id&&dist(flight.pos,seat)<1&&flight.speed<1&&flight.direction[2][2]>.999'),
   run('JSON.stringify([gap,flight.auto,dist(flight.pos,seat),flight.speed,flight.direction[2]])'));
 });
}
