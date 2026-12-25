import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {game} from '../scripts/game-vm.mjs';
import {scenes} from '../scripts/previews/scenes.mjs';
import {CaptureCommandTimeout,captureDeadline,captureStill} from '../scripts/previews/browser-retry.mjs';

test('Hearth stills reach the booth through the real choices before drawing the final camera',()=>{
 for(const name of ['hearth-window-table','hearth-bar-ward-window']){
  const run=game(),scene=scenes[name];
  run(readFileSync('scripts/previews/documentation.js','utf8'));
  run(`let draws=0;renderHearthArrival=()=>{draws++};
   const paintBooth=documentationPreview(${JSON.stringify(scene)});`);
  assert.equal(run('draws'),0);
  run('paintBooth()');
  assert.equal(run('draws'),1);
  assert.equal(run('hearthBarVisit.place'),'booth');
  assert.equal(run('hearthBarVisit.age'),scene.watchWard?5.75:3.2);
  assert.equal(run('p.recruitment.barMoment.clock'),3.2);
  assert.equal(run('!!p.recruitment.watchingWard'),!!scene.watchWard);
 }
});

test('the mixer follows both harbor departures and the Sable collar into flight without redrawing the movie',async()=>{
 for(const name of ['copperfield-surface-launch','ember-rest-surface-launch','sable-departure']){
  const run=game(),{motion,port='Stuttgart'}=scenes[name];
  const ticks=Math.ceil(motion.frames*30/motion.hz);
  for(const file of ['setup','frostline'])run(readFileSync('scripts/previews/'+file+'.js','utf8'));
  run(`let draws=0,mixerTicks=0,freeTicks=0,ringSpeed=0;
   const draw=()=>{draws++},advance=updateFlight;
   renderPortVista=renderWorld=overlayFlight=updateHUD=draw;
   ui.classList.contains=name=>name==='flight';
   const lookup=ui.querySelector.bind(ui);
   ui.querySelector=selector=>selector==='[data-action="launch"]'?{click:()=>launch()}:lookup(selector);
   mountViewer=()=>{};
   updateFlight=dt=>{freeTicks++;advance(dt)};
   tickSoundtrack=()=>{
    mixerTicks++;
    if(!ringSpeed&&mode==='approach'&&flight.sequence?.surfaceAge==null)ringSpeed=flight.speed;
   };
   recordGameSound=async(count,step,configure)=>{
    configure();
    for(let i=0;i<count;i++)step(i);
   };`);
  await run(`surfaceTransferSound(${ticks},true,'${port}')`);
  assert.equal(run('mixerTicks'),ticks);
  if(scenes[name].sable)assert.ok(run("p.cobaltBay===2&&flight.view==='cockpit'&&ship().name==='Kestrel Expedition'"));
  else assert.ok(run('ringSpeed>35'),'the mixer must carry the same speed into orbit as the picture pass');
  assert.ok(run('freeTicks>0'));
  assert.equal(run('draws'),0);
  assert.ok(run('[renderPortVista,renderWorld,overlayFlight,updateHUD].every(fn=>fn===draw)'));
 }
});

test('departure stills select the live relay through the cockpit when it becomes available',async()=>{
 const source=readFileSync('scripts/previews/setup.js','utf8');
 for(const [name,relay] of Object.entries({
  'greyhaven-examiners':'Greyhaven','wager-formation':'Wager','riveter-departure':'Riveter',
  'night-ferry-flight-deck':'Night Ferry','night-ferry-cloak':'Night Ferry'
 })){
  const run=game();
  run(source);
  run(`
   Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
   Image.prototype.decode=async()=>{};setTimeout=callback=>callback();mountViewer=()=>{};
   backdrop.style.backgroundImage='';
   const selections=[],command=consoleCommand;
   consoleCommand=code=>{
    if(code==='launchFeed')selections.push([flight.launchFeed||'',departureRelay()]);
    return command(code);
   };
   updateFlightConsole=renderWorld=renderFlightFrame=()=>{};
  `);
  await run('preparePreview('+JSON.stringify(scenes[name])+')');
  assert.deepEqual(JSON.parse(run('JSON.stringify(selections)')),[['',relay]],name);
  assert.equal(run('flight.launchFeed'),relay,name);
 }
});

