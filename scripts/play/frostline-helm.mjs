// One surveyed start for manual flight. The convoy pilot comes straight
// from the campaign. All steering after setup uses the pilot's controls.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {gotoSystem,placePlayer} from './staging.mjs';

export default async function helm(play){
 const formation=process.env.MODE==='wing',samples=[];
 await play.stage(()=>{prefs.difficulty='Ace';cfg()});
 const record=async name=>{
  const pilot=await play.stage(()=>{save();return JSON.parse(localStorage.getItem(slotKey(p.slot)))});
  await writeFile(join(play.output,name+'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
  return pilot;
 };
 const sample=async()=>{
  const row=await play.stage(()=>{
   const local=frostlineMinefieldPoint(flight.pos),s=p.mission?.expeditionState,lane=frostlineLaneReading();
   return {time:+simTime.toFixed(3),mode,difficulty:prefs.difficulty,phase:s?.phase,
    at:frostlinePassageFrame(local).map(Math.round),pitch:+flight.pitch.toFixed(3),rise:Math.round(flight.vel[1]),
    auto:flight.autoMode,leader:getE(flight.auto)?.name,focus:getE(focusId)?.name,
    risk:insideFrostlineMines(local),bank:flight.controlBank,cue:lane?.label,seconds:lane?.seconds};
  });
  samples.push(row);
  if(samples.length===1||samples.length%15===0)console.log(JSON.stringify(row));
  assert.equal(row.difficulty,'Ace');
  assert.equal(row.mode,'flight');
  assert.ok(!row.risk,JSON.stringify(row));
  return row;
 };
 try{
  if(formation){
   await play.loadSave(process.env.AMBER_PILOT);
   const joined=row=>row.auto==='formation'&&row.leader==='CNS Greyfin';
   assert.ok(joined(await sample()));await play.shot('wing');
   let rejoined=false,reloaded=false,arrived=false;
   for(let i=0;i<400;i++){
    const row=await sample();
    if(row.phase!=='fence'){arrived=row.phase==='prototypes';break}
    assert.ok(joined(row),JSON.stringify(row));
    if(!rejoined&&row.at[2]<8100){
     const id=await play.evaluate('expeditionShip("strider").id');
     await play.tap('KeyL');await play.waitFor("page==='contacts'");
     await play.clickSelector('[data-action="contact:'+id+'"]');
     await play.clickSelector('[data-action="lock:'+id+'"]');
     await play.waitFor("mode==='flight'");
     await play.tap('F4');await play.waitFor('!flight.auto',1500);
     await play.wait(650);await sample();
     await play.tap('F4');await play.waitFor("flight.autoMode==='formation'",1800);
     rejoined=true;
    }else if(!reloaded&&row.at[2]<5700){
     const pilot=await record('crossing');
     await play.loadSave(pilot);
     assert.ok(joined(await sample()));
     await play.shot('resumed');reloaded=true;
    }
    await play.wait(125);
   }
   assert.ok(rejoined&&reloaded&&arrived);
  }else{
   await play.freeFlight();await gotoSystem(play,'New York');
   const start=await play.stage(()=>{
    const axis=V.sub(frostlineLanePoint(0),frostlineLanePoint(9000));
    focusId=laneRoutePort('gate:Alaska').id;
    return {pos:frostlineLanePoint(6500),yaw:Math.atan2(axis[0],axis[2]),pitch:0,speed:165,throttle:1};
   });
   await placePlayer(play,start);await play.wait(1100);
   await sample();await record('lane');await play.shot('aligned');
   const sign=process.env.FLOOR?-1:1;
   const climb=sign>0?'ArrowUp':'ArrowDown',correct=sign>0?'ArrowDown':'ArrowUp';
   await play.keyDown(climb);
   await play.waitFor(sign+'*flight.pitch>.55',3500,15);
   await play.keyUp(climb);
   if(process.env.TURN){
    await play.waitFor('(625-Math.abs(frostlineMinefieldPoint(flight.pos)[1]))<2.14*Math.abs(flight.vel[1])',20000,15);
    await play.keyDown('ArrowRight');
   }
   await play.waitFor("frostlineLaneReading()?.label.includes('TO EDGE')",20000,20);
   const warn=await sample();console.log('warning',JSON.stringify(warn));
   assert.ok(warn.seconds>1.8&&warn.seconds<=2);
   assert.ok(Math.abs(warn.seconds-(625-Math.abs(warn.at[1]))/Math.abs(warn.rise))<.06);
   const edge=await record('edge');
   await play.shot('drift');
   if(process.env.TURN){
    assert.ok(Math.abs(warn.bank)>.1);
    await play.wait(300);await play.shot('bank');await sample();
    await play.keyUp('ArrowRight');
   }
   if(process.env.RESTORE){
    await play.loadSave(edge);
    const resumed=await sample();
    assert.match(resumed.cue,/TO EDGE/);
    assert.equal(resumed.focus,warn.focus);
    assert.ok(resumed.seconds<=warn.seconds);
    await play.shot('resumed');
   }
   await play.keyDown(correct);await play.waitFor(sign+'*flight.pitch<-.12',3500,15);
   await play.keyUp(correct);
   for(let i=0;i<50;i++){
    const row=await sample();
    if(sign*row.rise<0&&!row.cue?.includes('TO EDGE'))break;
    await play.wait(40);
   }
   assert.ok(sign*samples.at(-1).rise<0);
   assert.match(samples.at(-1).cue,/CLEAR/);
   await play.shot('recover');
  }
 }finally{
  await writeFile(join(play.output,'course.json'),JSON.stringify(samples,null,1));
 }
}
