// The stages of scripts/phone/survey.mjs. A stage receives the survey context:
//   ev(expression), run(statements), shot(name), scrollShots(name), tap(selector), point(selector),
//   until(expression, ms), recipe(name), freeze(), thaw(), check(name, value), wait(ms), driver.
// Page state is staged by page script (synthesized). Every ctx.tap, driver.swipe and
// driver.touches is a touch the driver delivers, trusted where the engine allows it.
const families=['courier','fighter','hauler','scout'];
const dockedAt=(port='Manhattan',system='New York')=>
 `p=newPilot('free');Object.assign(p,{system:${JSON.stringify(system)},port:${JSON.stringify(port)},credits:90000});AudioDeck.setVoice(false);spawnLocal();stationPage('concourse');`;
const flying=(extra='')=>
 `p=newPilot('free');AudioDeck.setVoice(false);${extra}spawnLocal();enterFlight();flight.view='cockpit';flight.throttle=0;flight.vel=[0,0,0];radio=null;`;
const deckArt=`(()=>{const path=cockpitFit(ship()).path;Art.cache(path);return !!Art.image(path)})()`;
const center=selector=>`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`;

async function openConsole(ctx,page){
 const settled='flight.view!=="cockpit"||flight.consoleLean>=.98';
 if(!await ctx.ev('!!flight.consolePage'))await ctx.tap('[data-action="console:Helm"]');
 // The seat leans toward the glass. A finger aimed at a moving tab would miss it.
 await ctx.until(settled,6000);await ctx.wait(150);
 if(page!=='Helm')await ctx.tap('[data-action="console:'+page+'"]');
 await ctx.until(settled,6000);
 return ctx.ev('flight.consolePage');
}
async function closeConsole(ctx){
 if(await ctx.ev('!!flight.consolePage'))await ctx.tap('[data-action="console:close"]');
 await ctx.until('(flight.consoleLean||0)<=.02',5000);
}
async function recipeShot(ctx,name){
 await ctx.recipe(name);await ctx.shot();
}

const menus=[
 {id:'home',run:async ctx=>{await ctx.wait(900);await ctx.shot()}},
 {id:'campaigns',run:async ctx=>{await ctx.tap('[data-action="campaigns"]');await ctx.scrollShots()}},
 {id:'pilot-slots',run:async ctx=>{
  await ctx.run(dockedAt());
  await ctx.tap('[data-action="pause"]');await ctx.tap('[data-action="saves"]');
  for(const name of ['Hearth checkpoint before the long haul','Second pilot']){
   await ctx.run(`document.querySelector('#saveName').value=${JSON.stringify(name)}`);
   await ctx.tap('[data-action="savepilot"]');
  }
  ctx.check('savedPilots',await ctx.ev('namedPilotSaves().length'));
  await ctx.scrollShots();
 }},
 {id:'pause',run:async ctx=>{
  await ctx.tap('[data-action="slot:free"]');await ctx.until('mode==="flight"');await ctx.wait(600);
  await ctx.tap('[data-action="pause"]');ctx.check('paused',await ctx.ev('mode==="menu"&&page==="pause"'));
  await ctx.scrollShots();
 }},
 {id:'options',run:async ctx=>{await ctx.tap('[data-action="options"]');await ctx.scrollShots()}},
 {id:'manual',run:async ctx=>{await ctx.tap('[data-action="manual"]');await ctx.scrollShots()}},
 {id:'chart',run:async ctx=>{
  await ctx.run(flying());await ctx.wait(300);
  await ctx.tap('[data-action="map"]');await ctx.wait(500);await ctx.scrollShots('sector');
  await ctx.tap('[data-action="navlevel:local"]');await ctx.wait(500);await ctx.scrollShots('local');
  await ctx.tap('[data-action="navzoom:+"]');
  const chart=await ctx.ev(center('#chart'));
  await ctx.driver.tap(chart.x+chart.w*.2,chart.y-chart.h*.2);await ctx.wait(300);
  ctx.check('chartSelection',await ctx.ev('chart.selected??null'));await ctx.shot('local-picked');
 }},
 {id:'pilot-log',run:async ctx=>{
  await ctx.run(dockedAt());
  await ctx.tap('[data-action="log"]');await ctx.scrollShots();
 }}
].map(s=>({...s,group:'menus',item:1}));