test('the Lantern stills advance the press and desk controls before drawing their settled view',async()=>{
 const source=readFileSync(new URL('../scripts/previews/setup.js',import.meta.url),'utf8');
 for(const [name,controls,ticks] of [['lantern-press-gauge',['next','inspect','stroke'],24],['lantern-traffic-desk',['next','desk'],20]]){
  const run=game();
  run(source);
  run(`
   Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
   Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
   const clicks=[],steps=[],draws=[],advance=advanceLanternPress,render=renderLanternWorkshop,lookup=ui.querySelector.bind(ui);
   advanceLanternPress=dt=>{if(dt)steps.push(dt);return advance(dt)};
   renderLanternWorkshop=dt=>{draws.push(dt);return render(dt)};
   ui.querySelector=selector=>{
    const button=lookup(selector),match=selector.match(/data-action="refuge:([^"]+)"/);
    if(match)button.click=()=>{clicks.push(match[1]);outlawRoomAction(match[1])};
    return button;
   };
  `);
  await run('preparePreview('+JSON.stringify(scenes[name])+')');
  assert.deepEqual(Array.from(run('clicks')),controls);
  assert.deepEqual(Array.from(run('steps')),Array(ticks).fill(.1));
  assert.ok(run('draws.length>=2&&draws.every(dt=>dt===0)'));
  if(name==='lantern-press-gauge')assert.ok(run('p.mission.seatPress.travel>.63&&p.mission.seatPress.inside'));
  else assert.equal(run('p.mission.seatPress.deskApproach'),1);
 }
});

test('software WebGL gets time for full preview setup while ordinary still commands stay bounded',()=>{
 for(const name of ['tobin-tool-tin','arch-rendezvous','waylark-maneuver-switches']){
  const scene=scenes[name];
  assert.equal(captureDeadline(scene,null,'prepare '+scene.kind),600000);
 }
 assert.equal(captureDeadline(scenes['tobin-tool-tin']),300000);
 assert.equal(captureDeadline(scenes['arch-rendezvous']),90000);
 assert.equal(captureDeadline(scenes['arch-rendezvous'],null,'still readback'),90000);
 assert.equal(captureDeadline(scenes['hearth-handover'],null,'still readback'),300000);
 assert.equal(captureDeadline(scenes['hearth-handover']),90000);
 assert.equal(captureDeadline(scenes['cedar-folio-launch'],null,'still readback'),300000);
 assert.equal(captureDeadline(scenes['cedar-folio-launch']),90000);
 assert.equal(captureDeadline(scenes['cedar-service-tag'],null,'still readback'),90000);
 assert.equal(captureDeadline(scenes['golden-anchor-workbench'],null,'still readback'),300000);
 assert.equal(captureDeadline(scenes['golden-anchor-landing-shelf'],null,'still readback'),300000);
 assert.equal(captureDeadline(scenes['arch-rendezvous'],null,'still readback',60000),300000);
 assert.equal(captureDeadline(scenes['arch-rendezvous'],null,'still readback',59999),90000);
 assert.equal(captureDeadline(scenes['arch-rendezvous'],null,'',224500),90000);
 assert.equal(captureDeadline({nativePixels:true}),300000);
 assert.equal(captureDeadline(undefined,'crossing'),300000);
});

test('a stalled still gets one new browser while failed content checks and external browsers keep their error',async()=>{
 const timeout=new CaptureCommandTimeout('example','Runtime.evaluate');
 const calls=[];
 const result=await captureStill(()=>{
  calls.push('take');
  if(calls.length===1)throw timeout;
  return 'capture';
 },()=>calls.push('restart'));
 assert.equal(result,'capture');
 assert.deepEqual(calls,['take','restart','take']);
 let restarts=0;
 const restart=()=>{restarts++};
 const rejected=new Error('Missing recorded phrase');
 await assert.rejects(captureStill(()=>{throw rejected},restart),error=>error===rejected);
 await assert.rejects(captureStill(()=>{throw timeout}),error=>error===timeout);
 assert.equal(restarts,0);
 await assert.rejects(captureStill(()=>{throw timeout},restart),error=>error===timeout);
 assert.equal(restarts,1);
});

test('the apprentice still lifts the tool tin twice and records its receipt before drawing',async()=>{
 const run=game();
 run(readFileSync(new URL('../scripts/previews/setup.js',import.meta.url),'utf8'));
 run(`
  Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
  Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
  const controls=[],draws=[],lookup=ui.querySelector.bind(ui),render=renderTobinWorkshop;
  renderTobinWorkshop=dt=>{draws.push(dt);return render(dt)};
  ui.querySelector=selector=>{
   const button=lookup(selector),match=selector.match(/data-action="refuge:([^"]+)"/);
   if(match)button.click=()=>{controls.push(match[1]);outlawRoomAction(match[1])};return button;
  };
 `);
 await run('preparePreview('+JSON.stringify(scenes['tobin-apprentice-wages'])+')');
 assert.deepEqual(Array.from(run('controls')),['next','next','next','tell','next','next','next','tin','lift','lift']);
 assert.equal(run('p.mission.tobinBench.travel'),2);
 assert.ok(run('p.mission.tobinBench.inside&&draws.length>=2&&draws.every(dt=>dt===0)'));
});

