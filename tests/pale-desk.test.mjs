import assert from 'node:assert/strict';
import test from 'node:test';
import {game} from './helpers/legacy-game.mjs';

// Use the real landing, payment and slot restore paths. Only guest storage
// and the station viewer are replaced in the VM.
function delivery(arrival='both',scan=true,revision=6){
 const run=game(true);
 run(`
  mountViewer=renderPortVista=()=>{};
  const store=new Map(),heard=[];
  localStorage.setItem=(k,v)=>store.set(k,v);
  localStorage.getItem=k=>store.get(k)??null;
  AudioDeck.unlock=()=>{};
  AudioDeck.speak=(line,speaker)=>heard.push([speaker,line]);
  p=newPilot('classic');
  Object.assign(p,{chapter:2,rank:5,system:'California',port:null,copperSurvey:1,borderSurvey:1,
   passageArrival:'${arrival}',passageScanned:${scan}});
  p.mission={source:'story',index:2,step:ClassicStory[2].steps.findIndex(st=>st.convoyStop),n:0,
   system:p.system,willardRevision:${revision},passage:{phase:'hold',stationOrders:true,poses:{},lost:[],calls:[]}};
  spawnLocal();enterFlight();const initial=p.credits;dockAt(defenseStation());
  const desk=key=>doAction('freightdesk:'+key);
  const reload=()=>startPilot('classic');
  const net=()=>p.credits-initial;
 `);
 return run;
}

test('the stamped freight copy shows the actual escort deposit without revealing the cargo',()=>{
 const run=delivery();
 assert.equal(run('net()'),3000);
 const body=run('passageDeskBody()');
 assert.match(body,/3,000 cr.*pale-stamp.*Paid/);
 assert.match(body,/Alder.*Received.*Larch.*Received.*Cargo scan.*Saved/);
 assert.match(body,/pale-tear/);
 assert.match(body,/Optional.*freightdesk:listen.*freightdesk:read.*Launch with Kade for Copper Reach/);
 assert.doesNotMatch(body,/artifacts|optical chips|changed the freight listing|freightdesk:continue/i);
 assert.match(run('p.mission.advancePaid=2700;passageReceipt()'),/2,700 cr/);
 const older=delivery('both',false,4);
 assert.equal(older('net()'),0);
 assert.doesNotMatch(older('passageDeskBody()'),/pale-stamp|3,000 cr|freightdesk:read/);
});

test('a desk visit stays in its room, resumes the pending choice and preserves the signed reply',()=>{
 for(const arrival of ['both','leader'])for(const choice of ['listen','read']){
  const run=delivery(arrival);
  const response=(choice==='read'?'proof':'account')+(arrival==='both'?'':'Loss');
  run(`desk('${choice}');desk('replay')`);
  assert.ok(run("lastPortTab==='concourse'&&!!p.passageReply&&!p.passageStatement"));
  assert.equal(run('passageDeskKey()'),choice);
  assert.match(run('passageDeskBody()'),/Awaiting the captain’s reply.*freightdesk:continue/);
  run("doAction('dock:dispatch');desk('continue');doAction('dock:bar')");
  assert.equal(run('passageDeskKey()'),choice);
  assert.match(run('ui.innerHTML'),/pale-desk/);
  run('reload()');
  assert.equal(run('passageDeskKey()'),choice);
  run("doAction('dock:bar');desk('continue');desk('replay')");
  assert.ok(run("lastPortTab==='bar'&&!p.passageReply"));
  assert.equal(run('passageDeskKey()'),response);
  assert.ok(run(`heard.at(-1)[1]===passageDeskLines['${response}'][1]`));
  run("reload();desk('listen');desk('read');desk('continue')");
  assert.equal(run('passageDeskKey()'),response);
  assert.doesNotMatch(run('passageDeskBody()'),/freightdesk:(listen|read|continue)/);
  assert.equal(run('net()'),3000);
  assert.equal(run("p.log.filter(t=>t.startsWith('Research freight')).length"),1);
  if(choice==='read')assert.match(run('passageReceipt()'),/Cargo scan.*Signed/);
 }
});

test('Larch loss and missing scan lead only to Alder’s own statement',()=>{
 const run=delivery('leader',false);
 run("p.foundryWrecks={'USV Larch':{}};desk('read')");
 assert.match(run('passageDeskBody()'),/Larch.*S42.*Carrier lost.*Cargo scan.*None.*Alder/);
 assert.doesNotMatch(run('passageDeskBody()'),/pale-tear|freightdesk:read|freightdesk:continue/);
 run("desk('listen');desk('continue');reload()");
 assert.match(run('passageDeskBody()'),/washers/);
 assert.doesNotMatch(run('passageDeskBody()'),/freightdesk:pay|freightdesk:leave/);
 assert.equal(run('net()'),3000);
});