const tabShot=(id,tab,after)=>({id,run:async ctx=>{
 await ctx.run(dockedAt());await ctx.wait(400);
 if(tab)await ctx.tap('[data-action="dock:'+tab+'"]');
 await ctx.wait(700);ctx.check('tab',await ctx.ev('lastPortTab'));
 await ctx.scrollShots();
 if(after)await after(ctx);
}});
const docked=[
 tabShot('port-concourse',null),
 tabShot('port-market','market',async ctx=>{
  await ctx.tap('[data-action^="pickware:"]',{index:2});await ctx.shot('picked');
  await ctx.tap('[data-action="lot:1"]');await ctx.tap('[data-action="transact"]');
  ctx.check('cargoBought',await ctx.ev('Object.values(p.cargo).reduce((a,b)=>a+b,0)'));await ctx.shot('bought');
 }),
 tabShot('port-ships','ships',async ctx=>{await ctx.tap('[data-action^="pickware:"]',{index:3});await ctx.wait(600);await ctx.shot('picked')}),
 tabShot('port-equipment','outfit',async ctx=>{
  await ctx.tap('[data-action^="pickware:"]',{index:1});await ctx.wait(400);await ctx.shot('picked');
  for(const tab of ['secondary','ammo','hardware','upgrades']){await ctx.tap('[data-action="armtab:'+tab+'"]');await ctx.wait(300);await ctx.shot(tab)}
 }),
 tabShot('port-dispatch','dispatch'),
 tabShot('port-news','news',async ctx=>{await ctx.tap('[data-action^="readnews:"]',{optional:true});await ctx.shot('read')}),
 tabShot('port-bar','bar'),
 {id:'port-repair',run:async ctx=>{
  await ctx.run(dockedAt()+'p.hull=Math.round(maxHull()*.42);stationPage("concourse");');await ctx.wait(400);
  await ctx.shot('damaged');
  await ctx.tap('[data-action="service"]');await ctx.wait(500);await ctx.scrollShots('service');
  const hull=await ctx.ev('p.hull');
  if(await ctx.tap('[data-action^="repair"],[data-action*="repair"]',{optional:true})){ctx.check('hullRepaired',await ctx.ev('p.hull')>hull);await ctx.shot('repaired')}
 }}
].map(s=>({...s,group:'docked',item:2}));

