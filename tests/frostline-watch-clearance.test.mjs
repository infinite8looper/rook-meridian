import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function gateFlight(){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');
 Object.assign(p,{chapter:10,system:'New York',port:null,hearthSurvey:1,zone21Survey:1,vigilSurvey:1});
 p.mission={source:'story',index:10,step:5,system:p.system,rescueRevision:1,foldCrossed:true};
 spawnLocal();enterFlight();
 const s=expeditionState(),r=s.vigilArray,gate=rescueGate();
 Object.assign(r,{clock:300,deployed:8,watchArrived:10,convoyAt:180,gateWatch:true,breakAt:210});
 s.lost=['dish',...Array.from({length:6},(_,i)=>'screen'+i)];
 rescuePhase('codes');
 const wing=expeditionShips().filter(e=>e.arrayEscort),lead=expeditionShip('strider');
 const kade=expeditionShip('kade'),ward=expeditionShip('ward');`);
 return run;
}

test('Kade and Ward hold off the gate facing the entry normal even after overshooting',()=>{
 const run=gateFlight();
 run(`const axis=V.unit(V.sub(slateSurveyPoint(63990,150,18110),gate.pos));
 const bearing=gateTravelAxis(gate,V.mul(axis,-1),axis);
 r.unlockedAt=r.clock-5;
 for(const e of [kade,ward]){
  e.pos=V.add(gate.pos,V.mul(axis,920));
  e.yaw=Math.atan2(axis[0],axis[2]);
  for(let i=0;i<80;i++)moveFrostlineWatch(e,s,.05);
 }`);
 assert.ok(run("Math.abs(dist(kade.pos,ward.pos)-65)<.1"));
 assert.ok(run("[kade,ward].every(e=>V.dot(V.basis(e.yaw,e.pitch,e.roll)[2],bearing)>.999)"));
});

test('Selvedge and Greyfin keep seven separate recovery stations after the firing passes',()=>{
 const run=gateFlight();
 run(`for(const e of expeditionShips())if(e.expeditionFoe)e.dead=true;
 for(let i=0;i<200;i++)for(const e of wing)moveFrostlineWatch(e,s,.05);
 const gap=Math.min(...wing.flatMap(a=>wing.filter(b=>a!==b).map(b=>dist(a.pos,b.pos))));`);
 assert.equal(run('wing.length'),7);
 assert.ok(run('gap>50&&wing.every(e=>dist(e.pos,lead.pos)<300)'),run('gap'));
});

test('a closing fighter clears the moving cruiser bow and stays outside the gate aperture',()=>{
 const run=gateFlight();
 run(`const scout=wing[0],dt=.05;
 const converge=(body,range)=>{
  const start=V.add(body.pos,[0,0,-range]);
  scout.pos=start;scout.vel=[0,0,375];
  scout.pos=V.add(start,V.mul(scout.vel,dt));
  clearFoldWing(scout,start,dt,gate);
  return dist(scout.pos,V.add(body.pos,V.mul(body.vel||[0,0,0],dt)));
 };
 lead.vel=[0,0,-180];
 const bow=converge(lead,vesselReach(lead)+18);
 const rim=converge(gate,130);`);
 assert.ok(run("bow>vesselReach(lead)"),run("bow"));
 assert.ok(run("rim>120"),run("rim"));
});
