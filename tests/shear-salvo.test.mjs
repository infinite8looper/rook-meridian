import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('Shear Two and Three release on their calls and Palinode warns before the first hit, including Continue',()=>{
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;
 r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());s.age=18;
 r.heard.push('fleetLatch');fieldFight(s,.05);
 for(let i=0;i<500;i++)for(const e of expeditionShips().filter(e=>e.shearRail))moveFieldShip(e,s,.05);
 function until(age){while(s.age<age-.00001){const dt=Math.min(.05,age-s.age);s.age+=dt;fieldFight(s,dt)}}
 const rounds=()=>Object.keys(s.salvo||{}).join(',');
 r.heard.push('shearPicket');until(s.age+5);`);
 assert.equal(run('initialPortDisplay()'),'orders');
 assert.equal(run("flight.portDisplay='ship';initialPortDisplay()"),'ship');
 assert.equal(run('rounds()'),'');
 run(`r.heard.push('shearArmed');fieldFight(s,.01);
 const time=r.interceptAt;until(time+1);`);
 assert.equal(run('rounds()'),'shear1');
 run(`const elapsed=s.salvo.shear1.t;save();startPilot('classic');s=expeditionState();r=s.fieldDeparture;`);
 assert.ok(run("s.salvo.shear1.t===elapsed&&r.leadRail==='shear1'&&r.interceptAt===time"));
 run(`until(time+6.32)`);
 assert.equal(run('rounds()'),'shear1');
 run(`r.heard.push('shearTwo');fieldFight(s,.01);until(time+7.5)`);
 assert.equal(run('rounds()'),'shear1,shear2');
 run('until(time+10.72)');
 assert.equal(run('rounds()'),'shear1,shear2,shear0,shear3');
 run('r.heard.push("shearThree");until(time+16.1)');
 assert.ok(run('r.hitAt==null&&Object.values(s.salvo).every(v=>!v.hit)'));
 run('until(time+16.35)');
 assert.ok(run('s.salvo.shear1.hit&&Object.values(s.salvo).filter(v=>v.hit).length===1&&r.hitAt>=time+16.1'));
 run('until(time+18.3)');
 assert.ok(run('Object.values(s.salvo).every(v=>v.hit&&v.plate&&v.struckAt!=null)&&!r.battle'));
 assert.ok(run('shearCameraActive()'));
 run('r.heard.push("shearBreach","shearBreak");fieldFight(s,.01)');
 assert.ok(run('r.battle&&!shearCameraActive()'),'hand control and cockpit view back together');
});