const cockpit=families.map(family=>({id:'cockpit-'+family,group:'cockpit',item:3,run:async ctx=>{
 await ctx.run(flying(`p.ship=U.ships.findIndex(h=>cockpitFit(h).frame===${JSON.stringify(family)});`));
 await ctx.until(deckArt,10000);await ctx.wait(900);
 ctx.check('hull',await ctx.ev('ship().name+" / "+cockpitFit(ship()).frame'));
 await ctx.shot('idle');
 if(family==='fighter'){
  const gun=await ctx.point('.deck-bank[data-action="weapon:0"]'),view=await ctx.driver.viewport();
  const first={id:1,x:view.width*.43,y:view.height*.29},turn={...first,x:first.x+28};
  const second={id:2,x:gun.x,y:gun.y};
  await ctx.driver.touches([{...first,phase:'start'}]);
  await ctx.driver.touches([{...turn,phase:'move'}]);
  await ctx.driver.touches([{...second,phase:'start'}]);
  await ctx.driver.touches([{...second,phase:'end'}]);
  ctx.check('fittedBankDuringSteering',await ctx.ev("!weaponEnabled('0')&&mouse.steer&&flightPointer!==null&&!touchShot&&!mouse.fire"));
  await ctx.driver.touches([{...turn,phase:'end'}]);
  await ctx.shot('gun-standby');
  await ctx.tap('.deck-bank[data-action="weapon:0"]');
  ctx.check('fittedBankRearmed',await ctx.ev("weaponEnabled('0')&&!mouse.steer"));
 }
 if(family==='courier'){
  await ctx.run("p.shield=1;p.hull=maxHull()*.3;p.bats=p.bots=3;renderFlightFrame(0)");
  const initial=await ctx.ev('({bats:p.bats,bots:p.bots,hull:p.hull,shield:p.shield})');
  await ctx.tap('.courier-repairs [data-action="flightcmd:KeyF"]');
  ctx.check('shieldOnly',await ctx.ev('p.shield>'+initial.shield+'&&p.bats<'+initial.bats+'&&p.bots==='+initial.bots));
  await ctx.tap('.courier-repairs [data-action="flightcmd:KeyG"]');
  ctx.check('hullRecovered',await ctx.ev('p.hull>'+initial.hull+'&&p.bots<'+initial.bots));
  await ctx.shot('repair-rockers');
  await ctx.run("focusId=world.find(e=>e.kind==='station'&&!isHostile(e)).id;renderFlightFrame(0)");
  const switches='.courier-maneuvers [data-action="hud';
  await ctx.tap(switches+'goto"]');await ctx.until("currentManeuver()==='goto'",3000);
  await ctx.tap(switches+'dock"]');await ctx.until("currentManeuver()==='dock'",3000);
  await ctx.shot('maneuver-dock');
  await ctx.tap(switches+'dock"]');await ctx.until("currentManeuver()==='manual'",3000);
  await ctx.run("focusId=add('traffic','Courier wing',V.add(flight.pos,[110,40,700]),{r:8}).id;renderFlightFrame(0)");
  await ctx.tap(switches+'wing"]');await ctx.until("currentManeuver()==='wing'",3000);
  ctx.check('wingLamp',await ctx.ev("ui.deck.courierLevers.keys[2].getAttribute('aria-pressed')==='true'"));
  await ctx.shot('maneuver-formation');
  await ctx.tap(switches+'wing"]');await ctx.until("currentManeuver()==='manual'",3000);
 }
 if(family==='hauler'){
  await ctx.tap('.hauler-drive [data-action="flightcmd:KeyZ"]');
  ctx.check('engineCut',await ctx.ev('flight.engineKill'));
  const boost=await ctx.point('.hauler-drive [data-action="flighthold:Tab"]');
  await ctx.driver.touches([{id:1,x:boost.x,y:boost.y,phase:'start'}]);
  await ctx.until('flight.boost&&flight.thruster<100',3000);
  await ctx.shot('quadrant-boost');
  await ctx.driver.touches([{id:1,x:boost.x,y:boost.y,phase:'end'}]);
  await ctx.until('!flight.boost',3000);
  await ctx.tap('.hauler-drive [data-action="flightcmd:KeyZ"]');
  ctx.check('engineReengaged',await ctx.ev('!flight.engineKill'));
 }
 for(const tab of ['ship','orders','target','weapons'])if(await ctx.tap('[data-action="deckpage:'+tab+'"]',{optional:true}))await ctx.shot('glass-'+tab);
 for(const dial of ['hull','radar','role']){
  if(!await ctx.tap('.deck-instruments [data-action="deckinstrument:'+dial+'"]',{optional:true}))continue;
  // An instrument opens either a console page on the glass or a full page such as Contacts.
  await ctx.until('mode!=="flight"||flight.consoleLean>=.98',5000);
  const opened=await ctx.ev('mode==="flight"?"console "+flight.consolePage:mode+" "+page');
  ctx.check('instrument-'+dial,opened);await ctx.shot('instrument-'+dial);
  if(opened.startsWith('console'))await closeConsole(ctx);
  else{await ctx.tap('[data-action="back"]');await ctx.until('mode==="flight"',5000);await ctx.wait(400)}
 }
 for(const page of ['Helm','Combat','Nav','Ship','Mounts']){ctx.check('console-'+page,await openConsole(ctx,page)===page);await ctx.shot('console-'+page)}
 await ctx.tap('[data-action="console:Ship"]');
 for(const page of ['Returns','Target'])if(await ctx.tap('[data-action="console:'+page+'"]',{optional:true})){await ctx.shot('console-'+page);await ctx.tap('[data-action="console:Ship"]')}
 await ctx.tap('[data-action="flightcmd:F5"]');await ctx.wait(700);
 ctx.check('chaseView',await ctx.ev('flight.view'));
 await closeConsole(ctx);await ctx.shot('chase');
 ctx.check('chase-console',await openConsole(ctx,'Combat'));await ctx.shot('chase-console-Combat');
}}));

