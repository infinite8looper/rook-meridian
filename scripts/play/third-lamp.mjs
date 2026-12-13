// Fly both bearings from the actual ferry bar. Intermediate pilot copies
// allow inspection of each contact without replaying the other leg.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';

export default async function lamps(play){
 const read=play.evaluate,press=paperControl(play);
 await play.loadSave(process.env.AMBER_PILOT);
 const snapshot=async label=>{
  const frame=await play.shot(label);
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(frame.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const control=async action=>{
  const selector='[data-action="'+action+'"]';
  await play.waitFor('!!document.querySelector('+JSON.stringify(selector)+')?.offsetWidth',5000);
  await play.clickSelector(selector);await play.wait(320);
 };
 const ready=()=>play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
 const go=async key=>{
  await ready();
  await control('console:Helm');await control('console:Nav');
  await play.shot(key+'-nav');await control('lamplog:'+key);
  for(let n=0;n<180;n++){
   const state=await read(`[mode,p.port,p.hull,flight.autoMode,target()?.name,Math.round(dist(flight.pos,target()?.pos||flight.pos)),lampScanKey(target()),!!transit]`);
   if(n%5===0)play.note(JSON.stringify(state));
   if(state[0]==='station'){
    assert.equal(key,'willow');assert.equal(state[1],'Tsushima Depot');return;
   }
   assert.ok(['flight','approach'].includes(state[0]),'Flight interrupted '+state);
   if(state[6]===key&&state[5]<630&&!state[7]){
    await play.shot(key+'-receiver');
    if(process.env.TAP)await control('sensorcmd:KeyO');else await play.tap('KeyO');
    await play.waitFor('p.thirdLamp.'+key);
    await snapshot(key);return;
   }
   if(n===4)await play.shot(key+'-outbound');
   await play.wait(2500);
  }
  assert.fail('No arrival at '+key);
 };
 const before=await read('[p.credits,p.cargo,p.contracts,p.tideBook]');
 if(!await read('!!p.thirdLamp')){
  await press('dock:bar');await play.shot('offer');await press('lamplog:take');await snapshot('accepted');
 }
 if(await read("mode==='station'"))await press('launch');
 for(const key of process.env.WEST_FIRST?['tender','escort']:['escort','tender']){
  if(!await read('p.thirdLamp.'+key))await go(key);
 }
 await go('willow');await play.wait(1200);await press('dock:bar');
 await play.waitFor("!!document.querySelector('.lamp-rockers')");
 await snapshot('return');
 assert.deepEqual(await read('[p.credits,p.cargo,p.contracts,p.tideBook]'),before);
 play.assertNoErrors();
}
