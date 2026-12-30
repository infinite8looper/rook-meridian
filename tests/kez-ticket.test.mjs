import test from 'node:test';
import assert from 'node:assert/strict';
import {game} from './helpers/legacy-game.mjs';

test('the two claim faces share the same tear and opposite print directions',()=>{
 const run=game();
 run(`const m=Landmarks.kezTicket(),faces=[[],[]];
 for(let i=0;i<m.p.length;i+=3){
  const u=m.uv[2*i/3],v=m.uv[2*i/3+1];
  if(u===undefined)continue;
  const side=+(v>.5),x=m.p[i],y=m.p[i+1];
  if(!(u>0&&u<1&&v>0&&v<1)||Math.sign(u-.5)!==Math.sign(side?x:-x))throw Error('Bad texture coordinates');
  faces[side].push([x,y]);
 }`);
 assert.ok(run("faces[0].length>500&&new Set(faces[0].filter(([x])=>x< -1.85).map(([x])=>x)).size>40"));
 assert.ok(run("faces[0].sort().toString()===faces[1].sort().toString()&&m.p.every(Number.isFinite)&&m.n.length===m.p.length"));
});
test('an earlier pilot discovers the ticket once, only reading the stamp when it faces the camera',()=>{
 const run=game(true);
 run(`p=newPilot('classic');p.havenStone={evidence:'ticket'};recordPilotInventory();recordPilotInventory();
  const entry=Object.values(p.notebook).filter(e=>e.id===kezTicket.id);
  page='notebook';counter.view=notebookModel(entry[0]);counter.tilt=0;counter.heading=Math.PI*.6;
  readTicketStamp();`);
 assert.ok(run("entry.length===1&&entry[0].system==='New York'&&!p.havenStone.readStamp&&!notebookNote(entry[0]).includes('31 April')"));
 run("counter.heading=Math.PI;readTicketStamp()");
 assert.ok(run("p.havenStone.readStamp&&notebookNote(entry[0]).includes('31 April')"));
});
for(const evidence of ['ticket','ladder'])test('the Bellwether choice waits for inspection and respects the '+evidence+' witness',()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,havenStone:{evidence:'${evidence}'},
  mission:{source:'story',index:5,step:4,n:0,wagerRevision:4,system:'Dublin'}});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  mountViewer=e=>{counter.view=e?notebookModel(e):null};viewerFrame=()=>{};
  spawnLocal();enterFlight();dockAt(bellPort());
  for(let i=0;i<6;i++)updateBellMeeting(15);
  ticketAction('open');ticketAction('turn');save();startPilot('classic');updateBellMeeting(80);bellRoomAction('receipt');`);
 assert.ok(run("p.mission.bellLine===5&&!p.quillProof"));
 if(evidence==='ladder'){
  assert.ok(run("!p.mission.ticketSide&&!ui.innerHTML.includes('ticket:open')&&!ui.innerHTML.includes('bell:receipt')"));
  run("bellRoomAction('print')");assert.equal(run("p.quillProof"),'print');
 }else{
  assert.ok(run("p.mission.ticketSide==='back'&&Math.cos(counter.heading)<-.95&&ui.innerHTML.includes('ticket:close')"));
  run("readTicketStamp();ticketAction('close');bellRoomAction('receipt')");
  assert.ok(run("!p.mission.ticketSide&&p.quillProof==='receipt'&&p.havenStone.readStamp&&notebookNote(kezTicket).includes('Rowan')"));
 }
});

for(const dest of ['crew','family','copy'])test('Quill handles the brake log without moving the original · '+dest,()=>{
 const run=game(true);
 run(`p=newPilot('classic');Object.assign(p,{chapter:5,system:'Dublin',bellSurvey:true,havenStone:{evidence:'ticket',readStamp:true},
  lastCar:{matched:true},mission:{source:'story',index:5,step:4,n:0,wagerRevision:4,system:'Dublin'}});
  if('${dest}'!=='copy')Object.assign(p.lastCar,{sent:'${dest}',from:'Cobalt Crossing Station',system:'Leeds',reply:'Delivered.'});
  const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  mountViewer=e=>{counter.view=e?notebookModel(e):null};viewerFrame=()=>{};
  spawnLocal();enterFlight();dockAt(bellPort());
  for(let i=0;i<6;i++)updateBellMeeting(15);
  const original=JSON.stringify(p.lastCar),cue=()=>bellLines('mine')[p.mission.bellLine];
  bellRoomAction('both');ticketAction('open');bellRoomAction('both')`);
 assert.ok(run("cue()==='stop'&&!p.quillProof&&ui.innerHTML.includes('April has thirty days')"));
 run("bellRoomAction('compare');ticketAction('close');bellRoomAction('receipt');bellRoomAction('next');startPilot('classic');updateBellMeeting(75)");
 assert.ok(run("cue()==='stop'&&p.mission.brakeSide==='back'&&counter.view.key===lastCarLog.id&&Math.cos(counter.heading)<-.95"));
 run("bellRoomAction('turn');startPilot('classic');updateBellMeeting(60)");
 assert.ok(run("p.mission.brakeSide==='front'&&Math.cos(counter.heading)>.95&&!p.quillLog"));
 run("bellRoomAction('ticket');ticketAction('close')");
 assert.ok(run("!p.mission.brakeSide&&!p.mission.ticketSide&&!p.quillProof&&cue()==='stop'"));
 run("ticketAction('open');bellRoomAction('compare');bellRoomAction('both')");
 assert.ok(run("cue()==='receipt'&&p.quillProof==='receipt'&&!p.mission.ticketSide&&!p.mission.brakeSide"));
 run("updateBellMeeting(20);startPilot('classic');updateBellMeeting(60)");
 assert.ok(run("cue()==='thumbprint'&&counter.view.key===lastCarLog.id&&ui.innerHTML.includes('Return to Quill')"));
 assert.equal(run('p.quillLog'),dest);
 const words={crew:'one finger',family:'her thumb',copy:'sign his name'}[dest];
 assert.ok(run('quillLogMemory()').includes(words));
 run("bellRoomAction('turn');bellRoomAction('next')");
 assert.ok(run("cue()==='ask'&&!p.mission.brakeSide"));
 run("for(let i=0;i<4;i++)updateBellMeeting(20);save();startPilot('classic')");
 assert.ok(run("p.quillAgreed&&JSON.stringify(p.lastCar)===original&&notebookNote({bellStation:true,oreChart:[1]}).includes(quillLogMemory())"));
});

function lastCarPilot(evidence){
 const run=game(true);
 run(`const slots=new Map();localStorage.getItem=k=>slots.get(k)||null;localStorage.setItem=(k,v)=>slots.set(k,v);
  mountViewer=e=>{counter.view=e?notebookModel(e):null};AudioDeck.unlock=()=>{};
  p=newPilot('classic');Object.assign(p,{chapter:5,port:pumpPort,system:'Leeds',senetSheltered:true,senetPanels:'delivered',mission:null,
   havenStone:{evidence:'${evidence}'},quayBreakfast:{choice:'baker',note:'Paid the baker.',reply:'Eight hot pies.'}});
  recordObservation('artifact','kez-stone','Kez Marr’s stone','Examined at Beckford');
  const other=JSON.stringify(['artifact','kez-stone']),copy=JSON.stringify(['artifact',lastCarLog.id]);
  beginStoryInterval();spawnLocal();stationPage('concourse');
  const goalBefore=p.storyWork.target,cashBefore=p.credits;
  doAction('lastcar:open');doAction('lastcar:1');`);
 assert.ok(run("!p.lastCar&&!p.notebook[copy]&&page==='station'&&!lastCarPost()"));
 run("doAction('pantry:file')");
 return run;
}

test('the Azure Coast concourse leads with Hasumi’s next step above a matched waybill',()=>{
 const run=lastCarPilot('ladder');
 assert.match(run('lastCarPost()'),/pick out the last car/);
 run(`doAction('lastcar:open');doAction('lastcar:1');
  Object.assign(p,{chapter:7,rank:13,port:'Kyushu',system:'Kyushu',azureSurvey:1,metHasumi:true,
   storyWork:{chapter:7,target:pilotWorth()+36000}});
  save();startPilot('classic')`);
 const html=run('ui.innerHTML');
 assert.match(html,/Earn 36,000 cr more[\s\S]*Visit dispatch[\s\S]*You found the waybill for Lift 04[\s\S]*Who gets the original/);
 assert.doesNotMatch(html,/pick out the last car/);
 assert.equal(html.match(/>Visit dispatch</g)?.length,1);
 run("doAction('lastcar:open')");
 assert.ok(run("notebookChoice===copy&&lastCarContents().includes('lastcar:crew')&&!p.lastCar.sent"));
 run("p.credits+=36000;stationPage('concourse')");
 assert.doesNotMatch(run('ui.innerHTML'),/cobalt-desk/);
});

for(const evidence of ['ticket','ladder'])for(const recipient of ['family','crew']){
 test('Haven lift record · '+evidence+' to '+recipient+' survives reload and a change of port',()=>{
  const run=lastCarPilot(evidence);
  run("doAction('lastcar:open');doAction('lastcar:crew');doAction('lastcar:turn');");
  assert.ok(run("!p.lastCar&&page==='notebook'&&notebookChoice===JSON.stringify(['artifact',lastCarEvidence()])"));
  if(evidence==='ticket'){
   run("doAction('lastcar:1');doAction('lastcar:0')");
   assert.ok(run("!p.lastCar&&lastCarContents().includes('Turn the ticket over')"));
   run("counter.heading=Math.PI;counter.tilt=0;readTicketStamp()");
  }else assert.ok(run("!p.havenStone.readStamp&&!p.notebook[JSON.stringify(['artifact','kez-ticket'])]&&notebookChoice===other"));
  run("doAction('lastcar:bogus');doAction('lastcar:0');doAction('lastcar:0');startPilot('classic');doAction('lastcar:open');");
  assert.ok(run("p.lastCar.rejected.length===1&&lastCarContents().includes('Ruled out')&&!p.lastCar.matched"));
  run("doAction('lastcar:2');doAction('lastcar:1');doAction('lastcar:0');");
  assert.ok(run("p.lastCar.matched&&!p.lastCar.sent&&notebookChoice===copy&&p.notebook[copy]&&counter.view.mesh===Landmarks.havenBrakeLog()"));
  run("startPilot('classic');doAction('lastcar:open');doAction('lastcar:"+recipient+"');doAction('lastcar:family');doAction('lastcar:crew');startPilot('classic')");
  assert.equal(run("p.lastCar.sent"),recipient);
  assert.ok(run("!availablePortReports().some(r=>r.id==='fourth-lift')"));
  run("receiveTobinPost(pumpPort);const early=!!p.lastCar.reply;receiveTobinPost('Leeds');receiveTobinPost('Leeds');");
  assert.ok(run("!early&&lastCarPost().includes('lastcar:file')&&p.log.filter(s=>s.includes('The last car · Tobin Hobbs')).length===1"));
  assert.match(run("p.lastCar.reply"),recipient==='crew'?/abandoned post/:/school reports/);
  run("doAction('lastcar:file');startPilot('classic');notebookGroup='artifact';notebookChoice=copy;openPage('notebook')");
  assert.ok(run("!lastCarPost()&&p.lastCar.read&&lastCarContents().includes(p.lastCar.reply)&&p.credits===cashBefore&&p.storyWork.target===goalBefore&&!p.quillProof&&!p.mission"));
  run("doAction('lastcar:answer');doAction('lastcar:answer');startPilot('classic');stationPage('news');doAction('readnews:fourth-lift');doAction('clipnews:fourth-lift');doAction('clipnews:fourth-lift');");
  assert.ok(run("p.lastCar.answered&&p.newsClips.filter(id=>id==='fourth-lift').length===1&&p.log.filter(s=>s.includes(lastCarStatement())).length===1"));
  assert.match(run("clippingArchive()"),recipient==='crew'?/withdraw that account/:/father and daughter/);
  assert.match(run('lastCarStatement()'),recipient==='crew'?/stood the whole way/:evidence==='ticket'?/rubbing/:/bent rung/);
 });
}
test('Tobin can wait in the notebook and the investigation cannot borrow the other witness',()=>{
 const run=lastCarPilot('ladder');
 run("doAction('lastcar:later');doAction('lastcar:open');startPilot('classic')");
 assert.ok(run("!lastCarPost()&&page==='station'&&p.lastCar.later"));
 run("notebookGroup='artifact';notebookChoice=other;openPage('notebook');const visible=ui.innerHTML.includes('lastcar:1');notebookChoice=copy;doAction('lastcar:1');");
 assert.ok(run("visible&&!p.lastCar.matched"));
 run("notebookChoice=other;doAction('lastcar:1');doAction('lastcar:family');startPilot('classic')");
 assert.ok(run("p.lastCar.sent==='family'&&Object.values(p.notebook).filter(e=>e.id===lastCarLog.id).length===1"));
});
