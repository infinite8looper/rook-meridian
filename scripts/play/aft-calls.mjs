// Stage a cargo inspection, Milo's crossing or the Copper Reach hails. The real mission,
// traffic, receiver, panel input, rear view and projector run after setup.
import assert from 'node:assert/strict';
import {measureAftInk} from './aft-ink.mjs';
import {paperControl} from './kez-ticket.mjs';

export default async function aftCalls(play){
 const read=play.evaluate,patrol=process.env.PATROL==='1',press=paperControl(play);
 const rell=process.env.RELL,keep=rell==='keep';
 await read(rell?`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:6};
  spawnLocal();enterFlight();updateWitness(.1);
  const ship=witnessShip('lighter'),near=()=>flight.pos=V.add(ship.pos,[0,120,0]);
  near();rellLinkAction('join');
  for(let i=0;i<650&&witnessState().heard<6;i++){near();updateRadio(.1);updateLocalWorld(.1)}
  if(!witnessState().link?.seal)throw Error('Missing seal');
  manualFlight();flight.vel=[0,0,0];flight.speed=flight.throttle=0;
  flight.pos=V.add(ship.pos,[0,0,120]);flight.yaw=0;flight.pitch=0;flight.roll=0;
  showHUD();return true;
 })()`:patrol?`(()=>{
  p=newPilot('classic');Object.assign(p,{system:'California',chapter:2,port:'Willard Research Station',copperSurvey:1,borderSurvey:1,passageStatement:'read'});
  p.mission={source:'story',index:2,step:5,system:p.system,n:0,willardRevision:6,passage:{stationOrders:true}};
  spawnLocal();finishLaunch();flight.pos=V.add(returnPorts().port.pos,[0,6501,0]);
  for(let i=0;i<280;i++){updateRadio(.1);updateSunwardFlight(.1)}
  leaveFlightBroadcast();flight.throttle=0;flight.speed=0;flight.vel=[0,0,0];showHUD();return true;
 })()`:`(()=>{
  p=newPilot('free');p.system='New York';spawnLocal();enterFlight();
  flight.throttle=0;p.cargo={Artifacts:3,Cardamine:2,Water:1};
  const random=Math.random;Math.random=()=>.15;
  try{for(let i=0;i<86;i++)updateFlight(.05)}finally{Math.random=random}
  showHUD();return true;
 })()`);
 await measureAftInk(play);
 await play.keyDown('KeyV');
 try{
  const id=patrol||rell?'#rell-link':'#policeDemand';
  await play.waitFor(`!!document.querySelector('#ui>${id}:not([hidden])')?.offsetWidth&&aftInk.calls>10`,6000);
  await play.wait(450);await play.shot('call');
  const overlaps=await read(`(()=>{
   const call=document.querySelector('${id}').getBoundingClientRect();
   return [...document.querySelectorAll('#ui>.comms:not(.hidden),#ui>.external-instruments>*,#ui>.obj,#ui>.hudtop,#ui>.tele,#ui>.maneuvers,#ui>.gear,#toast.show')].filter(el=>{
    if(!el.checkVisibility({visibilityProperty:true}))return false;
    const q=el.getBoundingClientRect();
    return q.width&&q.height&&q.left<call.right&&q.right>call.left&&q.top<call.bottom&&q.bottom>call.top;
   }).map(el=>el.className);
  })()`);
  assert.deepEqual(overlaps,[]);
  if(rell){
   const clock="parseInt(document.querySelector('[data-rell-clock]')?.textContent)";
   const before=await read(clock);
   assert.ok(before>1&&before<=10);
   await play.waitFor(clock+'<'+before,2300);
   await press(keep?'rell:keep':'rell:file');
   await play.waitFor('!!witnessState().link.'+(keep?'private':'filed'),4000);
  }else{
   await press(patrol?'sync:0':'police:drop');
   await play.waitFor(patrol?"!!patrolReceiver()?.clock?.readings?.[0]":"!p.cargo.Artifacts||!p.cargo.Cardamine",5000);
  }
  await play.shot('answer');
  const result=await read('aftInk');
  play.note(JSON.stringify({...result,names:Object.keys(result.names).length}));
  assert.ok(result.calls>10&&result.glass+result.shell>0);
  assert.equal(result.blocked,0);
 }finally{await play.keyUp('KeyV')}
 play.assertNoErrors();
}
