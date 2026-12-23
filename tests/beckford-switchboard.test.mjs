import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from '../scripts/play/seed-chapter.mjs';

function callBoard(boats){
 const {run}=game();
 run(`p=newPilot('classic');Object.assign(p,{chapter:3,port:'Beckford Research Station',system:'New York'});
 p.mission={source:'story',index:3,step:allStory()[3].steps.findIndex(s=>s.labMeeting),n:0,system:p.system,
  departureRevision:2,escapeFlight:{boats:${JSON.stringify(boats)}.map(aboard=>({aboard}))}};
 spawnLocal();showBeckford();
 const phone=key=>{doAction('beckford:'+key);return ui.innerHTML};
 phone('phone');phone('advance');phone('advance');`);
 return run;
}

test('the board counts rescued boats and keeps the active need visible after a missed connection',()=>{
 const run=callBoard([false,true,true]);
 assert.match(run('ui.innerHTML'),/Boat 02 · Choose a room.*0 \/ 2/);
 assert.match(run("phone('quiet')"),/No ladders.*0 \/ 2/);
 assert.match(run("startPilot('classic');ui.innerHTML"),/No ladders.*0 \/ 2/);
 assert.match(run("phone('level')"),/Boat 02 linked.*Boat 02 → Cargo flat.*1 \/ 2/);
 assert.match(run("phone('advance');phone('quiet')"),/They’re cold.*1 \/ 2/);
 assert.match(run("phone('warm')"),/Boat 03 linked.*Boat 02 linked.*2 \/ 2/);
 assert.match(run("phone('advance')"),/Room list sent to the tug/);
 assert.ok(run('p.wardLaunch.sent&&!p.wardLaunch.answered'));
});

test('a single recovered crew hears its own report and needs one connection',()=>{
 const run=callBoard([true,false,false]);
 assert.match(run("phone('warm')"),/Noise hurts him.*0 \/ 1/);
 assert.match(run("phone('again')"),/Even a spoon on a plate/);
 assert.match(run("phone('quiet')"),/Boat 01 linked.*1 \/ 1.*Call the mate/);
 assert.match(run("phone('advance');phone('advance');phone('advance')"),/Request sent · Hang up/);
});

test('Ada can finish a partial room list for only the rescued boats',()=>{
 const r=callBoard([false,true,true]);
 assert.match(r("phone('quiet')"),/beckford:assign/);
 assert.match(r("phone('assign')"),/Room list sent to the tug/);
 assert.ok(r("p.wardLaunch.sent&&p.wardLaunch.patched===6"));
});