// Six hostiles, two of them astern, firing on a pilot whose shield is already low.
const ambush=`(()=>{
 const b=flight.direction,at=(x,y,z)=>V.add(flight.pos,V.add(V.mul(b[0],x),V.add(V.mul(b[1],y),V.mul(b[2],z))));
 const spots=[[-60,10,260],[70,-20,320],[0,40,420],[140,30,520],[-40,10,-300],[60,-10,-380]];
 globalThis.surveyHostiles=spots.map((s,i)=>{const e=makeEnemy(at(...s));e.missileStock=6;return e});
 focusId=surveyHostiles[0].id;p.shield=maxShield()*.6;return surveyHostiles.length;
})()`;
const combat=[
 {id:'combat-load',run:async ctx=>{
  await ctx.run(flying(`p.ship=U.ships.findIndex(h=>cockpitFit(h).frame==='fighter');`));
  await ctx.until(deckArt,10000);await ctx.wait(600);
  ctx.check('hostiles',await ctx.ev(ambush));
  const shield=[await ctx.ev('p.shield/maxShield()')];
  await ctx.wait(2500);shield.push(await ctx.ev('p.shield/maxShield()'));
  await ctx.shot('under-fire');
  ctx.check('consoleCombat',await openConsole(ctx,'Combat'));
  await ctx.run('p.hull=maxHull()');await ctx.shot('console-Combat');
  // Two fingers: one holds the Fire bank switch while the other drags the canopy to steer.
  const fire=await ctx.point('[data-action="flighthold:KeyJ"]'),view=await ctx.driver.viewport();
  const before=await ctx.ev('({yaw:flight.yaw,pitch:flight.pitch,shots:Object.keys(flight.mountFired||{}).length,time:simTime})');
  const sx=view.width*.5,sy=view.height*(view.width>view.height?.3:.25);
  await ctx.driver.touches([{id:1,x:fire.x,y:fire.y,phase:'start'}]);
  await ctx.driver.touches([{id:2,x:sx,y:sy,phase:'start'}]);
  for(let i=1;i<=12;i++){await ctx.driver.touches([{id:2,x:sx+i*6,y:sy-i*2,phase:'move'}]);await ctx.wait(40)}
  const during=await ctx.ev('({held:pilotHeld("KeyJ"),steer:mouse.steer,yaw:flight.yaw,pitch:flight.pitch,fired:Object.values(flight.mountFired||{}).some(t=>t>'+before.time+')})');
  await ctx.shot('steer-and-fire');
  await ctx.driver.touches([{id:2,x:sx+72,y:sy-24,phase:'end'}]);
  const one=await ctx.ev('({held:pilotHeld("KeyJ"),steer:mouse.steer})');
  await ctx.driver.touches([{id:1,x:fire.x,y:fire.y,phase:'end'}]);
  const none=await ctx.ev('({held:pilotHeld("KeyJ"),steer:mouse.steer})');
  ctx.check('multiTouch',{fireHeldWhileSteering:during.held&&during.steer,turned:Math.abs(during.yaw-before.yaw)+Math.abs(during.pitch-before.pitch)>1e-3,fired:during.fired,fireStillHeldAfterSteerLift:one.held&&!one.steer,allReleased:!none.held&&!none.steer});
  await ctx.run('p.hull=maxHull()');
  await ctx.tap('[data-action="flightcmd:KeyQ"]',{optional:true});await ctx.wait(500);
  ctx.check('missilesInFlight',await ctx.ev('bolts.filter(b=>b.missileModel||b.missile).length'));
  await ctx.run('p.hull=maxHull()');
  await ctx.tap('[data-action="console:Ship"]');await ctx.tap('[data-action="flightcmd:rear"]');await ctx.wait(900);
  ctx.check('rearLook',await ctx.ev('!!flight.rearLook'));await ctx.shot('rear-threat');
  await ctx.tap('.aft-return');ctx.check('sillReturnedForward',await ctx.ev('!flight.rearLook'));
  await ctx.run('p.hull=maxHull()');await ctx.wait(700);
  await ctx.tap('[data-action="console:Helm"]',{optional:true});await ctx.tap('[data-action="console:Ship"]',{optional:true});
  await ctx.tap('[data-action="flightcmd:F5"]',{optional:true});await closeConsole(ctx);await ctx.wait(500);await ctx.shot('chase-under-fire');
  shield.push(await ctx.ev('p.shield/maxShield()'));
  ctx.check('shieldFraction',shield.map(v=>Math.round(v*100)/100));
  ctx.check('alive',await ctx.ev('mode'));
 }},
 {id:'combat-projector',run:async ctx=>{
  await ctx.recipe('cockpit-sphere-projector');
  ctx.check('projectorOnline',await ctx.ev('projectorOnline()'));await ctx.shot();
  await ctx.ev('('+ambush+',renderFlightFrame(0),updateHUD(),true)');await ctx.shot('hostiles');
 }},
 ...families.map(family=>({id:'aft-'+family,run:async ctx=>{
  await ctx.recipe('aft-'+family);
  ctx.check('rearLook',await ctx.ev('!!flight.rearLook'));await ctx.shot();
  // A hostile astern of the hull, which is ahead of a pilot who is looking back.
  await ctx.ev(`(()=>{const e=makeEnemy(V.add(flight.pos,V.mul(flight.direction[2],-420)));e.pos=V.add(e.pos,V.mul(flight.direction[0],60));flight.lastHit=simTime;renderFlightFrame(0);updateHUD();return true})()`);
  await ctx.shot('threat');
  await ctx.tap('.aft-ack');
  ctx.check('sillAcknowledged',await ctx.ev('aftSeatWarning().acknowledged&&lookingBack()'));
  const sill=await ctx.point('.aft-return');ctx.check('sillSwitch',sill&&{w:sill.w,h:sill.h,hit:sill.hit});
  await ctx.tap('.aft-return');
  ctx.check('sillReturnedForward',await ctx.ev('!flight.rearLook'));
  await ctx.ev('(renderFlightFrame(0),updateHUD(),true)');await ctx.shot('forward');
 }}))
].map(s=>({...s,group:'combat',item:4}));

