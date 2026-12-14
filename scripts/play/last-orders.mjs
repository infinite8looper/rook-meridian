// Start a Free Flight pilot at the counter or supply a pilot at any leg.
// The two flights and return use Nav, with the actual glass panel at the bar.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
export default async function lastOrders(play){
 const read=play.evaluate,press=paperControl(play);
 async function touchCommand(action){
  // Portrait also has the full offscreen target panel. Only send a finger
  // to a control whose center really receives the contact in the cockpit.
  const point=await read(`(()=>{
   for(const b of document.querySelectorAll('[data-action="${action}"]:enabled')){
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(r.width&&b.contains(document.elementFromPoint(x,y)))return [x,y];
   }
  })()`);
  assert.ok(point,'No available button for '+action);
  await play.touch(...point);await play.wait(210);
 }
 const snapshot=async label=>{
  const frame=await play.shot(label);
  const pilot=await read('JSON.parse(localStorage.getItem(slotKey(p.slot)))');
  await writeFile(frame.replace(/\.png$/,'.json'),JSON.stringify({format:'rook-meridian-pilot-3',pilot}));
 };
 const atDesk=async()=>{
  if(!await read("lastPortTab==='bar'"))await press('dock:bar');
  if(!await read("ordersAtBar()"))await press('talkresident:ew0401_fix_bartender');
  if(!await read("!!residentVisit().glasses"))await press('glass:ask');
  await play.waitFor("!!document.querySelector('.glass-desk')");
 };
 await play.loadSave(process.env.ORDER_PILOT||await read("Object.assign(newPilot('free'),{system:'Omicron Theta',port:'Freeport 9',thetaPatrolChart:1,visited:['New York','Omicron Theta'],hullRegistry:3})"));
 const funds=()=>read('[p.credits,p.cargo,p.contracts,p.mission?.def?.key]');
 const before=await funds();
 if(!await read('!!p.lastOrders')){
  await atDesk();await snapshot('offer');await press('glass:take');await snapshot('accepted');
 }
 const leg=async key=>{
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
  if(await read("!flight.consolePage"))await press('console:Helm');
  await press('console:Nav');await play.shot(key+'-nav');await press('glass:'+key);
  for(let i=0;i<340;i++){
   const state=await read("[mode,p.port,Math.round(p.hull),flight.autoMode,target()?.name,Math.round(dist(flight.pos,target()?.pos||flight.pos)),orderScanTrack(target())?.key,!!transit,Math.round(simTime)]");
   if(i%5===0)play.note(key+' '+JSON.stringify(state));
   if(state[0]==='station'){
    assert.equal(key,'bar');assert.equal(state[1],'Freeport 9');return;
   }
   assert.ok(['flight','approach'].includes(state[0]),'Flight interrupted '+state);
   if(state[0]==='flight'&&await read("p.hull<maxHull()*.49&&p.bots>0")){
    if(process.env.TAP){
     await press('console:Helm');await press('console:Combat');await press('flightcmd:KeyG');await press('console:close');
    }else await play.tap('KeyG');
    play.note('Nanobots · remaining '+await read('p.bots'));
   }
   if(state[6]===key&&state[5]<630&&!state[7]){
    await play.shot(key+'-receiver');
    if(process.env.TAP)await touchCommand('sensorcmd:KeyO');else await play.tap('KeyO');
    await play.waitFor('p.lastOrders.'+key);
    await snapshot(key);return;
   }
   await play.wait(1200);
  }
  assert.fail('No arrival at '+key);
 };
 if(await read('orderMissing().length>0||!p.port')){
  if(await read("mode==='station'"))await press('launch');
  for(const key of process.env.SOUTH_FIRST?['south','east']:['east','south']){
   if(!await read('p.lastOrders.'+key))await leg(key);
  }
  await leg('bar');await play.wait(1000);
 }
 await atDesk();await snapshot('desk');
 await press('glass:voice');
 const voice="VoiceBank.key(lastOrdersLines[orderStage()],'Oren Pell')";
 await play.waitFor('AudioDeck.recordedTime('+voice+')>.08');
 if(!await read('p.lastOrders.mixed')){
  await press('glass:set');assert.ok(await read('p.lastOrders.miss'));
  await press('glass:play');await play.wait(2150);await play.shot('unmatched');await press('glass:stop');
  for(let i=0;i<3;i++)await press('glass:early');
  await snapshot('matched');await press('glass:set');
 }
 assert.ok(await read('p.lastOrders.mixed'));
 const time=process.env.SOUTH_FIRST?'close':'dawn';
 if(!await read('p.lastOrders.ending'))await press('glass:'+time);
 assert.equal(await read('p.lastOrders.ending'),time);
 await snapshot(time);
 await press('glass:play');await play.wait(1550);await play.shot('duet');
 assert.ok(await read('counter.view.rig.phase>0'));
 await press('glass:back');assert.deepEqual(await funds(),before);
 await press('log');await press('notebook');await press('bookgroup:artifact');
 const i=await read('notebookRows.findIndex(([,e])=>e.id===glassDeckId)');
 assert.ok(i>=0);await press('bookentry:'+i);await press('glass:play');
 await play.wait(860);
 assert.ok(await read('counter.view.rig.phase>0'));
 await play.shot('player');await press('glass:stop');
 assert.ok(await read('counter.view.rig.started==null'));
 await press('back');await press('back');assert.deepEqual(await funds(),before);
 if(process.env.ENCORE){
  await press('launch');await play.waitFor("mode==='flight'&&!flight.sequence",45000);
  const berth=await read("laneRoutePort('Freeport 9').id");
  await play.tap('KeyM');await play.waitFor("page==='map'");
  await press('navlevel:local');
  if(!await read("document.querySelector('#chartDirectory').open"))await play.clickSelector('#chartDirectory summary');
  await press('navcontact:'+berth);await press('lanedock:'+berth);
  await play.waitFor("mode==='station'&&atQuietHollow()",75000);
  await atDesk();await play.waitFor('AudioDeck.recordedTime('+voice+')>.08');
  assert.equal(await read('orderStage()'),time==='dawn'?'harvest':'night');
  await snapshot('encore');await press('glass:back');await press('dock:news');
  await press('clipnews:glass-'+time);
  assert.ok(await read("p.newsClips.includes('glass-"+time+"')"));
  await snapshot('news');
 }
 play.assertNoErrors();
}