test('the Beckford optical still observes the moving stone before submitting any room meshes',async()=>{
 const run=game();
 run(readFileSync(new URL('../scripts/previews/setup.js',import.meta.url),'utf8'));
 run(`
  Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
  Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
  const steps=[],positions=[],advance=advanceBeckfordBench,draw=renderer.mesh;
  advanceBeckfordBench=dt=>{if(dt)steps.push(dt);return advance(dt)};
  renderer.mesh=(...args)=>{
   if(args[0]==='Beckford stage')positions.push([p.mission.labBench.position,p.mission.labBench.approach,p.mission.labBench.observed]);
   return draw(...args);
  };
 `);
 await run('preparePreview('+JSON.stringify(scenes['beckford-optical-bench'])+')');
 assert.deepEqual(Array.from(run('steps')),Array(20).fill(.05));
 assert.ok(run('positions.length>=2&&positions.every(([position,approach,observed])=>position===12&&approach===1&&observed)'));
 assert.equal(run("p.notebook[JSON.stringify(['artifact','kez-stone'])].source"),'Examined at Beckford');
});

test('the four loaner stills reach the selected bay view through the actual handover',async()=>{
 const files=['documentation.js','setup.js'].map(file=>readFileSync(new URL('../scripts/previews/'+file,import.meta.url),'utf8'));
 for(const name of ['hearth-loaner-airframe','hearth-loaner-gun','hearth-loaner-tag','hearth-handover']){
  const run=game();
  for(const file of files)run(file);
  run(`
   Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
   Image.prototype.decode=async()=>{};setTimeout=callback=>callback();
   const views=[],draw=renderer.mesh;
   renderer.mesh=(...args)=>{if(motorPoolVisit&&p.recruitment?.room==='outfit')views.push(p.recruitment.bayView||'bench');draw(...args)};
  `);
  const scene=scenes[name];
  await run('preparePreview('+JSON.stringify(scene)+')');
  const wanted=scene.view||'bench';
  assert.deepEqual([...new Set(run('views'))],[wanted]);
  assert.equal(run("p.recruitment.bayView||'bench'"),wanted);
  assert.equal(run('p.recruitment.bayMoment.age'),3.5);
 }
});

for(const name of ['cedar-folio-launch','serpent-night-wing','serpent-gate-line']){
 test(name+' reaches its cue before submitting meshes and draws again after art loads',async()=>{
  const run=game();
  run(readFileSync(new URL('../scripts/previews/setup.js',import.meta.url),'utf8'));
  run(`
   Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
   Image.prototype.decode=async()=>{};setTimeout=callback=>callback();mountViewer=()=>{};
   const cues=[],controls=[],lookup=ui.querySelector.bind(ui);
   ui.querySelector=selector=>{
    const button=lookup(selector),match=selector.match(/data-action="arch:([^"]+)"/);
    if(match)button.click=()=>{controls.push(match[1]);archRoomAction(match[1])};
    return button;
   };
   const submit=renderer.mesh=()=>cues.push(p.mission.cedarVisit?archLines('chamber')[p.mission.archLine]:
    transit?.lane?'gate':radio?.flightOrder);
   renderWorld=()=>renderer.mesh();renderPortVista=()=>{};
   overlayFlight=()=>{};renderFlightFrame=()=>renderer.mesh();
  `);
  await run('preparePreview('+JSON.stringify(scenes[name])+')');
  assert.ok(run('renderer.mesh===submit'));
  if(name==='cedar-folio-launch'){
   assert.ok(run("p.cedarTagPhoto&&controls.includes('galleryDoor')&&controls.includes('backLift')&&p.mission.cedarVisit.location==='deck'"));
   assert.deepEqual(Array.from(run('cues')),['cedarRestraint','cedarRestraint']);
  }else{
   const wing=name==='serpent-night-wing',cue=wing?'serpentRoster':'gate';
   assert.deepEqual(Array.from(run('cues')),[cue,cue]);
   assert.ok(run(wing?"expeditionState().serpentFlight.met&&focusId===yardShip('serpent0').id":"transit.lane&&dist(flight.pos,gridRing([serpentGateLine,3]).pos)<470"));
  }
 });
}

test('the Bellwether battle and Ward’s work order reach the moments their stills record',async()=>{
 for(const name of ['bellwether-under-fire','night-ferry-mess']){
  const run=game();
  run('{let seed=2026;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}');
  run(readFileSync('scripts/previews/setup.js','utf8'));
  // Only the browser's own fonts, images and drawing are absent here.
  run(`Art.images.clear();loadFlightArt=()=>{};document.fonts={ready:Promise.resolve()};document.getAnimations=()=>[];
   Image.prototype.decode=async()=>{};setTimeout=callback=>callback();mountViewer=()=>{};
   backdrop.style.backgroundImage='';renderWorld=renderFlightFrame=()=>{};`);
  await run(`preparePreview(${JSON.stringify(scenes[name])})`);
  if(name==='night-ferry-mess')assert.equal(run("lairLine('offer')"),'messSignature');
  else assert.ok(run("mode==='flight'&&bellState().phase==='battle'&&bellState().weaponsFree&&focusId===bellShip('battle-gun').id"));
 }
});