const docking=['waystation-nine-berth','hearth-landing-ring','pale-reach-berth','bellwether-pressure-lock'].map(name=>({id:'docking-'+name,group:'docking',item:5,run:async ctx=>{
 await ctx.recipe(name);
 ctx.check('projectorOnline',await ctx.ev('projectorOnline()'));
 ctx.check('state',await ctx.ev('mode+" "+flight.view+(flight.sequence?" sequence":"")'));
 await ctx.shot();
}}));

const viewerPose=`({heading:counter.heading,tilt:counter.tilt,zoom:counter.zoom})`;
async function handleModel(ctx){
 const boxAt=await ctx.ev(`(()=>{const el=document.querySelector('#modelbox');if(!el)return null;const pane=__survey.scroller();if(pane){const q=el.getBoundingClientRect(),c=pane.getBoundingClientRect();pane.scrollTop+=q.top+q.height/2-(c.top+c.height/2)}const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()`);
 if(!boxAt){ctx.check('modelViewer',false);return}
 const a=await ctx.ev(viewerPose);
 await ctx.driver.swipe(boxAt.x-boxAt.w*.25,boxAt.y,boxAt.x+boxAt.w*.25,boxAt.y+boxAt.h*.12,350);await ctx.wait(200);
 const b=await ctx.ev(viewerPose);
 ctx.check('modelRotatedByDrag',Math.abs(b.heading-a.heading)>.2);await ctx.shot('rotated');
 const pinch=async(from,to)=>{
  await ctx.driver.touches([{id:1,x:boxAt.x-from,y:boxAt.y,phase:'start'},{id:2,x:boxAt.x+from,y:boxAt.y,phase:'start'}]);
  for(let i=1;i<=8;i++){const d=from+(to-from)*i/8;await ctx.driver.touches([{id:1,x:boxAt.x-d,y:boxAt.y,phase:'move'},{id:2,x:boxAt.x+d,y:boxAt.y,phase:'move'}]);await ctx.wait(30)}
  await ctx.driver.touches([{id:1,x:boxAt.x-to,y:boxAt.y,phase:'end'},{id:2,x:boxAt.x+to,y:boxAt.y,phase:'end'}]);await ctx.wait(200);
 };
 await pinch(boxAt.w*.1,boxAt.w*.3);const c=await ctx.ev(viewerPose);
 ctx.check('modelZoomedByPinchOut',c.zoom>b.zoom*1.05);ctx.check('pinchKeptHeading',Math.abs(c.heading-b.heading)<.25);await ctx.shot('pinched-in');
 await pinch(boxAt.w*.32,boxAt.w*.1);const e=await ctx.ev(viewerPose);
 ctx.check('modelZoomedByPinchIn',e.zoom<c.zoom*.95);
 ctx.check('pageNotZoomed',await ctx.ev('(globalThis.visualViewport?.scale??1)===1'));
}
const notebook=[
 {id:'notebook',run:async ctx=>{
  await ctx.recipe('pilot-notebook');await ctx.thaw();await ctx.wait(400);
  await ctx.scrollShots('open');
  await ctx.tap('[data-action="bookgroup:ship"]');await ctx.tap('[data-action^="bookentry:"]');await ctx.wait(500);
  ctx.check('modelEntry',await ctx.ev('!!document.querySelector("#modelbox")&&notebookChoice'));
  await ctx.shot('model-entry');await handleModel(ctx);
  // The entry with the longest text of those this pilot has recorded.
  await ctx.tap('[data-action="bookgroup:all"]');
  const longest=await ctx.ev(`(()=>{let best=0,size=-1;notebookRows.forEach(([key],i)=>{notebookChoice=key;notebookPage();const n=ui.querySelector('.notebook-layout').textContent.length;if(n>size){size=n;best=i}});notebookChoice=notebookRows[best][0];notebookPage();return {index:best,name:notebookRows[best][1].name,characters:size}})()`);
  ctx.check('longestEntry',longest);await ctx.wait(400);await ctx.scrollShots('long-text');
 }},
 {id:'notebook-bonded-case',run:async ctx=>{
  await ctx.recipe('bonded-case-notebook');await ctx.thaw();await ctx.wait(400);
  await ctx.scrollShots();await handleModel(ctx);
 }}
].map(s=>({...s,group:'notebook',item:6}));

