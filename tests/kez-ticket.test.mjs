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
