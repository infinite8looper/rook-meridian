import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

function desk(losses){
 const run=game(true);
 run(`mountViewer=()=>{};p=newPilot('classic');Object.assign(p,{system:'Leeds',chapter:6,port:'Leeds',quillReturned:true,
 mineWatchLost:${JSON.stringify(losses)},mission:{source:'story',index:6,step:1,n:0,krellRevision:3,system:'Leeds'}});
 const store=new Map();localStorage.getItem=k=>store.get(k)||null;localStorage.setItem=(k,v)=>store.set(k,v);
 const sign=choice=>sendBellMail(choice),credits=p.credits;
 stationPage('dispatch');`);
 return run;
}
test('a letter follows the actual loss list through reload, the Hollow relay and the notebook',()=>{
 const run=desk([2,0]);
 assert.match(run("ui.innerHTML"),/Edie Pike/);
 run("sign('1-memory');sign('2-passage');sign('0-other')");
 assert.equal(run("p.bellPost"),undefined);
 run("sign('0-memory');sign('0-passage');startPilot('classic');stationPage('dispatch')");
 assert.match(run("ui.innerHTML"),/Len Holt/);
 run("sign('2-passage');sign('2-memory')");
 assert.equal(run("JSON.stringify(p.bellPost.sent)"),'{"0":"memory","2":"passage"}');
 assert.doesNotMatch(run('bellMailArchive()'),/Reply|Carrow/);
 run(`p.system='Tau-29';p.port='Shinkaku Station';p.mission.step=4;p.mission.system='Tau-29';
   showKrellRoom();krellRoomAction('next');krellRoomAction('next');krellRoomAction('ink');`);
 assert.doesNotMatch(run('bellMailArchive()'),/Reply/);
 run("for(let i=0;i<5&&krellRoom();i++)krellRoomAction('next');startPilot('classic');stationPage('dispatch')");
 assert.match(run('ui.innerHTML'),/Edie Pike.*bill for fixing it/);
 assert.match(run('ui.innerHTML'),/bring that carbon home/);
 run("sign('file');startPilot('classic')");
 assert.ok(run("p.bellPost.read&&p.credits===credits&&p.mission.step===5&&!bellMailPanel('concourse')"));
 assert.match(run('bellMailArchive()'),/Juniper Hollow.*Reply/);
});
test('an intact escort can send good news, and leaving the desk prevents sending a stale form',()=>{
 const run=desk([]);
 assert.match(run('ui.innerHTML'),/All three accounted for/);
 run("stationPage('concourse');sign('3-memory');stationPage('dispatch');sign('0-passage')");
 assert.equal(run('p.bellPost'),undefined);
 run("sign('3-memory');startPilot('classic')");
 assert.match(run('bellMailArchive()'),/yellow stitches/);
 assert.doesNotMatch(run('bellMailArchive()'),/died|lost/);
 assert.equal(run("bellMailPanel('concourse')"),'');
});
test('partial post only forwards what Rook actually wrote',()=>{
 const run=desk([0,1,2]);
 run("sign('0-passage');sign('1-memory');p.bellPost.forwarded=true");
 assert.match(run('bellMailArchive()'),/second kettle.*Sal Carrow.*spool in my pocket/);
 assert.doesNotMatch(run('bellMailArchive()'),/Len Holt/);
 run("delete p.mineWatchLost;delete p.bellPost");
 assert.equal(run("bellMailPanel('dispatch')"),'');
});