const deckSeconds=19;
const cinematic=[
 {id:'hearth-arrival-playback',run:async ctx=>{
  // Follow the family crossing, the moving trolley, the close hand contact
  // and the ward departure at the actual phone viewport and pixel ratio.
  for(const scene of ['hearth-rescue-apron','hearth-ambulance-team','hearth-ward-admission','hearth-ward-departure']){
   await ctx.recipe(scene);await ctx.thaw();
   const timing=await ctx.ev(`(async()=>{
    const start=hearthArrivalElapsed();
    const pace=await __survey.pace(()=>!cinema?.chapter.hearthArrival||hearthArrivalElapsed()>=start+2,30000);
    return {...pace,from:start,to:cinema?.chapter.hearthArrival?hearthArrivalElapsed():119};
   })()`);
   ctx.check(scene,timing);await ctx.shot(scene);
   if(!timing.finished)throw Error(scene+' did not advance two seconds during playback');
  }
 }},
 {id:'slate-gate-receiving',run:ctx=>recipeShot(ctx,'slate-gate-receiving')},
 {id:'slate-medical-inspection',run:ctx=>recipeShot(ctx,'slate-medical-inspection')},
 {id:'slate-custody-transfer',run:ctx=>recipeShot(ctx,'slate-custody-transfer')},
 {id:'slate-deck-playback',run:async ctx=>{
  await ctx.recipe('slate-receiving-walk');await ctx.thaw();
  const timing=await ctx.ev(`__survey.pace(()=>mode!=='cine'||!cinema||cinema.frames[cinema.index].shot!=='deck'||cinema.deckAge>=${deckSeconds},${deckSeconds*5000}).then(r=>({...r,deckAge:cinema?.deckAge??null,mode}))`);
  ctx.check('deckShot',{...timing,shotSeconds:deckSeconds,slowdown:Math.round(timing.wallMs/(deckSeconds*10))/100,
   note:'requestAnimationFrame intervals in this engine. The game clamps a frame to 0.1 s, so intervals over 100 ms stretch the shot.'});
  // Start a fresh transfer and photograph the same beats during normal dialogue playback.
  await ctx.recipe('slate-receiving-walk');await ctx.thaw();
  for(const at of [1,3.7,6,9,11.5,13.4,16,18.3]){
   await ctx.until('mode==="cine"&&cinema.frames[cinema.index].shot==="deck"&&cinema.deckAge>='+at,90000,50);
   await ctx.shot('t'+String(at).replace('.','_'));
  }
  if(!timing.finished||timing.deckAge<deckSeconds)throw Error('Receiving-deck playback ended at '+timing.deckAge+'s during the timed pass');
 }}
].map(s=>({...s,group:'cinematic',item:7}));

const orbit=['golden-hollow-horizon','twin-world-ice','twin-world-highlands','mauve-loom-orbit','sable-hollow-bands'].map(name=>({id:'orbit-'+name,group:'orbit',item:8,run:async ctx=>{
 await ctx.recipe(name);
 ctx.check('backingStore',await ctx.ev('({canvas:[space.width,space.height],css:[space.clientWidth,space.clientHeight],dpr:devicePixelRatio})'));
 await ctx.shot();
 // The same world from the chase camera, which has no cockpit frame over the limb.
 await ctx.ev('(flight.view="chase",flight.cam=null,renderFlightFrame(0),updateHUD(),true)');await ctx.shot('chase');
}}));

