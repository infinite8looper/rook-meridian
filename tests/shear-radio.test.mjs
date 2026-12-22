import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

function atBreak(){
 const run=game(true);
 run(`const storage=new Map();localStorage.getItem=k=>storage.get(k)||null;localStorage.setItem=(k,v)=>storage.set(k,v);
 p=newPilot('classic');Object.assign(p,{system:'Tau-29',chapter:6,port:null,mission:{source:'story',step:5,index:6,n:0,system:'Tau-29',krellRevision:3}});
 spawnLocal();enterFlight();let s=expeditionState(),r=s.fieldDeparture;
 r.course=r.tobinAway=r.sighted=true;krellPhase('fleet',hollowFleetFix());s.age=18;
 r.heard.push('fleetLatch');fieldFight(s,.05);
 r.heard.push(...r.calls,'shearBreach','shearBreak');r.calls=[];radio=null;
 function advanceCall(){if(radio)radio.time=0;fieldFight(s,.05);return radio?.flightOrder}
 advanceCall()`);
 assert.equal(run("r.calls.join()"),'fleetRails,armor,shearFree,shearHigh');
 return run;
}

test('Shear Three survives a lost Two and still calls the attack',()=>{
 const run=atBreak();
 run("hurt(expeditionShip('shear1'),1e5)");
 assert.equal(run("advanceCall()"),'armor');
 assert.equal(run("advanceCall()"),'shearHigh');
 assert.ok(run("expeditionShip('shear4')&&!r.heard.includes('shearFree')"));
});

test('Continue discards an unplayed attack call from a lost wingmate',()=>{
 const run=atBreak();
 run(`hurt(expeditionShip('shear2'),1e5);save();startPilot('classic');
 s=expeditionState();r=s.fieldDeparture;fieldFight(s,.05)`);
 assert.ok(run("s.lost.includes('shear2')&&!r.calls.includes('shearHigh')&&r.calls.includes('shearFree')"));
});

test('A casualty mid-call lets the pilot finish once',()=>{
 const run=atBreak();
 run("advanceCall();advanceCall();hurt(expeditionShip('shear1'),1e5);fieldFight(s,.05)");
 assert.ok(run("r.calls[0]==='shearFree'&&radio.flightOrder==='shearFree'"));
 assert.equal(run("advanceCall()"),'shearHigh');
 assert.equal(run("r.heard.filter(k=>k==='shearFree').length"),1);
});

test('A fast victory keeps the evacuation calls and rally orders, without stale targeting instructions',()=>{
 const run=atBreak();
 run("for(const e of expeditionHostiles())hurt(e,1e6);advanceCall()");
 assert.equal(run("r.calls.join()"),'fleetLost,fleetPay,fieldSafe,meet');
 run('for(let i=0;i<5;i++)advanceCall()');
 assert.equal(run('s.phase'),'rally');
});
