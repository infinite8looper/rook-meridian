import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from '../scripts/play/seed-chapter.mjs';

function flight(home=false){
 const {run}=game({startFree:false});
 run(`p=newPilot('classic');Object.assign(p,{chapter:11,juniperSurvey:1,system:${home?"'Omicron Minor'":"'Omicron Beta'"},port:null});
 p.mission={source:'story',index:11,step:${home?2:1},n:0,system:p.system,lairRevision:1,lairChart:1,colonyWing:${home?1:0}};
 spawnLocal();enterFlight();AudioDeck.setVoice(false);
 let cue;AudioDeck.tick=(dt,state)=>{cue=state.missionScore};
 const score=()=>{tickSoundtrack(.05);return cue};
 const tick=dt=>{updateLairFlight(dt);updateRadio(dt)};
 const until=pred=>{for(let i=0;i<1000&&!pred();i++)tick(.25);if(!pred())throw Error('Flight never reached requested event')};`);
 return run;
}

test('the raid score changes on completed calls and on crossing each side of the chamber lock',()=>{
 const run=flight();
 assert.equal(run('score()'),'plasmaDanger');
 run("until(()=>radio?.flightOrder==='flank')");
 assert.equal(run('score()'),'plasmaDanger');
 run("until(()=>lairState().plasmaWatch.heard.includes('flank'));save();startPilot('classic')");
 assert.equal(run('score()'),'lairChallenge');
 run("flight.pos=V.add(lairCenter,[0,0,2500]);until(()=>radio?.flightOrder==='awake')");
 assert.equal(run('score()'),'lairChallenge');
 run("until(()=>lairState().plasmaWatch.heard.includes('awake'))");
 assert.equal(run('score()'),'lairBattle');
 run("beginCoreLock(lairState(),false);updateCoreLock(lairState(),2.99)");
 assert.equal(run('score()'),'lairBattle');
 run("updateCoreLock(lairState(),2.42);save();startPilot('classic')");
 assert.equal(run('score()'),'plasmaDanger');
 run("beginCoreLock(lairState(),true);updateCoreLock(lairState(),3.01)");
 assert.equal(run('score()'),'chase');
});

test('the escape score persists to Juniper, follows the last recorded call, and resolves at the landing ring',()=>{
 const run=flight(true);
 run("flight.pos=cellPortal().pos.slice();tick(.99)");
 assert.equal(run('score()'),'chase');
 run("tick(.02)");
 assert.equal(run('score()'),'lairBattle');
 run(`until(()=>lairState().colonyRescue.clock>=68);
 for(const e of colonyFoes())moveColonyRescue(e,lairState(),.01);
 for(const e of colonyFoes())hurt(e,1e6);
 tick(.1);until(()=>radio?.flightOrder==='owe');`);
 assert.equal(run('score()'),'lairBattle');
 run("until(()=>lairState().colonyRescue.heard.includes('owe'));save();startPilot('classic')");
 assert.equal(run('score()'),'lairRelief');
 run("flight.pos=V.add(laneRoutePort('Toledo').landingRing,[0,1151,0]);tick(.1);tick(.1)");
 assert.equal(run('score()'),'lairRelief');
 run("flight.pos[1]-=1;tick(.1)");
 assert.equal(run('score()'),'victory');
});