// One armed bounty from the dispatch board to the docking after it, every command a touch.
// Page script is used only to pick a board that offers a bounty and to read state.
const hostileFix=`(()=>{
 if(mode!=='flight')return {mode};
 let best=null,range=Infinity;
 for(const e of world){if(e.dead||!isHostile(e)||!sensorVisible(e))continue;const d=dist(e.pos,flight.pos);if(d<range){range=d;best=e}}
 const out={mode,mission:p.mission?p.mission.step:null,contracts:p.contracts,credits:p.credits,shield:p.shield/maxShield(),hull:p.hull/maxHull(),auto:flight.auto!=null,consoleOpen:!!flight.consolePage};
 if(best){const q=renderer.project(best.pos);Object.assign(out,{range,x:q.x,y:q.y,ahead:q.z>1,focused:focusId===best.id})}
 return out;
})()`;
const mission=[{id:'mission-bounty',group:'mission',item:9,run:async ctx=>{
 const d=ctx.driver,other=ctx.orientation==='portrait'?'landscape':'portrait',log=[];
 const note=(event,extra={})=>log.push({t:Math.round((Date.now()-began)/100)/10,event,...extra});
 const began=Date.now();
 const board=await ctx.ev(`(()=>{p=newPilot('free');Object.assign(p,{system:'New York',port:'Newark Station'});AudioDeck.setVoice(false);spawnLocal();
  for(let i=0;i<60;i++){const at=jobs().findIndex(j=>j.steps[0].kind==='bounty'&&j.steps.length===1);if(at>=0){stationPage('concourse');return {slot:at,title:jobs()[at].title,reward:jobs()[at].reward,credits:p.credits,contracts:p.contracts}}boardSeed++}
  return null})()`);
 if(!board)throw Error('No single-leg bounty on sixty boards');
 ctx.check('offer',board);
 await ctx.tap('[data-action="dock:dispatch"]');await ctx.wait(500);await ctx.scrollShots('board');
 await ctx.tap('[data-action="job:'+board.slot+'"]');note('accepted');
 await ctx.until('mode==="approach"||mode==="flight"',10000);await ctx.wait(1500);await ctx.shot('launch');
 if(!await ctx.until('mode==="flight"',90000))throw Error('The launch sequence did not hand over to flight');
 note('flying');await ctx.wait(800);await ctx.shot('clear-of-port');
 // Turn the handset over in flight and back again.
 await d.rotate(other);await ctx.wait(1200);
 const turned=await ctx.ev('({mode,page,view:flight.view,width:innerWidth,canvas:space.clientWidth})');
 await ctx.shot('rotated-'+other);
 await d.rotate(ctx.orientation);await ctx.wait(1200);
 if(await ctx.ev('mode==="menu"&&page==="pause"')){await ctx.tap('[data-action="back"]');note('resumed after rotation pause')}
 ctx.check('rotation',{...turned,keptFlying:turned.mode==='flight',canvasFollowed:turned.canvas===turned.width,after:await ctx.ev('mode')});
 // Autopilot to the objective with cruise engines, from the Controls console.
 await openConsole(ctx,'Nav');await ctx.tap('[data-action="flightcmd:KeyN"]');await ctx.tap('[data-action="flightcmd:F2"]');
 await ctx.shot('console-nav');
 await ctx.tap('[data-action="console:Helm"]');await ctx.tap('[data-action="flightcmd:KeyC"]',{optional:true});await closeConsole(ctx);
 ctx.check('autopilot',await ctx.ev('({auto:flight.auto!=null,objective:obj()?.name??null,range:obj()?Math.round(dist(obj().pos,flight.pos)):null})'));
 note('autopilot engaged');
 const view=await d.viewport(),cx=view.width/2,cy=view.height*(view.width>view.height?.3:.28);
 let fix=await ctx.ev(hostileFix);
 for(const end=Date.now()+420000;Date.now()<end&&fix.mode==='flight'&&!(fix.range<1100);){await ctx.wait(1500);fix=await ctx.ev(hostileFix)}
 note('contact',{range:fix.range&&Math.round(fix.range),mode:fix.mode});
 await ctx.shot('contact');
 // Fight: a tap on a raider fires at it, a held drag steers toward it, and once both together.
 let taps=0,drags=0,chord=null;
 for(const end=Date.now()+300000;Date.now()<end;){
  fix=await ctx.ev(hostileFix);
  if(fix.mode!=='flight'||fix.mission==null||fix.contracts>board.contracts)break;
  if(fix.range===undefined){await ctx.wait(700);continue}
  const onGlass=fix.ahead&&fix.x>.1&&fix.x<.9&&fix.y>.08&&fix.y<(view.width>view.height?.55:.5);
  const tx=Math.min(view.width-12,Math.max(12,fix.x*view.width)),ty=Math.min(view.height*.55,Math.max(view.height*.08,fix.y*view.height));
  if(onGlass&&!chord&&fix.range<700){
   const before=await ctx.ev('({yaw:flight.yaw,pitch:flight.pitch,shots:bolts.length})');
   await d.touches([{id:1,x:cx,y:cy,phase:'start'}]);
   for(let i=1;i<=6;i++){await d.touches([{id:1,x:cx+(tx-cx)*i/6,y:cy+(ty-cy)*i/6,phase:'move'}]);await ctx.wait(40)}
   const steering=await ctx.ev('mouse.steer');
   await d.touches([{id:2,x:tx,y:ty,phase:'start'}]);await ctx.wait(60);await d.touches([{id:2,x:tx,y:ty,phase:'end'}]);await ctx.wait(350);
   const after=await ctx.ev('({yaw:flight.yaw,pitch:flight.pitch,shots:bolts.length,steer:mouse.steer})');
   await d.touches([{id:1,x:tx,y:ty,phase:'end'}]);
   chord={steeringWhileSecondFingerFired:steering&&after.steer,turned:Math.abs(after.yaw-before.yaw)+Math.abs(after.pitch-before.pitch)>1e-3,boltsBefore:before.shots,boltsAfter:after.shots};
   await ctx.shot('steer-and-fire');
  }else if(onGlass){await d.tap(tx,ty);taps++;await ctx.wait(180)}
  else{
   // Off the glass or astern: hold a drag toward it for a moment.
   const sx=fix.ahead?tx:(fix.x>.5?view.width-14:14);
   await d.touches([{id:1,x:cx,y:cy,phase:'start'}]);
   for(let i=1;i<=5;i++){await d.touches([{id:1,x:cx+(sx-cx)*i/5,y:cy+(ty-cy)*i/5,phase:'move'}]);await ctx.wait(30)}
   await ctx.wait(450);await d.touches([{id:1,x:sx,y:ty,phase:'end'}]);drags++;
  }
  if(taps===12)await ctx.shot('fight');
 }
 fix=await ctx.ev(hostileFix);
 note('fight over',{mode:fix.mode,contracts:fix.contracts,credits:fix.credits});
 ctx.check('multiTouch',chord);
 ctx.check('fight',{fireTaps:taps,steerDrags:drags,shield:fix.shield,hull:fix.hull,survived:fix.mode==='flight',contractPaid:fix.contracts>board.contracts,creditsGained:(fix.credits??board.credits)-board.credits});
 await ctx.shot('after-fight');
 if(fix.mode==='flight'){
  // Home: Contacts from the Ship console page, pick the port, Dock.
  await openConsole(ctx,'Ship');await ctx.tap('[data-action="flightcmd:KeyL"]');await ctx.until('mode==="menu"',5000);
  await ctx.tap('[data-action="contactband:Solars"]',{optional:true});
  const port=await ctx.ev('world.find(e=>e.name==="Newark Station")?.id??null');
  await ctx.tap('[data-action="contact:'+port+'"]');await ctx.shot('contacts');
  await ctx.tap('[data-action="contactdock:'+port+'"]');note('dock requested');
  const home=await ctx.until('mode==="station"',480000,1000);
  note(home?'docked':'not docked',{mode:await ctx.ev('mode')});
  ctx.check('returned',{docked:home,port:await ctx.ev('p.port'),credits:await ctx.ev('p.credits'),contracts:await ctx.ev('p.contracts')});
  await ctx.wait(800);await ctx.shot('docked');
 }
 ctx.check('timeline',log);
 ctx.check('timelineNote','Seconds of wall clock in this engine at the machine load of the run. Not phone performance.');
}}];

export const stages=[...menus,...docked,...cockpit,...combat,...docking,...notebook,...cinematic,...orbit,...mission];
