// Start a Free Flight pilot at the counter or supply a pilot at any leg.
// The two flights and return use Nav, with the actual glass panel at the bar.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {paperControl} from './kez-ticket.mjs';
export default async function lastOrders(play){
 const read=play.evaluate,press=paperControl(play);
 async function rotatePlayer(){
  const clocks=()=>read(`[counter.view.rig.phase,
   document.querySelector('.glass-player').getAnimations({subtree:true}).find(a=>a.animationName==='glass-head').currentTime]`);
  const before=await clocks();
  await play.phoneScreen(play.height,play.width);
  await play.waitFor('turningPhone');await play.wait(180);
  const held=await clocks();
  await play.shot('held');await play.wait(900);
  assert.deepEqual(await clocks(),held);
  await play.phoneScreen(play.width,play.height,true);
  await play.waitFor("!turningPhone&&screen.orientation.angle===270");
  await play.wait(420);
  const after=await clocks();
  play.note('Disc and playback head '+JSON.stringify({before,held,after}));
  const angularMs=(after[0]-before[0])*1000/(Math.PI*.95);
  assert.ok(after[1]>held[1]&&angularMs>200&&Math.abs(angularMs-(after[1]-before[1]))<150);
  await play.shot('resumed');
 }
 const checkPlayer=async()=>{
  if(!process.env.ROOK_PHONE)return;
  // A successful tap alone is insufficient. Scrolling one control into
  // view used to push the other recording behind the station tabs.
  const hidden=await read(`(()=>{
   const box=document.querySelector('.glass-desk .glass-player');
   return [...box.querySelectorAll('span,.glass-roll,button')].filter(e=>{
    const r=e.getBoundingClientRect();
    if(e.matches('button')&&(r.width<44||r.height<44))return true;
    return [r.left+3,r.right-3].some(x=>[r.top+3,r.bottom-3].some(y=>!e.contains(document.elementFromPoint(x,y))));
   }).map(e=>e.dataset.action||e.textContent||e.className);
  })()`);
  assert.deepEqual(hidden,[],'Clipped mixer labels, tracks or touch controls '+hidden.join(', '));
 };
 async function touchCommand(action){
  // Phones can also have an offscreen target panel. Only send a finger
  // to a control whose center really receives the contact in the cockpit.
  const point=await read(`(()=>{
   const center=phoneDisplay()&&flight.view==='cockpit';
   for(const b of document.querySelectorAll((center?'.deck-center ':'')+'[data-action="${action}"]:enabled')){
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    if(center&&(r.width<44||r.height<44||![-21,21].every(d=>b.contains(document.elementFromPoint(x,y+d)))))continue;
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
 // A deliberately staged queue. Keep the pilot and port from the
 // two-scan save and send two local ships through the real berth first.
 if(process.env.STAGE_QUEUE){
  assert.ok(await read("mode==='flight'&&!orderMissing().length"));
  await read(`(()=>{
   const port=laneRoutePort('Freeport 9'),entry=navigationPoint(port);
   manualFlight(false);
   Object.assign(flight,{pos:V.add(entry,[34,0,0]),vel:[0,0,0],speed:0,yaw:0,pitch:0,roll:0,controlBank:0,
    direction:V.basis(0,0,0),cam:null,throttle:0,cruise:false,charge:0});
   for(let i=0;i<2;i++){
    const ship=add('traffic',['Hollow ferry','Relay tug'][i],V.add(entry,[-45-i*60,25,-65]),{r:6,model:0,vel:[0,0,15],faction:'Zoners'});
    ship.routeDestination=port.id;startNpcPortVisit(ship,port);
   }
   return true;
  })()`);
  play.note('Staged two ships for clearance review');
 }
 // Staged fit check only. Rewind the recorder flag on a disposable copy
 // of a real scan save, retaining the ship, its position and the wreck.
 if(process.env.CHECK_RECEIVER){
  const key=await read("p.lastOrders.east?'east':'south'");
  assert.equal(await read('orderMissing().length'),1);
  await read(`delete p.lastOrders.${key};focusId=orderHull(orderTracks.find(t=>t.key==='${key}')).id;true`);
  for(const state of ['scan','backup','deadline','all']){
   await read(`p.projectorIntegrity=${state==='backup'||state==='all'?0:1};true`);
   if(state==='deadline')await read(`(()=>{
    const issuer='Freeport 9';
    p.mission={source:'job',step:2,n:0,system:p.system,def:{title:'Priority courier',reward:2750,
      steps:courierSteps(1,p.system,issuer,p.system,issuer,'sailing-clock')}};
    Object.assign(courierState(),{remaining:72,aboard:true});showHUD();
    return true;
   })()`);
   await play.wait(550);await play.shot(state);
   const boxes=await read(`[...ui.querySelectorAll('.deck-center :is(.console-open,.console-sensor,.courier-clock)')].filter(b=>b.offsetWidth).map(b=>{
    const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;
    const clear=[-21,0,21].every(d=>b.contains(document.elementFromPoint(x,y+d))&&b.contains(document.elementFromPoint(x+d,y)));
    return [b.dataset.action,Math.floor(r.width),Math.floor(r.height),clear];
   })`);
   play.note(state+' '+JSON.stringify(boxes));
   assert.ok(boxes.some(b=>b[0]==='sensorcmd:KeyO')&&boxes.some(b=>b[0]==='console:Helm'));
   if(state==='backup')assert.ok(boxes.some(b=>b[0]==='console:Target'));
   if(state==='deadline'||state==='all')assert.ok(boxes.length>=3);
   assert.ok(boxes.every(([,w,h,clear])=>w>=44&&h>=44&&clear));
  }
  await touchCommand('sensorcmd:KeyO');
  await play.waitFor('p.lastOrders.'+key);
  assert.ok(await read("p.mission.courier.aboard&&p.mission.courier.remaining>0"));
  play.assertNoErrors();return;
 }
 if(!await read('!!p.lastOrders')){
  await atDesk();await snapshot('offer');await press('glass:take');await snapshot('accepted');
 }
 const leg=async key=>{
  let inbound=false,heldAt=null,followed=false,cleared=false;
  const positions=new Set();
  await play.waitFor("mode==='flight'&&!transit&&!warp&&!flight.sequence",45000);
  if(await read("!flight.consolePage"))await press('console:Helm');
  await press('console:Nav');await play.shot(key+'-nav');await press('glass:'+key);
  for(let i=0;i<340;i++){
   const state=await read("[mode,p.port,Math.round(p.hull),flight.autoMode,target()?.name,Math.round(dist(flight.pos,target()?.pos||flight.pos)),orderScanTrack(target())?.key,!!transit,Math.round(simTime)]");
   if(i%5===0)play.note(key+' '+JSON.stringify(state));
   if((process.env.BERTH_CHECK||process.env.STAGE_QUEUE)&&key==='bar'&&state[0]==='flight'&&state[5]<1000){
    const info=await read(`({
     speed:Math.round(flight.speed),step:flight.portRequest,queue:pilotBerthQueue(),
     wait:flight.dockingWait,yieldTo:getE(flight.trafficHold)?.name,
     traffic:world.filter(e=>e.npcPort?.port===target()?.id&&!e.dead)
      .map(e=>[e.name,e.npcPort.phase,e.npcPort.ticket,Math.round(e.npcPort.age)]),
     caption:pilotHoldCaption()?.full
    })`);
    play.note('Inbound '+state[8]+'s '+state[5]+'m '+JSON.stringify(info));
    if(process.env.STAGE_QUEUE&&info.queue?.ship){
     const n=info.queue.ahead;
     assert.ok(info.caption.includes(n+' AHEAD')&&info.caption.includes(info.queue.ship));
     if(!positions.has(n)){
      positions.add(n);await play.shot('queue-'+n);
      if(n===2&&process.env.TAP){
       await play.phoneScreen(play.height,play.width);
       await play.waitFor('turningPhone');
       const clock=()=>read('JSON.stringify([simTime,flight.portRequest,pilotBerthQueue()])');
       const paused=await clock();await play.wait(850);assert.equal(await clock(),paused);
       await play.phoneScreen(play.width,play.height,true);await play.waitFor('!turningPhone');
      }
     }
    }else if(!inbound){inbound=true;await play.shot('inbound')}
    if(!process.env.STAGE_QUEUE&&(info.wait||info.yieldTo||info.speed<3)){
     if(heldAt===null){heldAt=state[8];await play.shot('held')}
     else if(!followed&&state[8]-heldAt>=5){followed=true;await play.shot('waiting')}
    }
   }
   if(process.env.STAGE_QUEUE&&state[0]==='approach'&&!cleared){
    assert.ok(await read('!pilotHoldCaption()&&!flight.dockingWait'));
    await play.shot('cleared');cleared=true;
   }
   if(state[0]==='station'){
    if(process.env.STAGE_QUEUE){
     assert.deepEqual([...positions],[2,1]);
     assert.ok(cleared);
     assert.ok(await read('!pilotHoldCaption()&&!flight.dockingWait'));
    }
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
 if(process.env.ONE_GLASS){
  assert.equal(await read('orderMissing().length'),1);
  const track=await read("p.lastOrders.east?'east':'south'");
  const check=async()=>{
   await atDesk();
   assert.equal(await read('orderStage()'),track==='east'?'first':'second');
   assert.equal(await read('ui.querySelectorAll(".glass-roll").length'),1);
   assert.ok(await read('!ui.querySelector(\'[data-action="glass:set"]\')'));
   assert.deepEqual(await funds(),before);
  };
  if(!await read('p.port'))await leg('bar');
  await check();
  await snapshot('one-glass');
  await press('glass:play');
  await play.wait(1350);
  assert.ok(await read('counter.view.rig.phase>0'));
  await play.shot('solo');await checkPlayer();await press('glass:stop');
  await play.loadSave(play.output+'/one-glass.json');
  await check();
  await play.shot('returned');
  await press('glass:back');await press('launch');
  await play.waitFor("mode==='flight'&&!flight.sequence",45000);
  await press('console:Helm');await press('console:Nav');
  assert.deepEqual(await read("orderRoute()"),[track==='south'?'east':'south','bar']);
  await play.shot('remaining');
  play.assertNoErrors();return;
 }
 if(await read('orderMissing().length>0||!p.port')){
  if(await read("mode==='station'"))await press('launch');
  for(const key of process.env.SOUTH_FIRST?['south','east']:['east','south']){
   if(!await read('p.lastOrders.'+key))await leg(key);
  }
  await leg('bar');await play.wait(1000);
 }
 await atDesk();await snapshot('desk');
 if(process.env.BERTH_CHECK||process.env.STAGE_QUEUE){play.assertNoErrors();return}
 await press('glass:voice');
 const voice="VoiceBank.key(lastOrdersLines[orderStage()],'Oren Pell')";
 await play.waitFor('AudioDeck.recordedTime('+voice+')>.08');
 if(!await read('p.lastOrders.mixed')){
  await press('glass:set');assert.ok(await read('p.lastOrders.miss'));
  await press('glass:play');await play.wait(2150);await play.shot('unmatched');await checkPlayer();
  if(process.env.TURN_PLAYER){await rotatePlayer();await checkPlayer()}
  await press('glass:stop');
  for(let i=0;i<4;i++)await press('glass:early');
  await press('glass:set');await play.shot('early');await checkPlayer();
  assert.ok(await read("document.querySelector('.glass-player [role=status]').textContent.includes('Later')"));
  await press('glass:late');await checkPlayer();
  await snapshot('matched');await press('glass:set');
 }
 assert.ok(await read('p.lastOrders.mixed'));
 const time=process.env.SOUTH_FIRST?'close':'dawn';
 if(!await read('p.lastOrders.ending'))await press('glass:'+time);
 assert.equal(await read('p.lastOrders.ending'),time);
 await snapshot(time);
 await press('glass:play');await play.wait(1550);await play.shot('duet');
 await checkPlayer();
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
