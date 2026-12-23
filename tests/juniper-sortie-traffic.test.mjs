import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function sortie(){
 const {run}=game({startFree:false});
 run(`Math.random=seeded('alpha');
  p=newPilot('classic');Object.assign(p,{chapter:12,rank:20,system:'Omicron Minor',port:null,juniperSurvey:1,juniperFerryChart:1,
   mission:{source:'story',index:12,step:5,n:0,system:'Omicron Minor',sortieChart:1,evacRevision:1}});
  stationFerry(p.system);spawnLocal();enterFlight();
  const leader=expeditionShip('orrel'),kade=expeditionShip('kade'),ward=expeditionShip('ward');
  const meetOrrel=()=>{
   flight.pos=V.add(leader.pos,[0,100,100]);
   updateEvacuationFlight(.05);
  };`);
 return run;
}

test('the waiting officers hold position until Orrel orders the turn',()=>{
 const run=sortie();
 run(`const watch=[leader,kade,ward,expeditionShip('otto')];
  const before=watch.map(e=>e.pos.slice());
  updateFlight(.05);`);
 assert.ok(run("expeditionState().phase==='start'"));
 assert.ok(run('watch.every(e=>watch.every(f=>f===e||dist(e.pos,f.pos)>40))'));
 assert.ok(run("watch.every(e=>V.dot(V.basis(e.yaw,e.pitch,0)[2],V.unit(V.sub(evacGate().pos,e.pos)))>.999)"));
 assert.ok(run('watch.every((e,i)=>dist(e.pos,before[i])===0&&V.len(e.vel)===0)'));
});

test('Kade and Ward clear each other while crossing to opposite sides of Orrel',()=>{
 const run=sortie();
 run(`meetOrrel();
  const initial=dist(kade.pos,ward.pos),origin=leader.pos.slice();
  let closest=Infinity;
  for(let i=0;i<40;i++){
   updateFlight(.05);
   closest=Math.min(closest,dist(kade.pos,ward.pos));
  }`);
 assert.ok(run("expeditionState().phase==='approach'&&dist(origin,leader.pos)>300"));
 assert.ok(run('initial>40&&closest>=27&&dist(kade.pos,ward.pos)>50'),'closest pass '+run('closest')+' m');
});

test('the gate patrol breaks around the battleship as it comes out of cover',()=>{
 const run=sortie();
 run(`meetOrrel();
  const gate=evacGate();
  flight.pos=V.add(gate.pos,V.mul(V.unit(V.sub(leader.pos,gate.pos)),2400));
  updateEvacuationFlight(.05);
  const capital=expeditionShip('gateCapital'),origin=capital.pos.slice();
  let closest=Infinity;
  for(let i=0;i<70;i++){
   updateFlight(.05);
   for(const fighter of expeditionHostiles())if(fighter.gateRaid===1&&fighter.cloak<.15)
    closest=Math.min(closest,dist(capital.pos,fighter.pos));
  }`);
 assert.ok(run("expeditionState().phase==='guard'&&capital.cloak===0&&dist(capital.pos,origin)===0"));
 assert.ok(run('closest>4*capital.scale&&closest<250'),'closest pass '+run('closest')+' m');
});
