// Start at the normal gate exit of the surveyed Sunward crossing. No further
// staging. Follow the lighter with the receiver button and answer Milo live.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function rellReceiver(play){
 const read=play.evaluate,press=paperControl(play),keep=process.env.RELL==='keep';
 const checkpoint=async name=>{
  const pilot=await read("JSON.parse(localStorage.getItem(slotKey('classic')))");
  await writeFile(play.output+'/'+name+'.json',JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 if(process.env.RELL_PILOT)await play.loadSave(process.env.RELL_PILOT);
 else await read(`(()=>{
  p=newPilot('classic');Object.assign(p,{chapter:2,copperSurvey:1,system:'California',port:null,rank:5});
  p.mission={source:'story',index:2,step:1,n:0,system:p.system,willardRevision:6};
  spawnLocal();enterFlight();placeWitnessArrival('New York');save();return true;
 })()`);
 await play.waitFor("!!document.querySelector('[data-action=\"rell:join\"]')?.offsetWidth",7000);
 await checkpoint('gate');await play.shot('hail');
 assert.ok(await read("!document.querySelector('#toast.show')?.checkVisibility({visibilityProperty:true})"));
 assert.ok(await read(`(()=>{
  const call=document.querySelector('#rell-link').getBoundingClientRect();
  const radio=document.querySelector('#ui>.comms:not(.hidden)')?.getBoundingClientRect();
  return !radio||call.bottom<=radio.top||call.top>=radio.bottom||call.right<=radio.left||call.left>=radio.right;
 })()`),'The join switch covers the civilian channel');
 await press('rell:join');
 await read(`(()=>{
   const frame=renderFlightFrame;
   window.followCheck={frames:0,clear:0,min:Infinity,names:0,blocked:0};
   const draw=projectedText;
   projectedText=function(g,text,x,y,outline){
    draw(g,text,x,y,outline);
    if(!String(text).includes('Milo Rell')||!witnessAssignment()?.witness?.link?.seal)return;
    const call=document.querySelector('#ui>#rell-link:not([hidden])');
    if(!call)return;
    const b=call.getBoundingClientRect(),a=g.measureText(text),m=g.getTransform();
    const corners=[x-a.actualBoundingBoxLeft,x+a.actualBoundingBoxRight].flatMap(u=>
     [y-a.actualBoundingBoxAscent,y+a.actualBoundingBoxDescent].map(v=>m.transformPoint({x:u,y:v})));
    const xs=corners.map(q=>q.x*innerWidth/g.canvas.width),ys=corners.map(q=>q.y*innerHeight/g.canvas.height);
    followCheck.names++;
    if(Math.min(...xs)<b.right&&Math.max(...xs)>b.left&&Math.min(...ys)<b.bottom&&Math.max(...ys)>b.top)followCheck.blocked++;
   };
   renderFlightFrame=function(...args){
    frame.apply(this,args);
    const ship=witnessShip('lighter'),s=witnessAssignment()?.witness;
    if(!ship||!s?.link||s.ending)return;
    followCheck.min=Math.min(followCheck.min,dist(flight.pos,ship.pos));
    if(!s.link.seal)return;
    const w=innerWidth,h=innerHeight,clear=windshieldBox(w,h,pilotPlateFrame(w,h)),q=renderer.project(ship.pos);
    followCheck.frames++;
    if(q.z>0&&clear?.(q.x*w,q.y*h,24,14))followCheck.clear++;
   };
 })()`);
 await play.waitFor("witnessState().link?.seconds>1",19000);
 await play.shot('copy');
 await play.waitFor("!!witnessState().link?.seal",15000);
 const seal=await read('witnessState().link.seal');
 await checkpoint('sealed');await play.shot('hold');
 await play.waitFor("!!document.querySelector('[data-rell-clock]')",54000);
 await play.wait(1300);await play.shot('reply');
 const remaining='witnessCallEnd(witnessState())-witnessState().age';
 const time=await read(remaining);
 play.note('Time to answer '+time);
 const check=await read('followCheck');
 play.note(JSON.stringify(check));
 assert.ok(check.frames>100&&check.clear>.9*check.frames&&check.min>20);
 assert.equal(check.blocked,0);
 if(play.width<1000)assert.ok(check.names>10);
 if(process.env.RELL_RESUME){
  await read('save();true');
  const saved=await checkpoint('answer');
  await play.loadSave(saved);
  await play.waitFor("!!document.querySelector('[data-rell-clock]')",4000);
  const left=await read(remaining);play.note('Time after reload '+left);
  assert.ok(left<=time+.1&&left>0);
  await play.shot('resumed');
 }
 await press(keep?'rell:keep':'rell:file');
 await play.waitFor('!!witnessState().link.'+(keep?'private':'filed'),3000);
 await play.shot('decided');
 await play.waitFor('!!p.sunwardWitness',42000);
 assert.equal(await read('p.sunwardWitness'),keep?'silence':'saved');
 assert.equal(await read(keep?'p.rellCopy':'p.rellReceipt?.seal'),seal);
 await play.shot('outcome');await checkpoint('closed');
 play.assertNoErrors();
}
