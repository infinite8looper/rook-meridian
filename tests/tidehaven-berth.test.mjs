import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

for(const [hz,reload] of [[20,false],[60,true]]){
 test('Night Ferry leaves Otto a clear landing lane at '+hz+' Hz'+(reload?' across Continue':''),()=>{
  const {run}=game({startFree:false});
  run(`mountViewer=renderPortVista=()=>{};Math.random=seeded('watchmaker');
   p=newPilot('classic');p.chapter=9;p.system='Hamburg';p.port=null;p.ship=56;
   p.mission={source:'story',index:9,step:11,kesselRevision:2,system:p.system};
   spawnLocal();enterFlight();
   const state=()=>expeditionState().tidalFlight;
   Object.assign(state(),{clock:33.5,heard:['tidalTrap','tidalHail','tidalBerth'],calls:[]});
   expeditionState().phase='berth';buildTidehavenFlight(expeditionState());
   // Just after the gun line opens on the return from Forge Vale.
   Object.assign(expeditionShip('otto'),{pos:[70367,67,-28266],vel:[-144,79,-146]});
   Object.assign(flight,{pos:[68805,285,-29364],vel:[-47,6,-36],yaw:-2.227,pitch:.092,throttle:.612});
   focusId=kesselBerth().id;keyFlight('F3',{});
   const hit=resolveHullImpact;
   let gap=Infinity,hits=0,held=false,sight=-1;
   resolveHullImpact=(...args)=>{hits++;return hit(...args)};
   for(let i=0;mode==='flight'&&i<25*${hz};i++){
    updateFlight(1/${hz});
    const otto=expeditionShip('otto');
    if(!otto.docked)gap=Math.min(gap,dist(otto.pos,flight.pos));
    if(state().waiting){
     const mouth=berthFrame(kesselBerth()).mouth;
     sight=V.dot(flight.direction[2],V.unit(V.sub(mouth,flight.pos)));
    }
    if(state().waiting&&!held){
     held=true;
     if(${reload}){save();startPilot('classic')}
    }
   }`,180000);
  assert.equal(run('hits'),0);
  assert.ok(run('gap>90'),String(run('gap')));
  assert.ok(run('sight>.995'),String(run('sight')));
  assert.ok(run('held&&state().landed&&!state().waiting'));
  assert.ok(run("mode==='approach'&&flight.sequence.port===kesselBerth()"));
  assert.equal(run('dist(navigationPoint(kesselBerth()),berthFrame(kesselBerth()).exit)'),0);
 });
}
