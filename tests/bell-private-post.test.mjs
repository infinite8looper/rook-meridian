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

for(const wire of ['brass','ink'])test('Anja signs the '+wire+' receipt and Kade fills the rack once, even without letters',()=>{
 const run=desk([]);
 run(`p.system='Tau-29';p.port='Shinkaku Station';p.mission.step=4;p.mission.system=p.system;
   const hollow=()=>notebookNote({hollowRelay:true}),refuge=()=>notebookNote({verdantGate:true});
   p.bats=ship().repairCapacity-2;showKrellRoom();`);
 assert.match(run('ui.innerHTML'),/Anja · Relay operator/);
 assert.doesNotMatch(run('hollow()'),/receipt|spool/);
 assert.doesNotMatch(run('refuge()'),/both keys|latch/);
 run(`krellRoomAction('next');krellRoomAction('next');krellRoomAction('${wire}');save();startPilot('classic');showKrellRoom();`);
 assert.doesNotMatch(run('hollow()'),/receipt/);
 assert.ok(run('p.bats===ship().repairCapacity-2'));
 run("for(let j=0;j<3;j++)krellRoomAction('next');startPilot('classic')");
 assert.ok(run('p.juniperReceipt.batteries===2&&p.bats===ship().repairCapacity&&p.credits===credits&&!p.bellPost'));
 assert.match(run('hollow()'),wire==='ink'?/right to left/:/good corners/);
 assert.doesNotMatch(run('hollow()'),/spool|Bellwether/);
 run("p.bats--;p.mission.step=4;p.mission.krellLine=5;showKrellRoom();krellRoomAction('next')");
 assert.ok(run('p.bats===ship().repairCapacity-1'));
 run("p.krellShelter=true;p.krellVisits={relayVisit:true}");
 assert.match(run('hollow()'),/spool/);
 assert.match(run('refuge()'),/both keys/);
 assert.doesNotMatch(run('refuge()'),/latch/);
 run("p.krellVisits.spoolVisit=true");
 assert.match(run('refuge()'),/latch/);
});
