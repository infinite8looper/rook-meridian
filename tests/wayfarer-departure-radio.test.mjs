import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

test('the final warrant loss requests Kade before the invitation and starts the hidden-shaft timer at the end of Bell’s chart call',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{system:'Magellan',chapter:3,wayfarerSurvey:1});
 p.mission={source:'story',index:3,step:4,system:p.system,n:0,departureRevision:2};spawnLocal();enterFlight();
 const s=outlawState(),u=s.ice;beginIceDeparture(s);const sequence=u.calls.slice();beginIceDeparture(s);
 const unique=u.calls.length===sequence.length;
 u.homeAge=24;u.calls=['lanternChart'];u.heard=['clearWrit','invite','owe'];radio=null;
 AudioDeck.setVoice(false);playIceOrders(u);const reading=radio.flightOrder==='lanternChart'&&u.chartEndedAt==null;
 updateRadio(12);const ended=u.chartEndedAt===24;
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 u.homeAge+=4.99;save();startPilot('classic');radio=null;
 const fresh=p.mission.outlaw.ice;playIceOrders(fresh);const before=!fresh.calls.includes('hiddenShaft');
 fresh.homeAge=fresh.chartEndedAt+5;playIceOrders(fresh);const after=radio?.flightOrder==='hiddenShaft'&&radio.speaker==='Mair Bell';
 updateRadio(12);playIceOrders(fresh);const once=fresh.heard.filter(k=>k==='hiddenShaft').length===1&&fresh.calls.length===0;
 `);
 assert.deepEqual(Array.from(run('sequence')),['clearWrit','invite','owe','lanternChart']);
 for(const check of ['unique','reading','ended','before','after','once'])assert.ok(run(check),check);
});

test('a previous departure already in progress keeps its recorded exchange and releases no retrospective call',()=>{
 const run=game(true);run(`const u={departure:true,calls:['lanternChart'],heard:['invite','owe'],homeAge:60};
 radio=null;AudioDeck.setVoice(false);playIceOrders(u);updateRadio(12);u.homeAge+=10;playIceOrders(u);`);
 assert.deepEqual(Array.from(run('u.heard')),['invite','owe','lanternChart']);
 assert.ok(run('u.chartEndedAt==null&&!u.calls.length'));
});
